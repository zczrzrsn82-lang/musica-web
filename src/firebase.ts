import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut as firebaseSignOut,
  type UserCredential,
} from 'firebase/auth';
import { doc, getDocFromServer, getFirestore } from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

export const SCOPES = ['https://www.googleapis.com/auth/gmail.send'] as const;

export const OWNER_ADMIN_EMAIL = 'rhyskavanagh56@gmail.com';
export const SUPPORT_ADMIN_EMAIL = 'support.musica@gmail.com';
export const WORK_ADMIN_EMAIL = 'musicaatwork@musica.irish';
export const NEWSLETTER_SENDER_EMAIL = 'nr.musica.newsletter@gmail.com';
export const BOOTSTRAPPED_ADMIN_EMAILS = [
  OWNER_ADMIN_EMAIL,
  SUPPORT_ADMIN_EMAIL,
  WORK_ADMIN_EMAIL,
  NEWSLETTER_SENDER_EMAIL,
] as const;

export const ALLOWED_GMAIL_SENDER_EMAILS = [
  NEWSLETTER_SENDER_EMAIL,
] as const;

export function isAllowedGmailSenderEmail(email?: string | null): boolean {
  if (!email) return false;
  const normalized = email.trim().toLowerCase();
  return ALLOWED_GMAIL_SENDER_EMAILS.some(
    (allowed) => allowed.toLowerCase() === normalized
  );
}

// Synchronized verbatim with firebase-blueprint.json and firestore.rules
export const BLUEPRINT_EMAIL_PATTERN =
  /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9-]+(\.[a-zA-Z0-9-]+)+$/;
export const BLUEPRINT_MAX_EMAIL_LEN = 254;
export const BLUEPRINT_MAX_SUBJECT_LEN = 200;
export const BLUEPRINT_MAX_PREVIEW_LEN = 200;
export const BLUEPRINT_MAX_BODY_LEN = 20000;
export const BLUEPRINT_MAX_RECIPIENTS = 500;
export const BLUEPRINT_MAX_POST_TITLE_LEN = 140;
export const BLUEPRINT_MAX_POST_VERSION_LEN = 40;
export const BLUEPRINT_MAX_POST_SUMMARY_LEN = 2000;
export const BLUEPRINT_MAX_POST_HIGHLIGHTS = 10;
export const BLUEPRINT_MAX_POST_HIGHLIGHT_LEN = 240;
export const BLUEPRINT_MAX_POST_LABEL_LEN = 80;
export const BLUEPRINT_MAX_POST_HASH_LEN = 60;
export const BLUEPRINT_MAX_TESTFLIGHT_URL_LEN = 300;
export const BLUEPRINT_TESTFLIGHT_URL_PATTERN = /^https:\/\/[a-zA-Z0-9./?_=&%-]+$/;
export const DEFAULT_TESTFLIGHT_URL =
  'https://apps.apple.com/app/testflight/id899247664';

/**
 * Generates a deterministic, URL/Firestore-safe document ID (<= 128 chars, ^[a-zA-Z0-9_-]+$)
 * from a normalized subscriber email so public users can self-service subscribe,
 * resubscribe, or unsubscribe without querying or reading the subscriber collection.
 */
export function emailToSubscriberDocId(email: string): string {
  const normalized = email.trim().toLowerCase();
  const safeSlug = normalized
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 88);

  // Two independent 32-bit FNV-1a style hashes for collision resistance
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  for (let i = 0; i < normalized.length; i += 1) {
    const code = normalized.charCodeAt(i);
    h1 ^= code;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= code + i;
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  const hashPart = `${(h1 >>> 0).toString(36)}_${(h2 >>> 0).toString(36)}`;
  return `sub_${safeSlug || 'member'}_${hashPart}`.slice(0, 120);
}

// In-memory only OAuth access token cache (never stored in localStorage/sessionStorage)
let cachedGmailAccessToken: string | null = null;
let cachedTokenUserUid: string | null = null;

function createBasicGoogleProvider(): GoogleAuthProvider {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  return provider;
}

function createGmailSenderProvider(loginHint?: string): GoogleAuthProvider {
  const provider = new GoogleAuthProvider();
  for (const scope of SCOPES) {
    provider.addScope(scope);
  }
  const params: Record<string, string> = { prompt: 'select_account' };
  if (loginHint) {
    params.login_hint = loginHint;
  }
  provider.setCustomParameters(params);
  return provider;
}

export function getCachedGmailAccessToken(uid?: string | null): string | null {
  if (!cachedGmailAccessToken) return null;
  if (uid && cachedTokenUserUid && cachedTokenUserUid !== uid) {
    return null;
  }
  return cachedGmailAccessToken;
}

export function clearCachedGmailAccessToken(): void {
  cachedGmailAccessToken = null;
  cachedTokenUserUid = null;
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export function generateSafeDocId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  const randomPart = Math.random().toString(36).slice(2, 12);
  return `doc_${Date.now().toString(36)}_${randomPart}`;
}

// Basic admin sign-in (identity only — never requests Gmail send permission)
export async function signInWithGooglePopup(): Promise<{ result: UserCredential }> {
  const provider = createBasicGoogleProvider();
  const result = await signInWithPopup(auth, provider);
  clearCachedGmailAccessToken();
  return { result };
}

// Separate Gmail sender connection (only invoked from Compose & Send for Musica accounts)
export async function connectGmailSenderPopup(options?: {
  loginHint?: string;
}): Promise<{
  result: UserCredential;
  accessToken: string | null;
  blockedPersonalEmail: boolean;
}> {
  const provider = createGmailSenderProvider(options?.loginHint);
  const result = await signInWithPopup(auth, provider);
  const signedInEmail = result.user.email;

  if (!isAllowedGmailSenderEmail(signedInEmail)) {
    clearCachedGmailAccessToken();
    return { result, accessToken: null, blockedPersonalEmail: true };
  }

  const credential = GoogleAuthProvider.credentialFromResult(result);
  const accessToken = credential?.accessToken ?? null;
  cachedGmailAccessToken = accessToken;
  cachedTokenUserUid = accessToken ? result.user.uid : null;
  return { result, accessToken, blockedPersonalEmail: false };
}

export async function signOutUser(): Promise<void> {
  clearCachedGmailAccessToken();
  await firebaseSignOut(auth);
}

async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

void testConnection();
