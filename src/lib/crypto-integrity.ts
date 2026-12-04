/**
 * Cryptographic Sacred Text Integrity (SHA-256) & Client-Side Zakat Encryption (AES-256-GCM)
 *
 * Security notes:
 * - `sha256Hex` uses WebCrypto (`globalThis.crypto.subtle`) on both Browser and Node.js 20+,
 *   so client and server always produce identical 64-hex SHA-256 digests.
 * - Zakat vault encryption supports genuine passphrase-derived PBKDF2-SHA256 (150,000 iterations)
 *   AES-256-GCM encryption where the key lives ONLY in memory (never written to localStorage).
 * - Device-local mode (no passphrase) clearly marks payloads as `device-local` rather than
 *   claiming passphrase-protected vault security.
 * - Uses chunked Base64 encoding to handle large snapshots (>64 KB) and full UTF-8 Unicode safely.
 */

const PBKDF2_ITERATIONS = 150_000;
const CHUNK_SIZE = 0x8000;

export function bytesToBase64(bytes: Uint8Array): string {
  if (typeof Buffer !== "undefined") {
    return Buffer.from(bytes).toString("base64");
  }
  let binary = "";
  for (let i = 0; i < bytes.length; i += CHUNK_SIZE) {
    const slice = bytes.subarray(i, Math.min(i + CHUNK_SIZE, bytes.length));
    binary += String.fromCharCode(...slice);
  }
  return btoa(binary);
}

export function base64ToBytes(b64: string): Uint8Array {
  if (typeof Buffer !== "undefined") {
    return new Uint8Array(Buffer.from(b64, "base64"));
  }
  const binary = atob(b64);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

export async function sha256Hex(text: string): Promise<string> {
  const subtle = globalThis.crypto?.subtle;
  if (subtle) {
    const data = new TextEncoder().encode(text);
    const hashBuffer = await subtle.digest("SHA-256", data);
    return Array.from(new Uint8Array(hashBuffer))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  }
  throw new Error("WebCrypto SHA-256 unavailable in this runtime");
}

async function derivePassphraseKey(passphrase: string, salt: Uint8Array): Promise<CryptoKey> {
  const subtle = globalThis.crypto?.subtle;
  if (!subtle) {
    throw new Error("WebCrypto AES-GCM requires a secure context (HTTPS or localhost)");
  }
  const keyMaterial = await subtle.importKey(
    "raw",
    new TextEncoder().encode(passphrase),
    "PBKDF2",
    false,
    ["deriveKey"]
  );
  return subtle.deriveKey(
    {
      name: "PBKDF2",
      salt: salt as BufferSource,
      iterations: PBKDF2_ITERATIONS,
      hash: "SHA-256",
    },
    keyMaterial,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
}

async function getOrCreateDeviceKey(): Promise<CryptoKey | null> {
  if (typeof window === "undefined" || !globalThis.crypto?.subtle) return null;
  const keyStorage = "auliya_zakat_aes_key_v1";
  try {
    const existing = localStorage.getItem(keyStorage);
    if (existing) {
      const raw = base64ToBytes(existing);
      return globalThis.crypto.subtle.importKey(
        "raw",
        raw as BufferSource,
        { name: "AES-GCM" },
        false,
        ["encrypt", "decrypt"]
      );
    }
    const key = await globalThis.crypto.subtle.generateKey(
      { name: "AES-GCM", length: 256 },
      true,
      ["encrypt", "decrypt"]
    );
    const exported = await globalThis.crypto.subtle.exportKey("raw", key);
    localStorage.setItem(keyStorage, bytesToBase64(new Uint8Array(exported)));
    return key;
  } catch {
    return null;
  }
}

export interface EncryptedEnvelopeMeta {
  protectedWithPassphrase: boolean;
  algorithm: "PBKDF2-AES-256-GCM" | "DEVICE-AES-256-GCM" | "UTF8-LOCAL";
}

export async function encryptZakatPayload(
  payload: object,
  passphrase?: string
): Promise<string> {
  const json = JSON.stringify(payload);
  const encoded = new TextEncoder().encode(json);
  const subtle = globalThis.crypto?.subtle;

  if (passphrase && passphrase.trim().length >= 4 && subtle) {
    const salt = globalThis.crypto.getRandomValues(new Uint8Array(16));
    const iv = globalThis.crypto.getRandomValues(new Uint8Array(12));
    const key = await derivePassphraseKey(passphrase.trim(), salt);
    const cipher = await subtle.encrypt({ name: "AES-GCM", iv }, key, encoded);
    return JSON.stringify({
      alg: "PBKDF2-AES-256-GCM",
      iter: PBKDF2_ITERATIONS,
      salt: bytesToBase64(salt),
      iv: bytesToBase64(iv),
      ct: bytesToBase64(new Uint8Array(cipher)),
    });
  }

  const key = await getOrCreateDeviceKey();
  if (!key || !subtle) {
    return JSON.stringify({
      alg: "UTF8-LOCAL",
      data: bytesToBase64(encoded),
    });
  }

  const iv = globalThis.crypto.getRandomValues(new Uint8Array(12));
  const cipher = await subtle.encrypt({ name: "AES-GCM", iv }, key, encoded);
  return JSON.stringify({
    alg: "AES-256-GCM",
    mode: "device-local",
    iv: bytesToBase64(iv),
    ct: bytesToBase64(new Uint8Array(cipher)),
  });
}

export function isPassphraseProtectedBlob(blob: string): boolean {
  try {
    const parsed = JSON.parse(blob) as { alg?: string };
    return parsed?.alg === "PBKDF2-AES-256-GCM";
  } catch {
    return false;
  }
}

export async function decryptZakatPayload<T>(
  blob: string,
  passphrase?: string
): Promise<T | null> {
  try {
    const parsed = JSON.parse(blob) as {
      alg?: string;
      salt?: string;
      iv?: string;
      ct?: string;
      data?: string;
    };

    if (parsed?.alg === "UTF8-LOCAL" && typeof parsed.data === "string") {
      return JSON.parse(new TextDecoder().decode(base64ToBytes(parsed.data))) as T;
    }

    if (parsed?.alg === "PBKDF2-AES-256-GCM") {
      if (!passphrase || !parsed.salt || !parsed.iv || !parsed.ct || !globalThis.crypto?.subtle) {
        return null;
      }
      const key = await derivePassphraseKey(passphrase.trim(), base64ToBytes(parsed.salt));
      const plain = await globalThis.crypto.subtle.decrypt(
        { name: "AES-GCM", iv: base64ToBytes(parsed.iv) as BufferSource },
        key,
        base64ToBytes(parsed.ct) as BufferSource
      );
      return JSON.parse(new TextDecoder().decode(plain)) as T;
    }

    if (parsed?.alg === "AES-256-GCM" && parsed.iv && parsed.ct) {
      const key = await getOrCreateDeviceKey();
      if (!key || !globalThis.crypto?.subtle) return null;
      const plain = await globalThis.crypto.subtle.decrypt(
        { name: "AES-GCM", iv: base64ToBytes(parsed.iv) as BufferSource },
        key,
        base64ToBytes(parsed.ct) as BufferSource
      );
      return JSON.parse(new TextDecoder().decode(plain)) as T;
    }

    return parsed as unknown as T;
  } catch {
    return null;
  }
}
