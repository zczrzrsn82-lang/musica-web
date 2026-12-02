import firebaseConfig from '../../firebase-applet-config.json';

/**
 * Google AdSense (web counterpart to Google AdMob) loader & GDPR consent manager.
 * Supports both build-time VITE_ADSENSE_* env vars and runtime settings managed
 * inside /hotstuff (stored in public Firestore document adSettings/public).
 *
 * Ad scripts are strictly consent-gated so no third-party ad cookies or requests fire
 * until a visitor explicitly accepts advertising cookies (EU/Ireland GDPR & ePrivacy).
 */

export const ADSENSE_CLIENT_PATTERN = /^ca-pub-\d{10,20}$/;
export const ADSENSE_SLOT_PATTERN = /^\d{6,16}$/;

const CONSENT_STORAGE_KEY = 'musica_ad_consent';
const CONSENT_EVENT = 'musica:ad-consent-changed';
const CONFIG_EVENT = 'musica:ad-config-changed';
const PREFERENCES_EVENT = 'musica:open-ad-preferences';
const SCRIPT_ELEMENT_ID = 'musica-adsense-script';
const META_ELEMENT_ID = 'musica-adsense-account-meta';

export type AdConsentStatus = 'accepted' | 'declined' | null;

export interface AdSenseRuntimeConfig {
  enabled: boolean;
  clientId: string;
  slotHome: string;
  slotRoom: string;
  slotIntelligence: string;
}

declare global {
  interface Window {
    adsbygoogle?: Array<Record<string, unknown>>;
  }
}

function readEnv(key: string): string {
  const val = (import.meta.env as Record<string, string | undefined>)[key];
  return typeof val === 'string' ? val.trim() : '';
}

function readEnvConfig(): AdSenseRuntimeConfig {
  const rawClient = readEnv('VITE_ADSENSE_CLIENT_ID');
  const rawHome = readEnv('VITE_ADSENSE_SLOT_HOME');
  const rawRoom = readEnv('VITE_ADSENSE_SLOT_ROOM');
  const rawIntel = readEnv('VITE_ADSENSE_SLOT_INTELLIGENCE');
  const clientId = ADSENSE_CLIENT_PATTERN.test(rawClient) ? rawClient : '';
  return {
    enabled: Boolean(clientId),
    clientId,
    slotHome: ADSENSE_SLOT_PATTERN.test(rawHome) ? rawHome : '',
    slotRoom: ADSENSE_SLOT_PATTERN.test(rawRoom) ? rawRoom : '',
    slotIntelligence: ADSENSE_SLOT_PATTERN.test(rawIntel) ? rawIntel : '',
  };
}

let runtimeConfig: AdSenseRuntimeConfig = readEnvConfig();
let firestoreLoaded = false;

/**
 * Extracts a valid Google AdSense Publisher ID (`ca-pub-...`) from:
 * - Raw ID (`ca-pub-1234567890123456` or `pub-1234567890123456`)
 * - Full AdSense `<script>` snippet (`client=ca-pub-...`)
 * - `<meta name="google-adsense-account" content="ca-pub-...">`
 * - `ads.txt` line (`google.com, pub-..., DIRECT, ...`)
 */
export function parseAdSenseClientId(rawInput: string): string | null {
  const trimmed = rawInput.trim();
  if (!trimmed) return null;

  const caMatch = trimmed.match(/ca-pub-(\d{10,20})/i);
  if (caMatch) {
    return `ca-pub-${caMatch[1]}`;
  }

  const pubMatch = trimmed.match(/\bpub-(\d{10,20})\b/i);
  if (pubMatch) {
    return `ca-pub-${pubMatch[1]}`;
  }

  return null;
}

/**
 * Extracts a valid numeric AdSense Ad Unit Slot ID (6–16 digits) from either
 * a plain slot ID or a pasted `<ins ... data-ad-slot="...">` snippet.
 */
