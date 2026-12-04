import test from "node:test";
import assert from "node:assert/strict";
import {
  base64ToBytes,
  bytesToBase64,
  decryptZakatPayload,
  encryptZakatPayload,
  isPassphraseProtectedBlob,
  sha256Hex,
} from "@/lib/crypto-integrity";

test("sha256Hex matches standard NIST test vectors", async () => {
  assert.equal(
    await sha256Hex(""),
    "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855"
  );
  assert.equal(
    await sha256Hex("abc"),
    "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad"
  );
});

test("bytesToBase64 and base64ToBytes round-trip >120KB binary payloads and Arabic/Urdu Unicode without stack overflow", () => {
  const big = new Uint8Array(128 * 1024);
  for (let i = 0; i < big.length; i++) {
    big[i] = (i * 31) & 0xff;
  }
  const b64 = bytesToBase64(big);
  const decoded = base64ToBytes(b64);
  assert.equal(decoded.length, big.length);
  for (let i = 0; i < big.length; i += 997) {
    assert.equal(decoded[i], big[i], `Byte mismatch at offset ${i}`);
  }

  const unicodeText = "بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ — کنز الایمان — زکوٰۃ حساب";
  const utf8 = new TextEncoder().encode(unicodeText);
  const roundTripped = new TextDecoder().decode(base64ToBytes(bytesToBase64(utf8)));
  assert.equal(roundTripped, unicodeText);
});

test("PBKDF2-SHA256 + AES-256-GCM Zakat vault encrypts, decrypts, and rejects wrong passphrase or tampering", async () => {
  const payload = {
    currencyCode: "INR",
    goldGrams: 112.5,
    silverGrams: 612.36,
    cash: 250000,
    note: "رمضان زکوٰۃ",
  };

  const passphrase = "Sunni-Hanafi-Vault-Passphrase-786!";
  const blob = await encryptZakatPayload(payload, passphrase);
  assert.equal(isPassphraseProtectedBlob(blob), true, "Passphrase vault blob must be marked as passphrase-protected");

  const decrypted = await decryptZakatPayload<typeof payload>(blob, passphrase);
  assert.deepEqual(decrypted, payload);

  // Wrong passphrase must reject / return null (never silently return plaintext)
  let wrongFailed = false;
  try {
    const res = await decryptZakatPayload<typeof payload>(blob, "wrong-passphrase");
    if (res === null) wrongFailed = true;
  } catch {
    wrongFailed = true;
  }
  assert.equal(wrongFailed, true, "Wrong passphrase must fail decryption");

  // Tampered ciphertext must fail authentication tag check
  const parsed = JSON.parse(blob) as Record<string, string>;
  const ctBytes = base64ToBytes(parsed.ct);
  ctBytes[0] ^= 0xff;
  parsed.ct = bytesToBase64(ctBytes);
  let tamperedFailed = false;
  try {
    const res = await decryptZakatPayload<typeof payload>(JSON.stringify(parsed), passphrase);
    if (res === null) tamperedFailed = true;
  } catch {
    tamperedFailed = true;
  }
  assert.equal(tamperedFailed, true, "Tampered AES-GCM ciphertext must fail decryption");
});
