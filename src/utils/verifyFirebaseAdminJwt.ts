/**
 * Runtime-agnostic (Cloudflare Workers + Node.js) RS256 Firebase Auth ID token verifier.
 * Uses Web Crypto API (`crypto.subtle`) and Google's official Secure Token JWKS
 * to verify that a Bearer token belongs to a verified bootstrapped Musica admin.
 */

const JWKS_URL =
  'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com';
const JWKS_CACHE_TTL_MS = 60 * 60 * 1000;

const BOOTSTRAPPED_ADMIN_EMAILS = new Set([
  'rhyskavanagh56@gmail.com',
  'support.musica@gmail.com',
  'musicaatwork@musica.irish',
]);

interface FirebaseJwk extends JsonWebKey {
  kid?: string;
}

let cachedJwks: FirebaseJwk[] = [];
let cachedJwksFetchedAt = 0;

function decodeBase64UrlToBytes(input: string): Uint8Array<ArrayBuffer> {
  const base64 = input.replace(/-/g, '+').replace(/_/g, '/');
  const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(new ArrayBuffer(binary.length));
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function decodeBase64UrlJson<T>(input: string): T | null {
  try {
    const text = new TextDecoder().decode(decodeBase64UrlToBytes(input));
    return JSON.parse(text) as T;
  } catch {
    return null;
  }
}

async function getFirebaseJwks(): Promise<FirebaseJwk[]> {
  const now = Date.now();
  if (cachedJwks.length > 0 && now - cachedJwksFetchedAt < JWKS_CACHE_TTL_MS) {
    return cachedJwks;
  }
  try {
    const res = await fetch(JWKS_URL, { headers: { Accept: 'application/json' } });
    if (res.ok) {
      const data = (await res.json()) as { keys?: FirebaseJwk[] };
      if (Array.isArray(data.keys) && data.keys.length > 0) {
        cachedJwks = data.keys;
        cachedJwksFetchedAt = now;
      }
    }
  } catch {
    // Keep any previously cached JWKS
  }
  return cachedJwks;
}

export async function verifyMusicaAdminBearerHeader(
  authHeader: string | null | undefined,
  projectId: string
): Promise<string | null> {
  if (!authHeader || !authHeader.startsWith('Bearer ') || !projectId) {
    return null;
  }

  const token = authHeader.slice(7).trim();
  const parts = token.split('.');
  if (parts.length !== 3) return null;

  const [headerB64, payloadB64, sigB64] = parts;
  const header = decodeBase64UrlJson<{ alg?: string; kid?: string }>(headerB64);
  const payload = decodeBase64UrlJson<{
    aud?: string;
    iss?: string;
    sub?: string;
    exp?: number;
    iat?: number;
    email?: string;
    email_verified?: boolean;
  }>(payloadB64);

  if (!header || !payload || header.alg !== 'RS256' || !header.kid) {
    return null;
  }

  const nowSec = Math.floor(Date.now() / 1000);
  if (
    payload.aud !== projectId ||
    payload.iss !== `https://securetoken.google.com/${projectId}` ||
    !payload.sub ||
    typeof payload.exp !== 'number' ||
    payload.exp <= nowSec ||
    typeof payload.iat !== 'number' ||
    payload.iat > nowSec + 120 ||
    payload.email_verified !== true ||
    typeof payload.email !== 'string'
  ) {
    return null;
  }

  const normalizedEmail = payload.email.trim().toLowerCase();
  if (!BOOTSTRAPPED_ADMIN_EMAILS.has(normalizedEmail)) {
    return null;
  }

  const jwks = await getFirebaseJwks();
  const matchingKey = jwks.find((k) => k.kid === header.kid);
  if (!matchingKey) return null;

  try {
    const cryptoKey = await crypto.subtle.importKey(
      'jwk',
      matchingKey,
      { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
      false,
      ['verify']
    );
    const signingInput = new TextEncoder().encode(`${headerB64}.${payloadB64}`);
    const signature = decodeBase64UrlToBytes(sigB64);
    const valid = await crypto.subtle.verify(
      'RSASSA-PKCS1-v1_5',
      cryptoKey,
      signature,
      signingInput
    );
    return valid ? normalizedEmail : null;
  } catch {
    return null;
  }
}