export function parseAdSenseSlotId(rawInput: string): string | null {
  const trimmed = rawInput.trim();
  if (!trimmed) return null;

  if (ADSENSE_SLOT_PATTERN.test(trimmed)) {
    return trimmed;
  }

  const attrMatch = trimmed.match(/data-ad-slot\s*=\s*["']?(\d{6,16})["']?/i);
  if (attrMatch) {
    return attrMatch[1];
  }

  return null;
}

export function formatAdsTxtLine(clientId: string): string {
  const pubId = clientId.replace(/^ca-/i, '');
  return `google.com, ${pubId}, DIRECT, f08c47fec0942fa0`;
}

function syncVerificationMetaTag(clientId: string): void {
  if (typeof document === 'undefined') return;
  const existing = document.getElementById(META_ELEMENT_ID);
  if (!clientId || !ADSENSE_CLIENT_PATTERN.test(clientId)) {
    if (existing) existing.remove();
    return;
  }
  if (existing) {
    existing.setAttribute('content', clientId);
    return;
  }
  const meta = document.createElement('meta');
  meta.id = META_ELEMENT_ID;
  meta.name = 'google-adsense-account';
  meta.content = clientId;
  document.head.appendChild(meta);
}

export function getEffectiveAdConfig(): AdSenseRuntimeConfig {
  return { ...runtimeConfig };
}

export function applyRuntimeAdConfig(next: Partial<AdSenseRuntimeConfig>): void {
  const envDefaults = readEnvConfig();
  const clientId =
    typeof next.clientId === 'string' && ADSENSE_CLIENT_PATTERN.test(next.clientId)
      ? next.clientId
      : next.clientId === ''
        ? envDefaults.clientId
        : runtimeConfig.clientId;

  const slotHome =
    typeof next.slotHome === 'string' && ADSENSE_SLOT_PATTERN.test(next.slotHome)
      ? next.slotHome
      : next.slotHome === ''
        ? envDefaults.slotHome
        : runtimeConfig.slotHome;

  const slotRoom =
    typeof next.slotRoom === 'string' && ADSENSE_SLOT_PATTERN.test(next.slotRoom)
      ? next.slotRoom
      : next.slotRoom === ''
        ? envDefaults.slotRoom
        : runtimeConfig.slotRoom;

  const slotIntelligence =
    typeof next.slotIntelligence === 'string' && ADSENSE_SLOT_PATTERN.test(next.slotIntelligence)
      ? next.slotIntelligence
      : next.slotIntelligence === ''
        ? envDefaults.slotIntelligence
        : runtimeConfig.slotIntelligence;

  const enabled = typeof next.enabled === 'boolean' ? next.enabled : Boolean(clientId);

  runtimeConfig = {
    enabled,
    clientId,
    slotHome,
    slotRoom,
    slotIntelligence,
  };

  syncVerificationMetaTag(enabled ? clientId : '');

  if (enabled && clientId && getAdConsent() === 'accepted') {
    ensureAdSenseScriptLoaded();
  }

  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent<AdSenseRuntimeConfig>(CONFIG_EVENT, { detail: runtimeConfig })
    );
  }
}

interface FirestoreRestField {
  booleanValue?: boolean;
  stringValue?: string;
}

interface FirestoreRestDoc {
  fields?: Record<string, FirestoreRestField>;
}

