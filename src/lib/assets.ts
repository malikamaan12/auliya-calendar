export const BASE_PATH = (process.env.NEXT_PUBLIC_BASE_PATH || "").replace(/\/+$/, "");

/**
 * Safely prepend BASE_PATH to root-relative asset/API paths without double-prefixing.
 */
export function assetUrl(path: string): string {
  if (!path) return path;
  if (/^(https?:|data:|blob:)/i.test(path)) return path;
  if (!path.startsWith("/")) return path;
  if (BASE_PATH && (path === BASE_PATH || path.startsWith(`${BASE_PATH}/`))) {
    return path;
  }
  return `${BASE_PATH}${path}`;
}

/**
 * Validate and sanitize user/CMS image URLs before using in CSS url() or <img>.
 * Allows only safe relative `/images/...` paths or `https://` URLs without CSS-breaking characters.
 */
export function sanitizeAssetUrl(raw: string | undefined | null, fallback = "/images/shrines/bareilly.jpg"): string {
  if (!raw || typeof raw !== "string") return fallback;
  const trimmed = raw.trim();
  if (!trimmed || /["'()\\\r\n<>]/.test(trimmed)) return fallback;
  if (trimmed.startsWith("/images/")) return trimmed;
  if (/^https:\/\/[^\s]+$/i.test(trimmed)) return trimmed;
  return fallback;
}
