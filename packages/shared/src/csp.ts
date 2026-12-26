/**
 * The security headers of the app, in one place: the static `off` build writes them to `dist/_headers`
 * (apps/web/scripts/write-headers.ts) and the API process sets them on every response (doc 21 §2.1, §9.3).
 * `hash` is the script-src hash of the inline theme snippet, `bootStyle` the style-src hash of the loading picture
 * (apps/web/build/bootScreen.ts); both are read from the build's `csp.json`.
 */
export function csp(hash: string, bootStyle?: string): string {
  return [
    "default-src 'self'", `script-src 'self' '${hash}'`, `style-src 'self'${bootStyle ? ` '${bootStyle}'` : ''}`, "img-src 'self' data: blob:", "font-src 'self'",
    "media-src 'self' data: blob:", "connect-src 'self'", "worker-src 'self'", "manifest-src 'self'", "object-src 'none'",
    "base-uri 'self'", "form-action 'none'", "frame-ancestors 'none'",
  ].join('; ');
}

export const STATIC_SECURITY_HEADERS: Readonly<Record<string, string>> = {
  'Referrer-Policy': 'no-referrer',
  'X-Content-Type-Options': 'nosniff',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()',
  'Cross-Origin-Opener-Policy': 'same-origin',
};