export async function loadAdSenseConfigFromFirestore(): Promise<AdSenseRuntimeConfig> {
  if (firestoreLoaded) {
    return getEffectiveAdConfig();
  }
  firestoreLoaded = true;
  try {
    const projectId = firebaseConfig.projectId;
    const databaseId = firebaseConfig.firestoreDatabaseId || '(default)';
    const endpoint = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
      projectId
    )}/databases/${encodeURIComponent(databaseId)}/documents/adSettings/public`;

    const response = await fetch(endpoint, {
      method: 'GET',
      headers: { Accept: 'application/json' },
    });

    if (response.status === 404) {
      // Document not created yet — use defaults silently
      return getEffectiveAdConfig();
    }

    if (response.ok) {
      const payload = (await response.json()) as FirestoreRestDoc;
      const f = payload.fields;
      if (f) {
        applyRuntimeAdConfig({
          enabled: typeof f.enabled?.booleanValue === 'boolean' ? f.enabled.booleanValue : true,
          clientId: typeof f.clientId?.stringValue === 'string' ? f.clientId.stringValue : '',
          slotHome: typeof f.slotHome?.stringValue === 'string' ? f.slotHome.stringValue : '',
          slotRoom: typeof f.slotRoom?.stringValue === 'string' ? f.slotRoom.stringValue : '',
          slotIntelligence:
            typeof f.slotIntelligence?.stringValue === 'string'
              ? f.slotIntelligence.stringValue
              : '',
        });
      }
    } else if (runtimeConfig.clientId) {
      syncVerificationMetaTag(runtimeConfig.clientId);
    }
  } catch {
    // Keep env defaults cleanly if offline or document not created yet
    if (runtimeConfig.clientId) {
      syncVerificationMetaTag(runtimeConfig.clientId);
    }
  }
  return getEffectiveAdConfig();
}

export function subscribeAdConfig(
  listener: (config: AdSenseRuntimeConfig) => void
): () => void {
  const handler = (event: Event) => {
    const custom = event as CustomEvent<AdSenseRuntimeConfig>;
    listener(custom.detail ?? getEffectiveAdConfig());
  };
  window.addEventListener(CONFIG_EVENT, handler);
  return () => window.removeEventListener(CONFIG_EVENT, handler);
}

export function getAdSenseClientId(): string | null {
  if (!runtimeConfig.enabled) return null;
  return ADSENSE_CLIENT_PATTERN.test(runtimeConfig.clientId) ? runtimeConfig.clientId : null;
}

export function isAdSenseConfigured(): boolean {
  return getAdSenseClientId() !== null;
}

export function getAdSlotId(placement: 'home' | 'room' | 'intelligence'): string | null {
  if (!runtimeConfig.enabled) return null;
  const raw =
    placement === 'home'
      ? runtimeConfig.slotHome
      : placement === 'room'
        ? runtimeConfig.slotRoom
        : runtimeConfig.slotIntelligence;
  return ADSENSE_SLOT_PATTERN.test(raw) ? raw : null;
}

export function getAdConsent(): AdConsentStatus {
  try {
    const stored = window.localStorage.getItem(CONSENT_STORAGE_KEY);
    if (stored === 'accepted' || stored === 'declined') {
      return stored;
    }
  } catch {
    // Restricted storage environment
  }
  return null;
}

export function setAdConsent(status: 'accepted' | 'declined'): void {
  try {
    window.localStorage.setItem(CONSENT_STORAGE_KEY, status);
  } catch {
    // Restricted storage environment
  }
  if (status === 'accepted') {
    ensureAdSenseScriptLoaded();
  }
  window.dispatchEvent(new CustomEvent<AdConsentStatus>(CONSENT_EVENT, { detail: status }));
}

export function openAdPreferencesModal(): void {
  window.dispatchEvent(new CustomEvent(PREFERENCES_EVENT));
}

export function subscribeAdConsent(
  listener: (status: AdConsentStatus) => void
): () => void {
  const handler = (event: Event) => {
    const custom = event as CustomEvent<AdConsentStatus>;
    listener(custom.detail ?? getAdConsent());
  };
  window.addEventListener(CONSENT_EVENT, handler);
  return () => window.removeEventListener(CONSENT_EVENT, handler);
}

export function subscribeOpenAdPreferences(listener: () => void): () => void {
  window.addEventListener(PREFERENCES_EVENT, listener);
  return () => window.removeEventListener(PREFERENCES_EVENT, listener);
}

export function ensureAdSenseScriptLoaded(): boolean {
  if (typeof document === 'undefined') return false;
  const clientId = getAdSenseClientId();
  if (!clientId) return false;
  if (getAdConsent() !== 'accepted') return false;

  const expectedSrc = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(
    clientId
  )}`;
  const existing = document.getElementById(SCRIPT_ELEMENT_ID) as HTMLScriptElement | null;
  if (existing) {
    if (existing.src === expectedSrc) {
      return true;
    }
    existing.remove();
  }

  const script = document.createElement('script');
  script.id = SCRIPT_ELEMENT_ID;
  script.async = true;
  script.crossOrigin = 'anonymous';
  script.src = expectedSrc;
  document.head.appendChild(script);
  return true;
}
