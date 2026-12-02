import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
} from 'firebase/firestore';
import {
  AlertCircle,
  ArrowUpRight,
  Check,
  CheckCircle2,
  Coins,
  Copy,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  History,
  LogOut,
  Mail,
  Newspaper,
  Pencil,
  Plus,
  Save,
  Search,
  Send,
  ShieldAlert,
  Sparkles,
  Trash2,
  UserCheck,
  UserMinus,
  Users,
  X,
} from 'lucide-react';
import { useFirebase } from '../context/FirebaseContext';
import {
  BLUEPRINT_MAX_BODY_LEN,
  BLUEPRINT_MAX_EMAIL_LEN,
  BLUEPRINT_MAX_POST_HASH_LEN,
  BLUEPRINT_MAX_POST_HIGHLIGHT_LEN,
  BLUEPRINT_MAX_POST_HIGHLIGHTS,
  BLUEPRINT_MAX_POST_LABEL_LEN,
  BLUEPRINT_MAX_POST_SUMMARY_LEN,
  BLUEPRINT_MAX_POST_TITLE_LEN,
  BLUEPRINT_MAX_POST_VERSION_LEN,
  BLUEPRINT_MAX_PREVIEW_LEN,
  BLUEPRINT_MAX_RECIPIENTS,
  BLUEPRINT_MAX_SUBJECT_LEN,
  BLUEPRINT_MAX_TESTFLIGHT_URL_LEN,
  BLUEPRINT_TESTFLIGHT_URL_PATTERN,
  db,
  DEFAULT_TESTFLIGHT_URL,
  emailToSubscriberDocId,
  generateSafeDocId,
  handleFirestoreError,
  NEWSLETTER_SENDER_EMAIL,
  OperationType,
} from '../firebase';
import { NavigateFn } from '../types/navigation';
import { normalizeEmail, validateEmail } from '../utils/emailValidation';
import {
  applyRuntimeAdConfig,
  formatAdsTxtLine,
  parseAdSenseClientId,
  parseAdSenseSlotId,
} from '../utils/adSense';
import {
  sendNewsletterViaGmail,
  sendTestflightWelcomeViaGmail,
} from '../utils/gmailSender';
import {
  dispatchWelcomeEmail,
  fetchNewsletterServerStatus,
} from '../utils/newsletterApi';
import { syncAuthoritativeSubscriberStats } from '../utils/subscriberStats';

interface AdminPageProps {
  onNavigate: NavigateFn;
}

interface Subscriber {
  id: string;
  email: string;
  status: 'active' | 'unsubscribed';
  source: 'newsletter-form' | 'admin-added';
  subscribedAt: string;
  updatedAt: string;
  testflightSent: boolean;
}

interface Campaign {
  id: string;
  subject: string;
  previewText: string;
  body: string;
  recipientCount: number;
  recipients: string[];
  status: 'sent' | 'saved_draft' | 'partial_failure';
  provider: 'gmail' | 'firestore' | 'mailto';
  createdByEmail: string;
  sentAt: string;
  errorSummary?: string;
}

type PostCategory = 'features' | 'design' | 'safety';

interface MusicaRoomPost {
  id: string;
  title: string;
  version: string;
  category: PostCategory;
  summary: string;
  highlights: string[];
  targetPath: '/' | '/intelligence';
  targetHash: string;
  targetLabel: string;
  published: boolean;
  createdByUid: string;
  createdAt: string;
  updatedAt: string;
}

const POST_CATEGORY_LABELS: Record<PostCategory, string> = {
  features: 'Features',
  design: 'Design & Visuals',
  safety: 'Safety & Intelligence',
};

const ROOM_DESTINATIONS: Array<{
  id: string;
  label: string;
  targetPath: '/' | '/intelligence';
  targetHash: string;
  targetLabel: string;
}> = [
  { id: 'overview', label: 'Overview (Home)', targetPath: '/', targetHash: '', targetLabel: 'Explore Overview' },
  { id: 'dashboard', label: 'Dashboard', targetPath: '/', targetHash: 'dashboard', targetLabel: 'Explore Dashboard' },
  { id: 'friends', label: 'Friends', targetPath: '/', targetHash: 'friends', targetLabel: 'Explore Friends' },
  { id: 'groups', label: 'Groups', targetPath: '/', targetHash: 'groups', targetLabel: 'Explore Groups' },
  { id: 'map', label: 'Sound Map', targetPath: '/', targetHash: 'map', targetLabel: 'Explore Sound Map' },
  { id: 'atmosphere', label: 'Live Atmosphere', targetPath: '/', targetHash: 'atmosphere', targetLabel: 'Explore Live Atmosphere' },
  { id: 'intelligence', label: 'Musica Intelligence', targetPath: '/intelligence', targetHash: '', targetLabel: 'Explore Musica Intelligence' },
];

type AdminTab = 'subscribers' | 'compose' | 'history' | 'musica-room' | 'ads';
type StatusFilter = 'all' | 'active' | 'unsubscribed';

function escapeCsvCell(value: string): string {
  const trimmedStart = value.trimStart();
  const neutralized = /^[=+\-@\t\r]/.test(trimmedStart) ? `'${value}` : value;
  return `"${neutralized.replace(/"/g, '""')}"`;
}

function timestampToIso(value: unknown): string {
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }
  if (
    value &&
    typeof value === 'object' &&
    'toDate' in value &&
    typeof (value as { toDate: unknown }).toDate === 'function'
  ) {
    return (value as { toDate: () => Date }).toDate().toISOString();
  }
  if (typeof value === 'string') {
    return value;
  }
  return new Date().toISOString();
}

function formatDateTime(iso: string): string {
  try {
    return new Intl.DateTimeFormat('en-IE', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

function formatGoogleAuthError(err: unknown): string {
  const code =
    err && typeof err === 'object' && 'code' in err
      ? String((err as { code?: string }).code)
      : '';
  if (code === 'auth/popup-closed-by-user') {
    return 'Sign-in was cancelled. Click Sign in with Google to try again.';
  }
  if (code === 'auth/popup-blocked') {
    return 'Your browser blocked the Google sign-in popup. Please allow popups for this site and try again.';
  }
  if (code === 'auth/unauthorized-domain') {
    return `This domain (${window.location.hostname}) is not authorized in Firebase Auth yet. Add it under Firebase Console → Authentication → Settings → Authorized domains.`;
  }
  if (code === 'auth/network-request-failed') {
    return 'Network error while contacting Google Sign-In. Check your connection and try again.';
  }
  return err instanceof Error ? err.message : 'Google Sign-In failed. Please try again.';
}

const GoogleMark: React.FC = () => (
  <svg className="w-[18px] h-[18px] shrink-0 block" viewBox="0 0 48 48" aria-hidden="true">
    <path
      fill="#EA4335"
      d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
    />
    <path
      fill="#4285F4"
      d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
    />
    <path
      fill="#FBBC05"
      d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
    />
    <path
      fill="#34A853"
      d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
    />
  </svg>
);

export const AdminPage: React.FC<AdminPageProps> = ({ onNavigate }) => {
  const {
    user,
    authReady,
    isAdmin,
    adminCheckLoading,
    gmailAccessToken,
    isAllowedGmailSender,
    signInWithGoogle,
    connectMusicaGmail,
    clearGmailToken,
    signOut,
  } = useFirebase();

  const [authSubmitting, setAuthSubmitting] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [connectingGmail, setConnectingGmail] = useState(false);

  // Dashboard state
  const [activeTab, setActiveTab] = useState<AdminTab>('subscribers');
  const [subscribers, setSubscribers] = useState<Subscriber[]>([]);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [roomPosts, setRoomPosts] = useState<MusicaRoomPost[]>([]);
  const [dataLoading, setDataLoading] = useState(true);
  const [fatalError, setFatalError] = useState<Error | null>(null);
  const [toast, setToast] = useState<{ kind: 'success' | 'info' | 'error'; text: string } | null>(
    null
  );

  // Subscribers filters & actions
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [newEmail, setNewEmail] = useState('');
  const [newEmailError, setNewEmailError] = useState<string | null>(null);
  const [addingEmail, setAddingEmail] = useState(false);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const [pendingDeleteCampaignId, setPendingDeleteCampaignId] = useState<string | null>(null);
  const [copiedBcc, setCopiedBcc] = useState(false);

  // Newsletter composer state
  const [targetMode, setTargetMode] = useState<'all-active' | 'selected'>('all-active');
  const [subject, setSubject] = useState('');
  const [previewText, setPreviewText] = useState('');
  const [body, setBody] = useState('');
  const [includeTestflightCta, setIncludeTestflightCta] = useState(true);
  const [composerError, setComposerError] = useState<string | null>(null);
  const [savingCampaign, setSavingCampaign] = useState(false);
  const [sendingGmail, setSendingGmail] = useState(false);
  const [confirmSendOpen, setConfirmSendOpen] = useState(false);

  // TestFlight Beta Link & Auto-Send settings state
  const [testflightUrl, setTestflightUrl] = useState(DEFAULT_TESTFLIGHT_URL);
  const [testflightUrlDraft, setTestflightUrlDraft] = useState(DEFAULT_TESTFLIGHT_URL);
  const [autoSendTestflight, setAutoSendTestflight] = useState(true);
  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsError, setSettingsError] = useState<string | null>(null);
  const [sendingTestflightId, setSendingTestflightId] = useState<string | null>(null);
  const [sendingTestEmail, setSendingTestEmail] = useState(false);
  const [serverAutoSender, setServerAutoSender] = useState<{
    checked: boolean;
    configured: boolean;
    verified: boolean;
    senderEmail: string | null;
    provider?: string | null;
    runtime?: string | null;
    staticHost: boolean;
    hint?: string;
  }>({ checked: false, configured: false, verified: false, senderEmail: null, staticHost: false });
  const inFlightTestflightIdsRef = useRef<Set<string>>(new Set());

  // Musica Room post composer state
  const [editingPostId, setEditingPostId] = useState<string | null>(null);
  const [postTitle, setPostTitle] = useState('');
  const [postVersion, setPostVersion] = useState('v1.0');
  const [postCategory, setPostCategory] = useState<PostCategory>('features');
  const [postSummary, setPostSummary] = useState('');
  const [postHighlightsText, setPostHighlightsText] = useState('');
  const [postDestinationId, setPostDestinationId] = useState('overview');
  const [postPublished, setPostPublished] = useState(true);
  const [postError, setPostError] = useState<string | null>(null);
  const [savingPost, setSavingPost] = useState(false);
  const [pendingDeletePostId, setPendingDeletePostId] = useState<string | null>(null);

  // Google AdSense monetization settings state
  const [adsEnabled, setAdsEnabled] = useState(true);
  const [adClientInput, setAdClientInput] = useState('');
  const [adSlotHomeInput, setAdSlotHomeInput] = useState('');
  const [adSlotRoomInput, setAdSlotRoomInput] = useState('');
  const [adSlotIntelInput, setAdSlotIntelInput] = useState('');
  const [savingAds, setSavingAds] = useState(false);
  const [adsError, setAdsError] = useState<string | null>(null);
  const [copiedAdsTxt, setCopiedAdsTxt] = useState(false);

  if (fatalError) {
    throw fatalError;
  }

  const showToast = useCallback((kind: 'success' | 'info' | 'error', text: string) => {
    setToast({ kind, text });
  }, []);

  // Attach real-time Firestore listeners only once auth is ready and user is a verified admin
  useEffect(() => {
    if (!authReady || !user || !isAdmin) {
      setSubscribers([]);
      setCampaigns([]);
      setRoomPosts([]);
      setDataLoading(false);
      return;
    }

    setDataLoading(true);
    let subscribersLoaded = false;
    let campaignsLoaded = false;
    let roomPostsLoaded = false;

    const markLoaded = () => {
      if (subscribersLoaded && campaignsLoaded && roomPostsLoaded) {
        setDataLoading(false);
      }
    };

    const subscribersQuery = query(
      collection(db, 'newsletterSubscribers'),
      orderBy('subscribedAt', 'desc')
    );

    const unsubscribeSubscribers = onSnapshot(
      subscribersQuery,
      (snapshot) => {
        const rawItems: Subscriber[] = snapshot.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            email: typeof d.email === 'string' ? d.email : '',
            status: d.status === 'unsubscribed' ? 'unsubscribed' : 'active',
            source: d.source === 'admin-added' ? 'admin-added' : 'newsletter-form',
            subscribedAt: timestampToIso(d.subscribedAt),
            updatedAt: timestampToIso(d.updatedAt ?? d.subscribedAt),
            testflightSent: d.testflightSent === true,
          };
        });

        // Deduplicate by normalized email so legacy random-UUID docs never override
        // a newer self-service unsubscribe recorded under the deterministic doc ID.
        const byEmail = new Map<string, Subscriber[]>();
        for (const item of rawItems) {
          const key = item.email.trim().toLowerCase() || item.id;
          const group = byEmail.get(key) ?? [];
          group.push(item);
          byEmail.set(key, group);
        }

        const deduped: Subscriber[] = [];
        const staleLegacyIdsToUnsubscribe: string[] = [];

        for (const group of byEmail.values()) {
          group.sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt));
          const latest = group[0];
          const deterministicId = emailToSubscriberDocId(latest.email);
          const deterministicDoc = group.find((g) => g.id === deterministicId);
          const primary =
            deterministicDoc &&
            Date.parse(deterministicDoc.updatedAt) >= Date.parse(latest.updatedAt) - 1000
              ? deterministicDoc
              : latest;

          deduped.push({
            ...primary,
            testflightSent: group.some((g) => g.testflightSent),
          });

          if (primary.status === 'unsubscribed') {
            for (const docItem of group) {
              if (docItem.id !== primary.id && docItem.status === 'active') {
                staleLegacyIdsToUnsubscribe.push(docItem.id);
              }
            }
          }
        }

        deduped.sort((a, b) => Date.parse(b.subscribedAt) - Date.parse(a.subscribedAt));
        setSubscribers(deduped);

        // Keep public non-PII subscriber count synced with authoritative Firestore records
        const authoritativeActiveCount = deduped.filter((item) => item.status === 'active').length;
        void syncAuthoritativeSubscriberStats(authoritativeActiveCount, deduped.length);

        // Quietly mark any stale duplicate legacy docs as unsubscribed in Firestore
        for (const legacyId of staleLegacyIdsToUnsubscribe) {
          void updateDoc(doc(db, 'newsletterSubscribers', legacyId), {
            status: 'unsubscribed',
            updatedAt: serverTimestamp(),
          }).catch(() => {});
        }

        subscribersLoaded = true;
        markLoaded();
      },
      (err) => {
        try {
          handleFirestoreError(err, OperationType.LIST, 'newsletterSubscribers');
        } catch (wrapped) {
          setFatalError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
        }
      }
    );

    const unsubscribeSettings = onSnapshot(
      doc(db, 'appSettings', 'public'),
      (docSnap) => {
        if (docSnap.exists()) {
          const d = docSnap.data();
          if (typeof d.testflightUrl === 'string' && d.testflightUrl.startsWith('https://')) {
            setTestflightUrl(d.testflightUrl);
            setTestflightUrlDraft(d.testflightUrl);
          }
          if (typeof d.autoSendTestflight === 'boolean') {
            setAutoSendTestflight(d.autoSendTestflight);
          }
        }
      },
      (err) => {
        try {
          handleFirestoreError(err, OperationType.GET, 'appSettings/public');
        } catch {
          // Keep default TestFlight URL
        }
      }
    );

    const unsubscribeAdSettings = onSnapshot(
      doc(db, 'adSettings', 'public'),
      (docSnap) => {
        if (docSnap.exists()) {
          const d = docSnap.data();
          const nextEnabled = typeof d.enabled === 'boolean' ? d.enabled : true;
          const nextClient = typeof d.clientId === 'string' ? d.clientId : '';
          const nextHome = typeof d.slotHome === 'string' ? d.slotHome : '';
          const nextRoom = typeof d.slotRoom === 'string' ? d.slotRoom : '';
          const nextIntel = typeof d.slotIntelligence === 'string' ? d.slotIntelligence : '';
          setAdsEnabled(nextEnabled);
          setAdClientInput(nextClient);
          setAdSlotHomeInput(nextHome);
          setAdSlotRoomInput(nextRoom);
          setAdSlotIntelInput(nextIntel);
          applyRuntimeAdConfig({
            enabled: nextEnabled,
            clientId: nextClient,
            slotHome: nextHome,
            slotRoom: nextRoom,
            slotIntelligence: nextIntel,
          });
        }
      },
      (err) => {
        try {
          handleFirestoreError(err, OperationType.GET, 'adSettings/public');
        } catch {
          // Keep default empty AdSense config
        }
      }
    );

    const campaignsQuery = query(
      collection(db, 'newsletterCampaigns'),
      orderBy('sentAt', 'desc')
    );

    const unsubscribeCampaigns = onSnapshot(
      campaignsQuery,
      (snapshot) => {
        const items: Campaign[] = snapshot.docs.map((docSnap) => {
          const d = docSnap.data();
          const provider =
            d.provider === 'gmail' || d.provider === 'mailto' ? d.provider : 'firestore';
          return {
            id: docSnap.id,
            subject: typeof d.subject === 'string' ? d.subject : '',
            previewText: typeof d.previewText === 'string' ? d.previewText : '',
            body: typeof d.body === 'string' ? d.body : '',
            recipientCount: typeof d.recipientCount === 'number' ? d.recipientCount : 0,
            recipients: Array.isArray(d.recipients)
              ? d.recipients.filter((r): r is string => typeof r === 'string')
              : [],
            status:
              d.status === 'sent' || d.status === 'partial_failure'
                ? d.status
                : 'saved_draft',
            provider,
            createdByEmail: typeof d.createdByEmail === 'string' ? d.createdByEmail : '',
            sentAt: timestampToIso(d.sentAt),
            errorSummary: typeof d.errorSummary === 'string' ? d.errorSummary : undefined,
          };
        });
        setCampaigns(items);
        campaignsLoaded = true;
        markLoaded();
      },
      (err) => {
        try {
          handleFirestoreError(err, OperationType.LIST, 'newsletterCampaigns');
        } catch (wrapped) {
          setFatalError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
        }
      }
    );

    const roomPostsQuery = query(
      collection(db, 'musicaRoomPosts'),
      orderBy('createdAt', 'desc')
    );

    const unsubscribeRoomPosts = onSnapshot(
      roomPostsQuery,
      (snapshot) => {
        const items: MusicaRoomPost[] = snapshot.docs.map((docSnap) => {
          const d = docSnap.data();
          const category: PostCategory =
            d.category === 'design' || d.category === 'safety' ? d.category : 'features';
          return {
            id: docSnap.id,
            title: typeof d.title === 'string' ? d.title : '',
            version: typeof d.version === 'string' ? d.version : 'Update',
            category,
            summary: typeof d.summary === 'string' ? d.summary : '',
            highlights: Array.isArray(d.highlights)
              ? d.highlights.filter((item): item is string => typeof item === 'string')
              : [],
            targetPath: d.targetPath === '/intelligence' ? '/intelligence' : '/',
            targetHash: typeof d.targetHash === 'string' ? d.targetHash : '',
            targetLabel:
              typeof d.targetLabel === 'string' ? d.targetLabel : 'Explore Overview',
            published: d.published === true,
            createdByUid: typeof d.createdByUid === 'string' ? d.createdByUid : '',
            createdAt: timestampToIso(d.createdAt),
            updatedAt: timestampToIso(d.updatedAt),
          };
        });
        setRoomPosts(items);
        roomPostsLoaded = true;
        markLoaded();
      },
      (err) => {
        try {
          handleFirestoreError(err, OperationType.LIST, 'musicaRoomPosts');
        } catch (wrapped) {
          setFatalError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
        }
      }
    );

    return () => {
      unsubscribeSubscribers();
      unsubscribeSettings();
      unsubscribeAdSettings();
      unsubscribeCampaigns();
      unsubscribeRoomPosts();
    };
  }, [authReady, user, isAdmin]);

  // Keep selectedIds synced with still-existing subscribers
  useEffect(() => {
    const validSet = new Set(subscribers.map((s) => s.id));
    setSelectedIds((prev) => prev.filter((id) => validSet.has(id)));
  }, [subscribers]);

  // Check whether 24/7 server-side SMTP auto-sending is configured & verified
  useEffect(() => {
    if (!authReady || !user || !isAdmin) return;
    let active = true;
    const checkServerSender = async () => {
      const status = await fetchNewsletterServerStatus(true);
      if (!active) return;
      setServerAutoSender({
        checked: true,
        configured: status.configured,
        verified: status.verified,
        senderEmail: status.senderEmail,
        provider: status.provider,
        runtime: status.runtime,
        staticHost: status.staticHost,
        hint: status.hint,
      });
    };
    void checkServerSender();
    return () => {
      active = false;
    };
  }, [authReady, user, isAdmin]);

  // Auto-dispatch TestFlight welcome emails for any pending active subscriber (testflightSent === false)
  // Uses verified 24/7 server SMTP first, or falls back to connected support.musica@gmail.com OAuth on static hosts.
  useEffect(() => {
    if (!authReady || !user || !isAdmin || !autoSendTestflight || !serverAutoSender.checked) {
      return;
    }

    const canUseServerSmtp = serverAutoSender.verified;
    const canUseGmailOAuth = Boolean(isAllowedGmailSender && gmailAccessToken);
    if (!canUseServerSmtp && !canUseGmailOAuth) {
      return;
    }

    const pendingSubscribers = subscribers.filter(
      (item) =>
        item.status === 'active' &&
        !item.testflightSent &&
        item.email &&
        !inFlightTestflightIdsRef.current.has(item.id)
    );

    if (pendingSubscribers.length === 0) return;

    let cancelled = false;

    const runAutoDispatch = async () => {
      for (const subscriber of pendingSubscribers) {
        if (cancelled) break;
        inFlightTestflightIdsRef.current.add(subscriber.id);
        try {
          let deliveredOrAlreadySent = false;
          let wasAlreadySent = false;

          if (canUseServerSmtp) {
            const dispatch = await dispatchWelcomeEmail({
              email: subscriber.email,
              testflightUrl,
              mode: 'auto',
            });
            deliveredOrAlreadySent = dispatch.sent || dispatch.alreadySent;
            wasAlreadySent = dispatch.alreadySent;
          } else if (canUseGmailOAuth && gmailAccessToken) {
            const res = await sendTestflightWelcomeViaGmail({
              accessToken: gmailAccessToken,
              senderEmail: NEWSLETTER_SENDER_EMAIL,
              recipientEmail: subscriber.email,
              testflightUrl,
            });
            if (res.authExpired) {
              clearGmailToken();
              inFlightTestflightIdsRef.current.delete(subscriber.id);
              break;
            }
            deliveredOrAlreadySent = res.delivered > 0;
          }

          if (deliveredOrAlreadySent) {
            const docPath = `newsletterSubscribers/${subscriber.id}`;
            try {
              await updateDoc(doc(db, 'newsletterSubscribers', subscriber.id), {
                status: subscriber.status,
                testflightSent: true,
                updatedAt: serverTimestamp(),
              });
            } catch (err) {
              try {
                handleFirestoreError(err, OperationType.UPDATE, docPath);
              } catch {
                // Ignore transient update error
              }
            }
            if (!wasAlreadySent) {
              showToast('success', `Auto-sent Musica TestFlight welcome email to ${subscriber.email}.`);
            }
          } else {
            inFlightTestflightIdsRef.current.delete(subscriber.id);
          }
        } catch {
          inFlightTestflightIdsRef.current.delete(subscriber.id);
        }
      }
    };

    void runAutoDispatch();

    return () => {
      cancelled = true;
    };
  }, [
    authReady,
    user,
    isAdmin,
    autoSendTestflight,
    serverAutoSender.checked,
    serverAutoSender.verified,
    isAllowedGmailSender,
    gmailAccessToken,
    subscribers,
    testflightUrl,
    clearGmailToken,
    showToast,
  ]);

  const handleGoogleSignIn = async () => {
    setAuthError(null);
    setAuthSubmitting(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      setAuthError(formatGoogleAuthError(err));
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleConnectGmail = async () => {
    setComposerError(null);
    setConnectingGmail(true);
    try {
      const { accessToken, blockedPersonalEmail, email } = await connectMusicaGmail();
      if (blockedPersonalEmail) {
        setComposerError(
          `You selected ${email ?? 'another account'}, but newsletters can only be sent from ${NEWSLETTER_SENDER_EMAIL}. Pick ${NEWSLETTER_SENDER_EMAIL} in Google Sign-In (create that Gmail account at accounts.google.com first if it does not exist yet).`
        );
      } else if (accessToken) {
        showToast(
          'success',
          `Connected ${NEWSLETTER_SENDER_EMAIL} for sending newsletters.`
        );
      } else {
        setComposerError('Google did not return a Gmail sending permission token. Please try again.');
      }
    } catch (err) {
      setComposerError(formatGoogleAuthError(err));
    } finally {
      setConnectingGmail(false);
    }
  };

  const handleSignOut = async () => {
    setAuthError(null);
    setToast(null);
    setSelectedIds([]);
    setConfirmSendOpen(false);
    try {
      await signOut();
    } catch {
      // Ignore sign-out errors
    }
  };

  const activeSubscribers = useMemo(
    () => subscribers.filter((item) => item.status === 'active'),
    [subscribers]
  );

  const unsubscribedCount = subscribers.length - activeSubscribers.length;

  const filteredSubscribers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return subscribers.filter((item) => {
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;
      if (q && !item.email.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [subscribers, searchQuery, statusFilter]);

  const selectedActiveSubscribers = useMemo(
    () => activeSubscribers.filter((item) => selectedIds.includes(item.id)),
    [activeSubscribers, selectedIds]
  );

  const composerRecipients =
    targetMode === 'selected' ? selectedActiveSubscribers : activeSubscribers;

  const allFilteredSelected =
    filteredSubscribers.length > 0 &&
    filteredSubscribers.every((item) => selectedIds.includes(item.id));

  const toggleSelectAllFiltered = () => {
    if (allFilteredSelected) {
      const filteredSet = new Set(filteredSubscribers.map((item) => item.id));
      setSelectedIds((prev) => prev.filter((id) => !filteredSet.has(id)));
    } else {
      const next = new Set(selectedIds);
      filteredSubscribers.forEach((item) => next.add(item.id));
      setSelectedIds(Array.from(next));
    }
  };

  const toggleSelectOne = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((existing) => existing !== id) : [...prev, id]
    );
  };

  const handleAddSubscriber = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!user || !isAdmin) return;

    const validationError = validateEmail(newEmail);
    if (validationError) {
      setNewEmailError(validationError);
      return;
    }

    const normalized = normalizeEmail(newEmail).slice(0, BLUEPRINT_MAX_EMAIL_LEN);
    if (subscribers.some((item) => item.email.toLowerCase() === normalized)) {
      setNewEmailError('That email address is already on the subscriber list.');
      return;
    }

    setNewEmailError(null);
    setAddingEmail(true);
    const docId = emailToSubscriberDocId(normalized);
    const docPath = `newsletterSubscribers/${docId}`;

    try {
      await setDoc(doc(db, 'newsletterSubscribers', docId), {
        email: normalized,
        status: 'active',
        source: 'admin-added',
        testflightSent: false,
        subscribedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setNewEmail('');
      showToast('success', `Added ${normalized} to subscribers.`);
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.CREATE, docPath);
      } catch {
        setNewEmailError('Could not add subscriber right now. Please try again.');
      }
    } finally {
      setAddingEmail(false);
    }
  };

  const handleSaveTestflightSettings = async (
    nextUrl?: string,
    nextAutoSend?: boolean
  ) => {
    if (!user || !isAdmin) return;
    setSettingsError(null);

    const candidateUrl = (nextUrl ?? testflightUrlDraft).trim();
    const candidateAutoSend = nextAutoSend ?? autoSendTestflight;

    if (
      !candidateUrl ||
      candidateUrl.length < 8 ||
      candidateUrl.length > BLUEPRINT_MAX_TESTFLIGHT_URL_LEN ||
      !BLUEPRINT_TESTFLIGHT_URL_PATTERN.test(candidateUrl)
    ) {
      setSettingsError(
        'Enter a valid HTTPS TestFlight URL (for example, https://testflight.apple.com/join/...).'
      );
      return;
    }

    setSavingSettings(true);
    const docPath = 'appSettings/public';
    try {
      await setDoc(doc(db, 'appSettings', 'public'), {
        testflightUrl: candidateUrl,
        autoSendTestflight: candidateAutoSend,
        updatedByUid: user.uid,
        updatedAt: serverTimestamp(),
      });
      setTestflightUrl(candidateUrl);
      setTestflightUrlDraft(candidateUrl);
      setAutoSendTestflight(candidateAutoSend);
      showToast('success', 'Saved Musica TestFlight link & auto-send preferences.');
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.WRITE, docPath);
      } catch {
        setSettingsError('Could not save TestFlight settings right now.');
      }
    } finally {
      setSavingSettings(false);
    }
  };

  const handleSaveAdSettings = async (overrideEnabled?: boolean) => {
    if (!user || !isAdmin) return;
    setAdsError(null);

    const trimmedClient = adClientInput.trim();
    const parsedClient = trimmedClient ? parseAdSenseClientId(trimmedClient) : '';
    if (trimmedClient && !parsedClient) {
      setAdsError(
        'Could not find a Google AdSense Publisher ID. Paste your ca-pub-... ID or the full AdSense code snippet.'
      );
      return;
    }

    const trimmedHome = adSlotHomeInput.trim();
    const parsedHome = trimmedHome ? parseAdSenseSlotId(trimmedHome) : '';
    if (trimmedHome && !parsedHome) {
      setAdsError('Home Page Slot ID must be a 6–16 digit AdSense slot number (or paste the <ins> snippet).');
      return;
    }

    const trimmedRoom = adSlotRoomInput.trim();
    const parsedRoom = trimmedRoom ? parseAdSenseSlotId(trimmedRoom) : '';
    if (trimmedRoom && !parsedRoom) {
      setAdsError('Musica Room Slot ID must be a 6–16 digit AdSense slot number (or paste the <ins> snippet).');
      return;
    }

    const trimmedIntel = adSlotIntelInput.trim();
    const parsedIntel = trimmedIntel ? parseAdSenseSlotId(trimmedIntel) : '';
    if (trimmedIntel && !parsedIntel) {
      setAdsError('Musica Intelligence Slot ID must be a 6–16 digit AdSense slot number (or paste the <ins> snippet).');
      return;
    }

    const nextEnabled = overrideEnabled ?? adsEnabled;
    const finalClient = parsedClient || '';
    const finalHome = parsedHome || '';
    const finalRoom = parsedRoom || '';
    const finalIntel = parsedIntel || '';

    setSavingAds(true);
    const docPath = 'adSettings/public';
    try {
      await setDoc(doc(db, 'adSettings', 'public'), {
        enabled: nextEnabled,
        clientId: finalClient,
        slotHome: finalHome,
        slotRoom: finalRoom,
        slotIntelligence: finalIntel,
        updatedByUid: user.uid,
        updatedAt: serverTimestamp(),
      });
      setAdsEnabled(nextEnabled);
      setAdClientInput(finalClient);
      setAdSlotHomeInput(finalHome);
      setAdSlotRoomInput(finalRoom);
      setAdSlotIntelInput(finalIntel);
      applyRuntimeAdConfig({
        enabled: nextEnabled,
        clientId: finalClient,
        slotHome: finalHome,
        slotRoom: finalRoom,
        slotIntelligence: finalIntel,
      });
      void fetch('/api/ads/refresh', { method: 'POST' }).catch(() => {});
      showToast(
        'success',
        finalClient
          ? nextEnabled
            ? `Saved Google AdSense (${finalClient}). Your site verification tag and /ads.txt are live.`
            : 'Saved AdSense ID with ads currently paused.'
          : 'Cleared AdSense settings.'
      );
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.WRITE, docPath);
      } catch {
        setAdsError('Could not save AdSense settings right now. Please try again.');
      }
    } finally {
      setSavingAds(false);
    }
  };

  const handleSendTestWelcomeToSelf = async () => {
    if (!user?.email || !isAdmin) return;
    setSendingTestEmail(true);
    try {
      const idToken = await user.getIdToken();
      const dispatch = await dispatchWelcomeEmail({
        email: user.email,
        testflightUrl,
        mode: 'test',
        idToken,
      });
      if (dispatch.sent) {
        showToast(
          'success',
          `Sent a live test welcome email to ${user.email}. Check your inbox (and spam folder).`
        );
      } else if (dispatch.rateLimited) {
        showToast('info', 'A test email was just sent to your address—wait 30 seconds and try again.');
      } else {
        showToast(
          'error',
          dispatch.error || 'Could not send test welcome email right now.'
        );
      }
    } finally {
      setSendingTestEmail(false);
    }
  };

  const handleSendTestflightToSubscriber = async (subscriber: Subscriber) => {
    if (!user || !isAdmin) return;

    const canUseServerSmtp = serverAutoSender.verified;
    const canUseGmailOAuth = Boolean(isAllowedGmailSender && gmailAccessToken);

    if (!canUseServerSmtp && !canUseGmailOAuth) {
      showToast(
        'error',
        serverAutoSender.staticHost
          ? `Deploy the Cloudflare Worker with RESEND_API_KEY configured, or connect ${NEWSLETTER_SENDER_EMAIL} above.`
          : `Connect ${NEWSLETTER_SENDER_EMAIL} first to send the TestFlight welcome email.`
      );
      return;
    }

    setSendingTestflightId(subscriber.id);
    try {
      let delivered = false;
      let errMsg: string | null = null;

      if (canUseServerSmtp) {
        const idToken = await user.getIdToken();
        const dispatch = await dispatchWelcomeEmail({
          email: subscriber.email,
          testflightUrl,
          mode: 'resend',
          idToken,
        });
        delivered = dispatch.sent || dispatch.alreadySent;
        if (!delivered) {
          errMsg = dispatch.rateLimited
            ? 'Welcome email was just sent to this address—wait 30 seconds before resending.'
            : dispatch.error || 'Email worker could not send the email right now.';
        }
      } else if (gmailAccessToken) {
        const result = await sendTestflightWelcomeViaGmail({
          accessToken: gmailAccessToken,
          senderEmail: NEWSLETTER_SENDER_EMAIL,
          recipientEmail: subscriber.email,
          testflightUrl,
        });
        if (result.authExpired) {
          clearGmailToken();
        }
        delivered = result.delivered > 0;
        if (!delivered) {
          errMsg = result.errors[0] || 'Could not send TestFlight email via Gmail.';
        }
      }

      if (delivered) {
        const docPath = `newsletterSubscribers/${subscriber.id}`;
        try {
          await updateDoc(doc(db, 'newsletterSubscribers', subscriber.id), {
            status: subscriber.status,
            testflightSent: true,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, docPath);
        }
        showToast('success', `Sent TestFlight invite email to ${subscriber.email}.`);
      } else {
        showToast('error', errMsg || 'Could not send TestFlight email.');
      }
    } catch (err) {
      showToast(
        'error',
        err instanceof Error ? err.message : 'Could not send TestFlight email.'
      );
    } finally {
      setSendingTestflightId(null);
    }
  };

  const handleToggleSubscriberStatus = async (subscriber: Subscriber) => {
    if (!user || !isAdmin) return;
    const nextStatus = subscriber.status === 'active' ? 'unsubscribed' : 'active';
    const docPath = `newsletterSubscribers/${subscriber.id}`;

    try {
      await updateDoc(doc(db, 'newsletterSubscribers', subscriber.id), {
        status: nextStatus,
        updatedAt: serverTimestamp(),
      });
      showToast(
        'info',
        `${subscriber.email} marked as ${nextStatus === 'active' ? 'Active' : 'Unsubscribed'}.`
      );
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.UPDATE, docPath);
      } catch {
        showToast('error', 'Could not update subscriber status.');
      }
    }
  };

  const handleDeleteSubscriber = async (subscriber: Subscriber) => {
    if (!user || !isAdmin) return;
    const docPath = `newsletterSubscribers/${subscriber.id}`;

    try {
      await deleteDoc(doc(db, 'newsletterSubscribers', subscriber.id));
      setPendingDeleteId(null);
      showToast('info', `Removed ${subscriber.email} from the list.`);
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.DELETE, docPath);
      } catch {
        showToast('error', 'Could not delete subscriber.');
      }
    }
  };

  const handleDeleteCampaign = async (campaign: Campaign) => {
    if (!user || !isAdmin) return;
    const docPath = `newsletterCampaigns/${campaign.id}`;

    try {
      await deleteDoc(doc(db, 'newsletterCampaigns', campaign.id));
      setPendingDeleteCampaignId(null);
      showToast('info', `Deleted campaign "${campaign.subject}".`);
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.DELETE, docPath);
      } catch {
        showToast('error', 'Could not delete campaign.');
      }
    }
  };

  const handleExportCsv = () => {
    const header = ['Email', 'Status', 'Source', 'Subscribed At'].map(escapeCsvCell).join(',');
    const rows = subscribers.map((item) =>
      [item.email, item.status, item.source, item.subscribedAt].map(escapeCsvCell).join(',')
    );
    const csv = [header, ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `musica-subscribers-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
    showToast('success', `Exported ${subscribers.length} subscribers to CSV.`);
  };

  const handleCopyBcc = async (emails: string[]) => {
    if (emails.length === 0) {
      showToast('error', 'There are no active emails to copy.');
      return;
    }
    try {
      await navigator.clipboard.writeText(emails.join(', '));
      setCopiedBcc(true);
      showToast(
        'success',
        `Copied ${emails.length} recipient email${emails.length === 1 ? '' : 's'} for BCC.`
      );
      window.setTimeout(() => setCopiedBcc(false), 2000);
    } catch {
      showToast('error', 'Clipboard access was blocked by the browser.');
    }
  };

  const buildMailtoHref = (emails: string[]): string => {
    const params = new URLSearchParams();
    if (emails.length > 0) params.set('bcc', emails.join(','));
    if (subject.trim()) params.set('subject', subject.trim());
    if (body.trim()) params.set('body', body.trim());
    return `mailto:?${params.toString().replace(/\+/g, '%20')}`;
  };

  const validateComposer = (): {
    trimmedSubject: string;
    trimmedPreview: string;
    trimmedBody: string;
    recipientEmails: string[];
  } | null => {
    setComposerError(null);
    const trimmedSubject = subject.trim().slice(0, BLUEPRINT_MAX_SUBJECT_LEN);
    const trimmedPreview = previewText.trim().slice(0, BLUEPRINT_MAX_PREVIEW_LEN);
    const trimmedBody = body.trim().slice(0, BLUEPRINT_MAX_BODY_LEN);

    if (!trimmedSubject) {
      setComposerError('Enter a subject line first.');
      return null;
    }
    if (!trimmedBody) {
      setComposerError('Write your newsletter message first.');
      return null;
    }
    if (composerRecipients.length === 0) {
      setComposerError(
        targetMode === 'selected'
          ? 'No active subscribers are currently selected.'
          : 'There are no active subscribers to send to yet.'
      );
      return null;
    }

    return {
      trimmedSubject,
      trimmedPreview,
      trimmedBody,
      recipientEmails: composerRecipients.map((item) => item.email),
    };
  };

  const handleSaveDraft = async () => {
    if (!user || !isAdmin || !user.email) return;
    const validated = validateComposer();
    if (!validated) return;

    setSavingCampaign(true);
    const campaignId = generateSafeDocId();
    const docPath = `newsletterCampaigns/${campaignId}`;

    try {
      await setDoc(doc(db, 'newsletterCampaigns', campaignId), {
        subject: validated.trimmedSubject,
        previewText: validated.trimmedPreview,
        body: validated.trimmedBody,
        recipientCount: validated.recipientEmails.length,
        recipients: validated.recipientEmails.slice(0, BLUEPRINT_MAX_RECIPIENTS),
        status: 'saved_draft',
        provider: 'firestore',
        createdByUid: user.uid,
        createdByEmail: user.email,
        sentAt: serverTimestamp(),
      });

      showToast(
        'info',
        `Saved draft for ${validated.recipientEmails.length} recipient${
          validated.recipientEmails.length === 1 ? '' : 's'
        }.`
      );
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.CREATE, docPath);
      } catch {
        setComposerError('Could not save the draft right now.');
      }
    } finally {
      setSavingCampaign(false);
    }
  };

  const handleRequestGmailSend = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!user || !isAdmin) return;
    const validated = validateComposer();
    if (!validated) return;

    if (!isAllowedGmailSender || !gmailAccessToken) {
      setComposerError(
        `Connect ${NEWSLETTER_SENDER_EMAIL} above first so emails send from ${NEWSLETTER_SENDER_EMAIL}.`
      );
      return;
    }

    // Always require explicit user confirmation before sending emails via Gmail API
    setConfirmSendOpen(true);
  };

  const handleConfirmGmailSend = async () => {
    if (!user || !isAdmin || !user.email || !isAllowedGmailSender || !gmailAccessToken) return;
    const validated = validateComposer();
    if (!validated) {
      setConfirmSendOpen(false);
      return;
    }

    setSendingGmail(true);
    try {
      const result = await sendNewsletterViaGmail({
        accessToken: gmailAccessToken,
        senderEmail: NEWSLETTER_SENDER_EMAIL,
        recipients: validated.recipientEmails,
        subject: validated.trimmedSubject,
        previewText: validated.trimmedPreview,
        body: validated.trimmedBody,
        testflightUrl: includeTestflightCta ? testflightUrl : undefined,
      });

      if (result.authExpired) {
        clearGmailToken();
      }

      if (result.delivered === 0 && result.failed > 0) {
        setConfirmSendOpen(false);
        setComposerError(
          result.authExpired
            ? `Your Gmail session expired or lacks send permission. Click "Connect ${NEWSLETTER_SENDER_EMAIL}" and try again.`
            : `Gmail could not send this message: ${result.errors.join('; ')}`
        );
        return;
      }

      const campaignId = generateSafeDocId();
      const docPath = `newsletterCampaigns/${campaignId}`;
      const status = result.failed === 0 ? 'sent' : 'partial_failure';
      const campaignPayload: Record<string, unknown> = {
        subject: validated.trimmedSubject,
        previewText: validated.trimmedPreview,
        body: validated.trimmedBody,
        recipientCount: result.delivered,
        recipients: validated.recipientEmails.slice(0, BLUEPRINT_MAX_RECIPIENTS),
        status,
        provider: 'gmail',
        createdByUid: user.uid,
        createdByEmail: user.email,
        sentAt: serverTimestamp(),
      };
      if (result.errors.length > 0) {
        campaignPayload.errorSummary = result.errors.join('; ').slice(0, 1000);
      }

      try {
        await setDoc(doc(db, 'newsletterCampaigns', campaignId), campaignPayload);
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, docPath);
      }

      setConfirmSendOpen(false);
      if (result.failed === 0) {
        showToast(
          'success',
          `Sent newsletter via Gmail (${user.email}) to ${result.delivered} subscriber${
            result.delivered === 1 ? '' : 's'
          }.`
        );
      } else {
        showToast(
          'error',
          `Sent to ${result.delivered} subscriber${
            result.delivered === 1 ? '' : 's'
          }, but ${result.failed} failed (${result.errors.join('; ')}).`
        );
      }
    } catch (err) {
      setConfirmSendOpen(false);
      setComposerError(
        err instanceof Error ? err.message : 'Unexpected error while sending via Gmail.'
      );
    } finally {
      setSendingGmail(false);
    }
  };

  const handleLoadCampaignIntoComposer = (campaign: Campaign) => {
    setSubject(campaign.subject);
    setPreviewText(campaign.previewText);
    setBody(campaign.body);
    setTargetMode('all-active');
    setComposerError(null);
    setActiveTab('compose');
  };

  const resetRoomPostForm = () => {
    setEditingPostId(null);
    setPostTitle('');
    setPostVersion('v1.0');
    setPostCategory('features');
    setPostSummary('');
    setPostHighlightsText('');
    setPostDestinationId('overview');
    setPostPublished(true);
    setPostError(null);
  };

  const handleEditRoomPost = (post: MusicaRoomPost) => {
    setEditingPostId(post.id);
    setPostTitle(post.title);
    setPostVersion(post.version);
    setPostCategory(post.category);
    setPostSummary(post.summary);
    setPostHighlightsText(post.highlights.join('\n'));
    const matchedDest = ROOM_DESTINATIONS.find(
      (d) => d.targetPath === post.targetPath && d.targetHash === post.targetHash
    );
    setPostDestinationId(matchedDest ? matchedDest.id : 'overview');
    setPostPublished(post.published);
    setPostError(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const parsedHighlights = useMemo(
    () =>
      postHighlightsText
        .split('\n')
        .map((line) => line.trim().slice(0, BLUEPRINT_MAX_POST_HIGHLIGHT_LEN))
        .filter((line) => line.length > 0)
        .slice(0, BLUEPRINT_MAX_POST_HIGHLIGHTS),
    [postHighlightsText]
  );

  const selectedRoomDestination = useMemo(
    () => ROOM_DESTINATIONS.find((d) => d.id === postDestinationId) ?? ROOM_DESTINATIONS[0],
    [postDestinationId]
  );

  const publishedRoomPostsCount = useMemo(
    () => roomPosts.filter((p) => p.published).length,
    [roomPosts]
  );

  const handleSaveRoomPost = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!user || !isAdmin) return;
    setPostError(null);

    const trimmedTitle = postTitle.trim().slice(0, BLUEPRINT_MAX_POST_TITLE_LEN);
    const trimmedVersion = postVersion.trim().slice(0, BLUEPRINT_MAX_POST_VERSION_LEN);
    const trimmedSummary = postSummary.trim().slice(0, BLUEPRINT_MAX_POST_SUMMARY_LEN);

    if (!trimmedTitle) {
      setPostError('Enter a headline for your Musica Room post.');
      return;
    }
    if (!trimmedVersion) {
      setPostError('Enter a version or tag (for example, v1.2 or Update).');
      return;
    }
    if (!trimmedSummary) {
      setPostError('Write a summary or announcement body for this post.');
      return;
    }

    setSavingPost(true);
    const dest = selectedRoomDestination;
    const baseFields = {
      title: trimmedTitle,
      version: trimmedVersion,
      category: postCategory,
      summary: trimmedSummary,
      highlights: parsedHighlights,
      targetPath: dest.targetPath,
      targetHash: dest.targetHash.slice(0, BLUEPRINT_MAX_POST_HASH_LEN),
      targetLabel: dest.targetLabel.slice(0, BLUEPRINT_MAX_POST_LABEL_LEN),
      published: postPublished,
      updatedAt: serverTimestamp(),
    };

    try {
      if (editingPostId) {
        const docPath = `musicaRoomPosts/${editingPostId}`;
        try {
          await updateDoc(doc(db, 'musicaRoomPosts', editingPostId), baseFields);
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, docPath);
        }
        showToast(
          'success',
          postPublished
            ? `Updated and published "${trimmedTitle}" to Musica Room.`
            : `Updated draft "${trimmedTitle}".`
        );
      } else {
        const postId = generateSafeDocId();
        const docPath = `musicaRoomPosts/${postId}`;
        try {
          await setDoc(doc(db, 'musicaRoomPosts', postId), {
            ...baseFields,
            createdByUid: user.uid,
            createdAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, docPath);
        }
        showToast(
          'success',
          postPublished
            ? `Published "${trimmedTitle}" to Musica Room.`
            : `Saved "${trimmedTitle}" as a draft.`
        );
      }
      resetRoomPostForm();
    } catch {
      setPostError('Could not save this Musica Room post right now. Please try again.');
    } finally {
      setSavingPost(false);
    }
  };

  const handleToggleRoomPostPublished = async (post: MusicaRoomPost) => {
    if (!user || !isAdmin) return;
    const nextPublished = !post.published;
    const docPath = `musicaRoomPosts/${post.id}`;

    try {
      await updateDoc(doc(db, 'musicaRoomPosts', post.id), {
        published: nextPublished,
        updatedAt: serverTimestamp(),
      });
      showToast(
        'info',
        nextPublished
          ? `"${post.title}" is now live in Musica Room.`
          : `"${post.title}" moved back to drafts.`
      );
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.UPDATE, docPath);
      } catch {
        showToast('error', 'Could not update post visibility.');
      }
    }
  };

  const handleDeleteRoomPost = async (post: MusicaRoomPost) => {
    if (!user || !isAdmin) return;
    const docPath = `musicaRoomPosts/${post.id}`;

    try {
      await deleteDoc(doc(db, 'musicaRoomPosts', post.id));
      if (editingPostId === post.id) {
        resetRoomPostForm();
      }
      setPendingDeletePostId(null);
      showToast('info', `Deleted "${post.title}" from Musica Room.`);
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.DELETE, docPath);
      } catch {
        showToast('error', 'Could not delete post.');
      }
    }
  };

  // ---------------------------------------------------------------------------
  // Unauthenticated / Loading / Unauthorized View
  // ---------------------------------------------------------------------------
  if (!authReady || adminCheckLoading || !user || !isAdmin) {
    return (
      <main className="py-20 sm:py-28 px-6 lg:px-8">
        <div className="max-w-md mx-auto">
          <div className="mb-8 space-y-2">
            <p className="text-xs font-medium text-white/50">
              <button
                type="button"
                onClick={() => onNavigate('/')}
                className="hover:text-white transition-colors cursor-pointer"
              >
                Musica
              </button>
              <span className="mx-2 text-white/30">/</span>
              <span className="text-[#ffafd6]">Sign in</span>
            </p>
            <h1 className="text-3xl font-extrabold tracking-tight text-white [text-wrap:balance]">
              {user && !isAdmin ? 'Access restricted' : 'Sign in to Musica'}
            </h1>
            <p className="text-sm text-white/65 leading-relaxed">
              {user && !isAdmin
                ? 'This Google account does not have access to Musica.'
                : 'Sign in with your Musica Google account to manage subscribers, post to Musica Room, and send newsletters via Gmail.'}
            </p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-white/[0.025] p-6 sm:p-8">
            {!authReady || adminCheckLoading ? (
              <div className="space-y-4 animate-pulse" aria-busy="true">
                <div className="h-4 w-36 rounded bg-white/10" />
                <div className="h-12 w-full rounded-full bg-white/10" />
              </div>
            ) : user && !isAdmin ? (
              <div className="space-y-5">
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-xl border border-amber-400/30 bg-amber-500/10 p-4 text-sm text-amber-100"
                >
                  <ShieldAlert
                    className="w-4 h-4 text-amber-300 shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <div className="space-y-1">
                    <p className="font-medium text-white">Signed in as {user.email}</p>
                    <p className="text-xs text-amber-100/80 leading-relaxed">
                      Switch to an authorized Musica Google account to continue.
                    </p>
                  </div>
                </div>

                <div className="space-y-2.5">
                  <button
                    type="button"
                    disabled={authSubmitting}
                    onClick={() => void handleGoogleSignIn()}
                    className="min-h-[48px] w-full inline-flex items-center justify-center gap-3 rounded-full bg-white text-[#1f1f1f] font-medium px-6 py-3 hover:bg-white/95 shadow-lg shadow-black/25 transition text-sm whitespace-nowrap cursor-pointer disabled:opacity-60"
                  >
                    <GoogleMark />
                    {authSubmitting ? 'Opening Google…' : 'Sign in with Google'}
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleSignOut()}
                    className="min-h-[44px] w-full inline-flex items-center justify-center gap-2 rounded-full border border-white/15 bg-white/[0.04] px-5 py-2.5 text-xs font-medium text-white/80 hover:text-white hover:bg-white/10 transition cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" aria-hidden="true" />
                    Sign out
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {authError && (
                  <div
                    role="alert"
                    className="flex items-start gap-2.5 rounded-xl border border-rose-400/30 bg-rose-500/10 p-3.5 text-xs text-rose-200 leading-relaxed"
                  >
                    <AlertCircle
                      className="w-4 h-4 text-rose-300 shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <span>{authError}</span>
                  </div>
                )}

                <button
                  type="button"
                  disabled={authSubmitting}
                  onClick={() => void handleGoogleSignIn()}
                  className="min-h-[48px] w-full inline-flex items-center justify-center gap-3 rounded-full bg-white text-[#1f1f1f] font-medium px-6 py-3 hover:bg-white/95 shadow-lg shadow-black/25 transition active:scale-[0.99] text-sm whitespace-nowrap cursor-pointer disabled:opacity-60"
                >
                  <GoogleMark />
                  {authSubmitting ? 'Signing in with Google…' : 'Sign in with Google'}
                </button>

                <p className="text-xs text-white/50 text-center leading-relaxed">
                  Pick your signed-in Musica Google account from the Google account chooser.
                </p>
              </div>
            )}
          </div>
        </div>
      </main>
    );
  }

  // ---------------------------------------------------------------------------
  // Authenticated Admin Console
  // ---------------------------------------------------------------------------
  return (
    <main className="py-12 sm:py-16 px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Top Workspace Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-6 border-b border-white/10">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2 text-xs text-white/55">
              <button
                type="button"
                onClick={() => onNavigate('/')}
                className="hover:text-white transition-colors cursor-pointer"
              >
                Musica
              </button>
              <span aria-hidden="true">/</span>
              <span className="text-[#ffafd6]">Musica Admin</span>
              <span aria-hidden="true">·</span>
              <span className="text-white/75">{user.email}</span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
              Musica Admin
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={handleExportCsv}
              disabled={subscribers.length === 0}
              className="min-h-[42px] inline-flex items-center gap-2 rounded-lg border border-white/15 bg-white/[0.04] px-4 py-2 text-xs font-medium text-white hover:bg-white/10 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              Export CSV
            </button>
            <button
              type="button"
              onClick={() => void handleSignOut()}
              className="min-h-[42px] inline-flex items-center gap-2 rounded-lg border border-white/15 bg-white/[0.04] px-4 py-2 text-xs font-medium text-white/80 hover:text-white hover:bg-white/10 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LogOut className="w-4 h-4" aria-hidden="true" />
              Sign out
            </button>
          </div>
        </div>

        {/* Toast feedback banner */}
        {toast && (
          <div
            role="status"
            className={`flex items-center justify-between gap-4 rounded-xl border px-4 py-3 text-sm ${
              toast.kind === 'error'
                ? 'border-rose-400/35 bg-rose-500/10 text-rose-100'
                : toast.kind === 'success'
                ? 'border-emerald-400/35 bg-emerald-500/10 text-emerald-100'
                : 'border-white/15 bg-white/[0.05] text-white/90'
            }`}
          >
            <div className="flex items-center gap-2.5">
              {toast.kind === 'error' ? (
                <AlertCircle className="w-4 h-4 text-rose-300 shrink-0" aria-hidden="true" />
              ) : (
                <CheckCircle2
                  className={`w-4 h-4 shrink-0 ${
                    toast.kind === 'success' ? 'text-emerald-300' : 'text-[#ffafd6]'
                  }`}
                  aria-hidden="true"
                />
              )}
              <span>{toast.text}</span>
            </div>
            <button
              type="button"
              onClick={() => setToast(null)}
              className="text-xs text-white/60 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Metric Strip — single-elevation hairline grid */}
        <section
          aria-label="Musica admin summary"
          className="grid grid-cols-2 lg:grid-cols-4 border border-white/10 rounded-2xl bg-white/[0.02] divide-y lg:divide-y-0 lg:divide-x divide-white/10 overflow-hidden"
        >
          <div className="p-5 sm:p-6 space-y-1">
            <p className="text-xs text-white/55">Total Subscribers</p>
            <p className="text-2xl sm:text-3xl font-bold text-white tabular-nums">
              {subscribers.length}
            </p>
          </div>
          <div className="p-5 sm:p-6 space-y-1">
            <p className="text-xs text-white/55">Active Recipients</p>
            <p className="text-2xl sm:text-3xl font-bold text-white tabular-nums">
              {activeSubscribers.length}
            </p>
          </div>
          <div className="p-5 sm:p-6 space-y-1">
            <p className="text-xs text-white/55">Campaigns Logged</p>
            <p className="text-2xl sm:text-3xl font-bold text-white tabular-nums">
              {campaigns.length}
            </p>
          </div>
          <div className="p-5 sm:p-6 space-y-1">
            <p className="text-xs text-white/55">Musica Room Live</p>
            <p className="text-2xl sm:text-3xl font-bold text-white tabular-nums">
              {publishedRoomPostsCount}
              <span className="text-sm font-medium text-white/45 ml-1.5">
                / {roomPosts.length}
              </span>
            </p>
          </div>
        </section>

        {/* Primary Workspace Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div
            role="tablist"
            aria-label="Admin sections"
            className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl border border-white/10 bg-white/[0.03]"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'subscribers'}
              onClick={() => setActiveTab('subscribers')}
              className={`min-h-[40px] inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'subscribers'
                  ? 'bg-[#d2459a] text-white'
                  : 'text-white/70 hover:text-white'
              }`}
            >
              <Users className="w-4 h-4" aria-hidden="true" />
              Subscribers ({subscribers.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'compose'}
              onClick={() => setActiveTab('compose')}
              className={`min-h-[40px] inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'compose'
                  ? 'bg-[#d2459a] text-white'
                  : 'text-white/70 hover:text-white'
              }`}
            >
              <Send className="w-4 h-4" aria-hidden="true" />
              Compose &amp; Send
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'history'}
              onClick={() => setActiveTab('history')}
              className={`min-h-[40px] inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'history'
                  ? 'bg-[#d2459a] text-white'
                  : 'text-white/70 hover:text-white'
              }`}
            >
              <History className="w-4 h-4" aria-hidden="true" />
              History ({campaigns.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'musica-room'}
              onClick={() => setActiveTab('musica-room')}
              className={`min-h-[40px] inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'musica-room'
                  ? 'bg-[#d2459a] text-white'
                  : 'text-white/70 hover:text-white'
              }`}
            >
              <Newspaper className="w-4 h-4" aria-hidden="true" />
              Musica Room ({roomPosts.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'ads'}
              onClick={() => setActiveTab('ads')}
              className={`min-h-[40px] inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'ads'
                  ? 'bg-[#d2459a] text-white'
                  : 'text-white/70 hover:text-white'
              }`}
            >
              <Coins className="w-4 h-4" aria-hidden="true" />
              Ads &amp; Revenue
            </button>
          </div>
          {unsubscribedCount > 0 && activeTab === 'subscribers' && (
            <span className="text-xs text-white/45 tabular-nums">
              {unsubscribedCount} unsubscribed
            </span>
          )}
        </div>

        {/* =====================================================================
            TAB 1: SUBSCRIBERS
           ===================================================================== */}
        {activeTab === 'subscribers' && (
          <section className="space-y-5">
            {/* TestFlight Beta Link & Auto-Send Configuration Bar */}
            <div className="rounded-2xl border border-[#d2459a]/30 bg-gradient-to-br from-[#23061a]/90 via-[#150410]/90 to-[#0d020a]/95 p-5 sm:p-6 space-y-4">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#ffafd6]">
                    <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                    TestFlight Link &amp; Instant Signup Auto-Send
                  </div>
                  <p className="text-xs text-white/65 leading-relaxed max-w-2xl">
                    New subscribers immediately unlock this TestFlight link on signup.{' '}
                    {serverAutoSender.checked && serverAutoSender.verified ? (
                      <>
                        24/7 automatic welcome emails are{' '}
                        <span className="text-emerald-300 font-semibold">verified &amp; active</span>{' '}
                        {serverAutoSender.runtime === 'cloudflare-worker' ? 'on Cloudflare ' : ''}
                        from{' '}
                        <span className="text-emerald-300 font-medium">
                          {serverAutoSender.senderEmail}
                        </span>
                        .
                      </>
                    ) : serverAutoSender.checked && serverAutoSender.configured ? (
                      <span className="text-amber-300">
                        Email credentials are set for {serverAutoSender.senderEmail}, but
                        verification failed:{' '}
                        {serverAutoSender.hint || 'Check RESEND_API_KEY in Cloudflare Workers Secrets.'}
                      </span>
                    ) : serverAutoSender.checked && serverAutoSender.staticHost ? (
                      <span className="text-amber-200/90">
                        Cloudflare Worker email route is not deployed yet on this host. Deploy with{' '}
                        <span className="font-mono text-white">npm run deploy:cf</span> after
                        setting <span className="font-mono text-white">RESEND_API_KEY</span>, or
                        connect{' '}
                        <span className="text-white font-medium">{NEWSLETTER_SENDER_EMAIL}</span>{' '}
                        to auto-send pending signups.
                      </span>
                    ) : serverAutoSender.checked && !serverAutoSender.configured ? (
                      <span className="text-amber-200/90">
                        {serverAutoSender.hint ||
                          'Add RESEND_API_KEY via `npx wrangler secret put RESEND_API_KEY` to activate 24/7 automatic welcome emails on Cloudflare.'}
                      </span>
                    ) : (
                      <>
                        Checking automatic email status for{' '}
                        <span className="text-white/90 font-medium">
                          {NEWSLETTER_SENDER_EMAIL}
                        </span>
                        …
                      </>
                    )}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  <button
                    type="button"
                    disabled={savingSettings}
                    onClick={() =>
                      void handleSaveTestflightSettings(testflightUrlDraft, !autoSendTestflight)
                    }
                    className={`min-h-[38px] inline-flex items-center gap-2 rounded-xl border px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                      autoSendTestflight
                        ? 'border-emerald-400/35 bg-emerald-500/15 text-emerald-200'
                        : 'border-white/15 bg-white/[0.04] text-white/70 hover:text-white'
                    }`}
                  >
                    <span
                      className={`w-2 h-2 rounded-full ${
                        autoSendTestflight ? 'bg-emerald-400' : 'bg-white/35'
                      }`}
                      aria-hidden="true"
                    />
                    {autoSendTestflight ? 'Auto-Send TestFlight: ON' : 'Auto-Send TestFlight: OFF'}
                  </button>

                  {serverAutoSender.verified && user?.email && (
                    <button
                      type="button"
                      disabled={sendingTestEmail}
                      onClick={() => void handleSendTestWelcomeToSelf()}
                      className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.06] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-white/12 transition cursor-pointer disabled:opacity-60"
                    >
                      <Mail className="w-3.5 h-3.5" aria-hidden="true" />
                      {sendingTestEmail ? 'Sending Test…' : 'Send Test Email'}
                    </button>
                  )}

                  {(!isAllowedGmailSender || !gmailAccessToken) && (
                    <button
                      type="button"
                      disabled={connectingGmail}
                      onClick={() => void handleConnectGmail()}
                      className="min-h-[38px] inline-flex items-center gap-2 rounded-xl bg-white text-[#1f1f1f] px-3.5 py-1.5 text-xs font-semibold hover:bg-white/95 transition cursor-pointer disabled:opacity-60"
                    >
                      <GoogleMark />
                      {connectingGmail ? 'Connecting…' : `Connect ${NEWSLETTER_SENDER_EMAIL}`}
                    </button>
                  )}
                </div>
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                <label htmlFor="admin-testflight-url" className="sr-only">
                  Apple TestFlight Public Invite URL
                </label>
                <input
                  id="admin-testflight-url"
                  type="url"
                  maxLength={BLUEPRINT_MAX_TESTFLIGHT_URL_LEN}
                  value={testflightUrlDraft}
                  onChange={(e) => {
                    setTestflightUrlDraft(e.target.value);
                    if (settingsError) setSettingsError(null);
                  }}
                  placeholder="https://testflight.apple.com/join/..."
                  className="min-h-[42px] flex-1 rounded-xl bg-black/35 border border-white/15 px-3.5 py-2 text-xs sm:text-sm font-mono text-white placeholder:text-white/35 focus:outline-none focus:border-[#d2459a] focus:ring-2 focus:ring-[#d2459a]/25"
                />
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={savingSettings}
                    onClick={() =>
                      void handleSaveTestflightSettings(testflightUrlDraft, autoSendTestflight)
                    }
                    className="min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#d2459a] to-[#ff2d7a] px-4 py-2 text-xs font-semibold text-white hover:opacity-95 transition cursor-pointer disabled:opacity-50"
                  >
                    <Save className="w-3.5 h-3.5" aria-hidden="true" />
                    {savingSettings ? 'Saving…' : 'Save TestFlight Link'}
                  </button>
                  <a
                    href={testflightUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.04] px-3.5 py-2 text-xs font-medium text-white/80 hover:text-white hover:bg-white/10 transition"
                  >
                    Test Link
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                </div>
              </div>

              {settingsError && (
                <p role="alert" className="text-xs text-rose-300 flex items-center gap-1.5">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{settingsError}</span>
                </p>
              )}
            </div>

            {/* Toolbar: Search, Filter, Add Subscriber */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
              <div className="lg:col-span-7 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                <div className="relative flex-1">
                  <Search
                    className="w-4 h-4 text-white/40 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Filter by email address…"
                    aria-label="Filter subscribers by email address"
                    className="min-h-[44px] w-full rounded-xl bg-white/[0.04] border border-white/12 pl-10 pr-4 py-2.5 text-sm text-white placeholder:text-white/40 focus:outline-none focus:border-[#d2459a] focus:ring-2 focus:ring-[#d2459a]/25 transition-colors"
                  />
                </div>

                <div className="inline-flex items-center gap-1 p-1 rounded-xl border border-white/10 bg-white/[0.03] shrink-0">
                  {(['all', 'active', 'unsubscribed'] as const).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setStatusFilter(mode)}
                      className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        statusFilter === mode
                          ? 'bg-white/15 text-white'
                          : 'text-white/60 hover:text-white'
                      }`}
                    >
                      {mode === 'all' ? 'All' : mode === 'active' ? 'Active' : 'Unsubscribed'}
                    </button>
                  ))}
                </div>
              </div>

              {/* Manual Add Subscriber */}
              <form
                onSubmit={handleAddSubscriber}
                noValidate
                className="lg:col-span-5 space-y-2"
              >
                <div className="flex items-center gap-2">
                  <label htmlFor="admin-add-email" className="sr-only">
                    Add subscriber email
                  </label>
                  <input
                    id="admin-add-email"
                    type="email"
                    maxLength={BLUEPRINT_MAX_EMAIL_LEN}
                    value={newEmail}
                    onChange={(e) => {
                      setNewEmail(e.target.value);
                      if (newEmailError) setNewEmailError(null);
                    }}
                    placeholder="Add email manually…"
                    className={`min-h-[44px] flex-1 rounded-xl bg-white/[0.04] border px-3.5 py-2.5 text-sm text-white placeholder:text-white/40 focus:outline-none focus:ring-2 transition-colors ${
                      newEmailError
                        ? 'border-rose-400/80 focus:border-rose-400 focus:ring-rose-400/30'
                        : 'border-white/12 focus:border-[#d2459a] focus:ring-[#d2459a]/25'
                    }`}
                  />
                  <button
                    type="submit"
                    disabled={addingEmail}
                    className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 px-4 py-2.5 text-xs font-semibold text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
                  >
                    <Plus className="w-4 h-4" aria-hidden="true" />
                    Add
                  </button>
                </div>
                {newEmailError && (
                  <p role="alert" className="text-xs text-rose-300 flex items-center gap-1.5">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>{newEmailError}</span>
                  </p>
                )}
              </form>
            </div>

            {/* Bulk Action Bar */}
            {subscribers.length > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-3 py-2 text-xs text-white/65">
                <span className="tabular-nums">
                  {selectedIds.length > 0
                    ? `${selectedIds.length} selected (${selectedActiveSubscribers.length} active)`
                    : `Showing ${filteredSubscribers.length} of ${subscribers.length} subscribers`}
                </span>
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() =>
                      void handleCopyBcc(
                        selectedActiveSubscribers.length > 0
                          ? selectedActiveSubscribers.map((s) => s.email)
                          : activeSubscribers.map((s) => s.email)
                      )
                    }
                    className="min-h-[36px] inline-flex items-center gap-1.5 rounded-lg border border-white/12 bg-white/[0.03] px-3 py-1.5 text-xs font-medium text-white/80 hover:text-white hover:bg-white/[0.07] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {copiedBcc ? (
                      <Check className="w-3.5 h-3.5 text-emerald-300" aria-hidden="true" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                    {selectedActiveSubscribers.length > 0
                      ? `Copy ${selectedActiveSubscribers.length} selected BCC`
                      : `Copy all active BCC (${activeSubscribers.length})`}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      if (selectedActiveSubscribers.length > 0) {
                        setTargetMode('selected');
                      } else {
                        setTargetMode('all-active');
                      }
                      setActiveTab('compose');
                    }}
                    className="min-h-[36px] inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-[#d2459a] to-[#ff2d7a] px-3.5 py-1.5 text-xs font-semibold text-white hover:opacity-95 transition whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" aria-hidden="true" />
                    {selectedActiveSubscribers.length > 0
                      ? `Email ${selectedActiveSubscribers.length} selected`
                      : 'Compose newsletter'}
                  </button>
                </div>
              </div>
            )}

            {/* Subscribers Data Grid */}
            <div className="rounded-2xl border border-white/10 bg-white/[0.02] overflow-hidden">
              {dataLoading && subscribers.length === 0 ? (
                <div className="p-6 space-y-3 animate-pulse">
                  <div className="h-10 rounded-lg bg-white/5" />
                  <div className="h-10 rounded-lg bg-white/5" />
                  <div className="h-10 rounded-lg bg-white/5" />
                </div>
              ) : filteredSubscribers.length === 0 ? (
                <div className="py-16 px-6 text-center space-y-3">
                  <Mail className="w-8 h-8 text-white/30 mx-auto" aria-hidden="true" />
                  <p className="text-base font-semibold text-white">
                    {subscribers.length === 0
                      ? 'No newsletter subscribers yet'
                      : 'No subscribers match your filter'}
                  </p>
                  <p className="text-sm text-white/55 max-w-md mx-auto">
                    {subscribers.length === 0
                      ? 'Emails submitted through the download modal or newsletter form appear here in real time, or you can add one above.'
                      : 'Try clearing your search query or switching the status filter.'}
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-white/10 text-xs font-medium text-white/50">
                        <th className="py-3 pl-5 pr-2 w-10">
                          <input
                            type="checkbox"
                            checked={allFilteredSelected}
                            onChange={toggleSelectAllFiltered}
                            aria-label="Select all visible subscribers"
                            className="h-4 w-4 rounded border-white/30 bg-white/[0.04] accent-[#d2459a] [color-scheme:dark] cursor-pointer"
                          />
                        </th>
                        <th className="py-3 px-4">Email</th>
                        <th className="py-3 px-4">Status</th>
                        <th className="py-3 px-4">TestFlight</th>
                        <th className="py-3 px-4">Source</th>
                        <th className="py-3 px-4">Subscribed</th>
                        <th className="py-3 pl-4 pr-5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.07] text-sm">
                      {filteredSubscribers.map((item) => {
                        const isSelected = selectedIds.includes(item.id);
                        const isPendingDelete = pendingDeleteId === item.id;
                        const isSendingTf = sendingTestflightId === item.id;
                        return (
                          <tr
                            key={item.id}
                            className={`transition-colors ${
                              isSelected ? 'bg-[#d2459a]/[0.08]' : 'hover:bg-white/[0.025]'
                            }`}
                          >
                            <td className="py-3 pl-5 pr-2">
                              <input
                                type="checkbox"
                                checked={isSelected}
                                onChange={() => toggleSelectOne(item.id)}
                                aria-label={`Select ${item.email}`}
                                className="h-4 w-4 rounded border-white/30 bg-white/[0.04] accent-[#d2459a] [color-scheme:dark] cursor-pointer"
                              />
                            </td>
                            <td className="py-3 px-4 font-medium text-white break-all">
                              {item.email}
                            </td>
                            <td className="py-3 px-4 whitespace-nowrap">
                              <span
                                className={`inline-flex items-center gap-1.5 text-xs font-medium ${
                                  item.status === 'active'
                                    ? 'text-emerald-300'
                                    : 'text-white/45'
                                }`}
                              >
                                {item.status === 'active' ? (
                                  <UserCheck className="w-3.5 h-3.5" aria-hidden="true" />
                                ) : (
                                  <UserMinus className="w-3.5 h-3.5" aria-hidden="true" />
                                )}
                                {item.status === 'active' ? 'Active' : 'Unsubscribed'}
                              </span>
                            </td>
                            <td className="py-3 px-4 whitespace-nowrap text-xs">
                              {item.testflightSent ? (
                                <span className="inline-flex items-center gap-1.5 text-[#ffafd6] font-medium">
                                  <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                                  Invite sent
                                </span>
                              ) : (
                                <span className="text-white/45">Unlocked on web</span>
                              )}
                            </td>
                            <td className="py-3 px-4 text-xs text-white/55 whitespace-nowrap">
                              {item.source === 'newsletter-form' ? 'Signup form' : 'Added manually'}
                            </td>
                            <td className="py-3 px-4 text-xs text-white/60 tabular-nums whitespace-nowrap">
                              {formatDateTime(item.subscribedAt)}
                            </td>
                            <td className="py-3 pl-4 pr-5 text-right whitespace-nowrap">
                              <div className="inline-flex items-center justify-end gap-2">
                                {item.status === 'active' && (
                                  <button
                                    type="button"
                                    disabled={isSendingTf}
                                    onClick={() => void handleSendTestflightToSubscriber(item)}
                                    className="px-2.5 py-1.5 rounded-lg text-xs font-medium text-[#ffafd6] hover:text-white hover:bg-[#d2459a]/25 transition-colors cursor-pointer disabled:opacity-50"
                                  >
                                    {isSendingTf
                                      ? 'Sending…'
                                      : item.testflightSent
                                      ? 'Resend TestFlight'
                                      : 'Send TestFlight'}
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => void handleToggleSubscriberStatus(item)}
                                  className="px-2.5 py-1.5 rounded-lg text-xs font-medium text-white/70 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                                >
                                  {item.status === 'active' ? 'Unsubscribe' : 'Reactivate'}
                                </button>
                                {isPendingDelete ? (
                                  <div className="inline-flex items-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => void handleDeleteSubscriber(item)}
                                      className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-rose-500/20 text-rose-200 hover:bg-rose-500/30 transition-colors cursor-pointer"
                                    >
                                      Confirm
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setPendingDeleteId(null)}
                                      className="px-2 py-1.5 rounded-lg text-xs text-white/60 hover:text-white cursor-pointer"
                                    >
                                      Cancel
                                    </button>
                                  </div>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => setPendingDeleteId(item.id)}
                                    aria-label={`Remove ${item.email}`}
                                    className="p-1.5 rounded-lg text-white/45 hover:text-rose-300 hover:bg-rose-500/10 transition-colors cursor-pointer"
                                  >
                                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </section>
        )}

        {/* =====================================================================
            TAB 2: COMPOSE & SEND (GMAIL DIRECT DELIVERY)
           ===================================================================== */}
        {activeTab === 'compose' && (
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <form
              onSubmit={handleRequestGmailSend}
              noValidate
              className="lg:col-span-7 rounded-2xl border border-white/10 bg-white/[0.02] p-6 sm:p-8 space-y-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-white/10">
                <div>
                  <h2 className="text-lg font-bold text-white">Compose Newsletter</h2>
                  <p className="text-xs text-white/55 mt-0.5">
                    {isAllowedGmailSender && gmailAccessToken ? (
                      <>
                        Ready to send via Gmail as{' '}
                        <span className="text-emerald-300 font-medium">
                          Musica &lt;{NEWSLETTER_SENDER_EMAIL}&gt;
                        </span>
                      </>
                    ) : (
                      <>
                        Emails send exclusively from{' '}
                        <span className="text-white/85 font-medium">{NEWSLETTER_SENDER_EMAIL}</span>
                      </>
                    )}
                  </p>
                </div>

                {/* Audience Target Segmented Control */}
                <div className="inline-flex items-center gap-1 p-1 rounded-xl border border-white/10 bg-white/[0.03]">
                  <button
                    type="button"
                    onClick={() => setTargetMode('all-active')}
                    className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      targetMode === 'all-active'
                        ? 'bg-white/15 text-white'
                        : 'text-white/60 hover:text-white'
                    }`}
                  >
                    All active ({activeSubscribers.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setTargetMode('selected')}
                    disabled={selectedActiveSubscribers.length === 0}
                    className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                      targetMode === 'selected'
                        ? 'bg-white/15 text-white'
                        : 'text-white/60 hover:text-white'
                    }`}
                  >
                    Selected ({selectedActiveSubscribers.length})
                  </button>
                </div>
              </div>

              {/* Gmail Sender Connection Banner — support.musica@gmail.com only */}
              {(!isAllowedGmailSender || !gmailAccessToken) && (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-white/12 bg-white/[0.03] px-4 py-3">
                  <div className="space-y-0.5 text-xs">
                    <p className="font-medium text-white">
                      Connect {NEWSLETTER_SENDER_EMAIL} to send emails
                    </p>
                    <p className="text-white/55">
                      Gmail requires signing into{' '}
                      <span className="text-white/80">{NEWSLETTER_SENDER_EMAIL}</span> so recipients
                      see it as the sender. Your personal email is never used.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={connectingGmail}
                    onClick={() => void handleConnectGmail()}
                    className="min-h-[38px] inline-flex items-center justify-center gap-2 rounded-full bg-white text-[#1f1f1f] px-4 py-1.5 text-xs font-semibold hover:bg-white/95 transition whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
                  >
                    <GoogleMark />
                    {connectingGmail ? 'Connecting…' : `Connect ${NEWSLETTER_SENDER_EMAIL}`}
                  </button>
                </div>
              )}

              <div className="space-y-2">
                <label
                  htmlFor="campaign-subject"
                  className="block text-xs font-medium text-white/80"
                >
                  Subject line
                </label>
                <input
                  id="campaign-subject"
                  type="text"
                  maxLength={BLUEPRINT_MAX_SUBJECT_LEN}
                  value={subject}
                  onChange={(e) => {
                    setSubject(e.target.value);
                    if (composerError) setComposerError(null);
                  }}
                  placeholder="Sound Map 2.0 is live on Musica"
                  className="min-h-[46px] w-full rounded-xl bg-white/[0.04] border border-white/15 px-4 py-2.5 text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-[#d2459a] focus:ring-2 focus:ring-[#d2459a]/25 transition-colors"
                />
              </div>

              <div className="space-y-2">
                <label
                  htmlFor="campaign-preview"
                  className="block text-xs font-medium text-white/80"
                >
                  Preview text <span className="text-white/40 font-normal">(optional)</span>
                </label>
                <input
                  id="campaign-preview"
                  type="text"
                  maxLength={BLUEPRINT_MAX_PREVIEW_LEN}
                  value={previewText}
                  onChange={(e) => setPreviewText(e.target.value)}
                  placeholder="A quick summary shown in inbox previews…"
                  className="min-h-[46px] w-full rounded-xl bg-white/[0.04] border border-white/15 px-4 py-2.5 text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-[#d2459a] focus:ring-2 focus:ring-[#d2459a]/25 transition-colors"
                />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="campaign-body"
                    className="block text-xs font-medium text-white/80"
                  >
                    Message
                  </label>
                  <span className="text-xs text-white/45 tabular-nums">
                    {body.length.toLocaleString()} / {BLUEPRINT_MAX_BODY_LEN.toLocaleString()}
                  </span>
                </div>
                <textarea
                  id="campaign-body"
                  rows={9}
                  maxLength={BLUEPRINT_MAX_BODY_LEN}
                  value={body}
                  onChange={(e) => {
                    setBody(e.target.value);
                    if (composerError) setComposerError(null);
                  }}
                  placeholder={
                    'Hey everyone,\n\nWe just shipped a fresh update to Musica with new Live Atmosphere moods and faster Friends activity.\n\nOpen the app to try it out and let us know what you think.'
                  }
                  className="w-full rounded-xl bg-white/[0.04] border border-white/15 px-4 py-3 text-sm text-white placeholder:text-white/35 leading-relaxed focus:outline-none focus:border-[#d2459a] focus:ring-2 focus:ring-[#d2459a]/25 transition-colors resize-y"
                />
              </div>

              {/* Include TestFlight Download CTA Toggle */}
              <label className="flex items-start gap-3 rounded-xl border border-white/12 bg-white/[0.03] p-3.5 cursor-pointer hover:bg-white/[0.05] transition-colors">
                <input
                  type="checkbox"
                  checked={includeTestflightCta}
                  onChange={(e) => setIncludeTestflightCta(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-white/30 bg-white/[0.04] accent-[#d2459a] [color-scheme:dark] cursor-pointer"
                />
                <div className="space-y-0.5 text-xs">
                  <span className="font-semibold text-white block">
                    Include Apple TestFlight beta invite button in email
                  </span>
                  <span className="text-white/55 block break-all">
                    Embeds a highlighted “Open in Apple TestFlight” callout card linking to{' '}
                    <span className="font-mono text-[#ffafd6]">{testflightUrl}</span>
                  </span>
                </div>
              </label>

              {composerError && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-xl border border-rose-400/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200"
                >
                  <AlertCircle className="w-4 h-4 text-rose-300 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{composerError}</span>
                </div>
              )}

              <div className="pt-2 flex flex-wrap items-center gap-3">
                <button
                  type="submit"
                  disabled={sendingGmail || composerRecipients.length === 0}
                  className="min-h-[46px] inline-flex items-center justify-center gap-2 bg-gradient-to-r from-[#d2459a] to-[#ff2d7a] text-white font-semibold px-6 py-2.5 rounded-full hover:opacity-95 shadow-lg shadow-[#d2459a]/25 transition active:scale-[0.99] text-sm whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Send className="w-4 h-4" aria-hidden="true" />
                  {sendingGmail
                    ? 'Sending…'
                    : `Send via Gmail (${composerRecipients.length})`}
                </button>

                <button
                  type="button"
                  disabled={savingCampaign || composerRecipients.length === 0}
                  onClick={() => void handleSaveDraft()}
                  className="min-h-[46px] inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.04] px-5 py-2.5 text-xs font-medium text-white hover:bg-white/10 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
                >
                  <Save className="w-4 h-4" aria-hidden="true" />
                  {savingCampaign ? 'Saving…' : 'Save Draft'}
                </button>

                {composerRecipients.length > 0 && (
                  <>
                    <a
                      href={buildMailtoHref(composerRecipients.map((s) => s.email))}
                      className="min-h-[46px] inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.04] px-5 py-2.5 text-xs font-medium text-white/80 hover:text-white hover:bg-white/10 transition-colors whitespace-nowrap shrink-0"
                    >
                      <Mail className="w-4 h-4" aria-hidden="true" />
                      Mail App
                    </a>
                    <button
                      type="button"
                      onClick={() =>
                        void handleCopyBcc(composerRecipients.map((s) => s.email))
                      }
                      className="min-h-[46px] inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.04] px-5 py-2.5 text-xs font-medium text-white/80 hover:text-white hover:bg-white/10 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Copy className="w-4 h-4" aria-hidden="true" />
                      Copy BCC
                    </button>
                  </>
                )}
              </div>
            </form>

            {/* Live Branded Email Preview */}
            <aside className="lg:col-span-5 rounded-2xl border border-white/10 bg-[#14050e] overflow-hidden">
              <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between text-xs text-white/55">
                <span>Live HTML Email Preview</span>
                <span className="tabular-nums">
                  {composerRecipients.length} recipient{composerRecipients.length === 1 ? '' : 's'}
                </span>
              </div>

              <div className="p-6 space-y-5">
                <div className="space-y-2 pb-4 border-b border-white/10">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-block rounded-full border border-[#d2459a]/40 bg-[#d2459a]/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#ffafd6]">
                      Musica · Cork, Ireland
                    </span>
                    <span className="text-[11px] text-white/45">musica.irish</span>
                  </div>
                  <h3 className="text-xl font-extrabold tracking-tight text-white [text-wrap:balance]">
                    {subject.trim() || 'Your subject line will appear here'}
                  </h3>
                  {previewText.trim() && (
                    <p className="text-xs text-white/55">{previewText.trim()}</p>
                  )}
                </div>

                <div className="space-y-3.5 text-sm text-white/80 leading-relaxed min-h-[140px]">
                  {body.trim() ? (
                    body
                      .trim()
                      .split(/\n{2,}/)
                      .map((paragraph, idx) => (
                        <p key={idx} className="whitespace-pre-line break-words">
                          {paragraph}
                        </p>
                      ))
                  ) : (
                    <p className="text-white/40">
                      Start typing your newsletter body on the left to preview how it will read in
                      subscribers’ inboxes.
                    </p>
                  )}
                </div>

                {includeTestflightCta && (
                  <div className="rounded-2xl border border-[#d2459a]/35 bg-[#200617] p-4 space-y-2.5">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-[#ffafd6]">
                      iOS 18+ Early Access
                    </p>
                    <p className="text-sm font-bold text-white">
                      Join the Musica TestFlight Beta
                    </p>
                    <p className="text-xs text-white/70 leading-relaxed">
                      Install the latest Musica build on your iPhone with Apple TestFlight for live
                      listening rooms, the Sound Map, and Liquid Glass visuals.
                    </p>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#d2459a] to-[#ff2d7a] px-4 py-2 text-xs font-bold text-white">
                      Open in Apple TestFlight →
                    </span>
                  </div>
                )}

                <div className="pt-4 border-t border-white/10 space-y-3 text-xs text-white/45 leading-relaxed">
                  <p>
                    You are receiving this email because you signed up for Musica updates and
                    TestFlight access at <span className="text-[#ffafd6]">musica.irish</span>.
                  </p>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center rounded-full border border-white/15 bg-white/[0.04] px-3 py-1 text-[11px] font-medium text-white/75">
                      Unsubscribe from Musica Newsletter
                    </span>
                    <span className="text-[11px] text-white/35">One-click opt-out included</span>
                  </div>
                </div>
              </div>
            </aside>
          </section>
        )}

        {/* =====================================================================
            TAB 3: CAMPAIGN HISTORY
           ===================================================================== */}
        {activeTab === 'history' && (
          <section className="rounded-2xl border border-white/10 bg-white/[0.02] overflow-hidden">
            {campaigns.length === 0 ? (
              <div className="py-16 px-6 text-center space-y-3">
                <History className="w-8 h-8 text-white/30 mx-auto" aria-hidden="true" />
                <p className="text-base font-semibold text-white">No campaigns logged yet</p>
                <p className="text-sm text-white/55 max-w-md mx-auto">
                  Sent newsletters and saved drafts will appear here with recipient counts and
                  timestamps.
                </p>
                <button
                  type="button"
                  onClick={() => setActiveTab('compose')}
                  className="mt-2 min-h-[42px] inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#d2459a] to-[#ff2d7a] px-5 py-2 text-xs font-semibold text-white hover:opacity-95 transition cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" aria-hidden="true" />
                  Write first newsletter
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-white/10 text-xs font-medium text-white/50">
                      <th className="py-3 pl-5 pr-4">Subject</th>
                      <th className="py-3 px-4 text-right">Recipients</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4">Date</th>
                      <th className="py-3 pl-4 pr-5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.07] text-sm">
                    {campaigns.map((campaign) => {
                      const isPendingDelete = pendingDeleteCampaignId === campaign.id;
                      return (
                        <tr key={campaign.id} className="hover:bg-white/[0.025] transition-colors">
                          <td className="py-3.5 pl-5 pr-4">
                            <p className="font-medium text-white">{campaign.subject}</p>
                            {campaign.createdByEmail && (
                              <p className="text-xs text-white/45 mt-0.5">
                                From {campaign.createdByEmail}
                              </p>
                            )}
                            {campaign.errorSummary && (
                              <p className="text-xs text-rose-300 mt-0.5">
                                {campaign.errorSummary}
                              </p>
                            )}
                          </td>
                          <td className="py-3.5 px-4 text-right tabular-nums text-white/80">
                            {campaign.recipientCount}
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap text-xs">
                            {campaign.status === 'sent' ? (
                              <span className="inline-flex items-center gap-1.5 text-emerald-300 font-medium">
                                <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                                {campaign.provider === 'gmail' ? 'Sent via Gmail' : 'Sent'}
                              </span>
                            ) : campaign.status === 'partial_failure' ? (
                              <span className="inline-flex items-center gap-1.5 text-amber-300 font-medium">
                                <AlertCircle className="w-3.5 h-3.5" aria-hidden="true" />
                                Partial delivery
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 text-white/65 font-medium">
                                <Mail className="w-3.5 h-3.5" aria-hidden="true" />
                                Saved draft
                              </span>
                            )}
                          </td>
                          <td className="py-3.5 px-4 text-xs text-white/60 tabular-nums whitespace-nowrap">
                            {formatDateTime(campaign.sentAt)}
                          </td>
                          <td className="py-3.5 pl-4 pr-5 text-right whitespace-nowrap">
                            <div className="inline-flex items-center justify-end gap-2">
                              <button
                                type="button"
                                onClick={() => handleLoadCampaignIntoComposer(campaign)}
                                className="px-3 py-1.5 rounded-lg text-xs font-medium text-white/75 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                              >
                                Load in composer
                              </button>
                              {isPendingDelete ? (
                                <div className="inline-flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => void handleDeleteCampaign(campaign)}
                                    className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-rose-500/20 text-rose-200 hover:bg-rose-500/30 transition-colors cursor-pointer"
                                  >
                                    Confirm
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setPendingDeleteCampaignId(null)}
                                    className="px-2 py-1.5 rounded-lg text-xs text-white/60 hover:text-white cursor-pointer"
                                  >
                                    Cancel
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setPendingDeleteCampaignId(campaign.id)}
                                  aria-label={`Delete campaign ${campaign.subject}`}
                                  className="p-1.5 rounded-lg text-white/45 hover:text-rose-300 hover:bg-rose-500/10 transition-colors cursor-pointer"
                                >
                                  <Trash2 className="w-4 h-4" aria-hidden="true" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}
        {/* =====================================================================
            TAB 4: MUSICA ROOM PUBLISHER
           ===================================================================== */}
        {activeTab === 'musica-room' && (
          <section className="space-y-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Post Composer Form */}
              <form
                onSubmit={handleSaveRoomPost}
                noValidate
                className="lg:col-span-7 rounded-2xl border border-white/10 bg-white/[0.02] p-6 sm:p-8 space-y-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-white/10">
                  <div>
                    <h2 className="text-lg font-bold text-white">
                      {editingPostId ? 'Edit Musica Room Post' : 'New Musica Room Post'}
                    </h2>
                    <p className="text-xs text-white/55 mt-0.5">
                      Published updates appear immediately on the public Musica Room page.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {editingPostId && (
                      <button
                        type="button"
                        onClick={resetRoomPostForm}
                        className="min-h-[34px] px-3 py-1 rounded-lg border border-white/15 bg-white/[0.04] text-xs font-medium text-white/75 hover:text-white hover:bg-white/10 transition cursor-pointer"
                      >
                        Cancel edit
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onNavigate('/musica-room')}
                      className="min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1 rounded-lg border border-white/15 bg-white/[0.04] text-xs font-medium text-[#ffafd6] hover:text-white hover:bg-white/10 transition cursor-pointer whitespace-nowrap"
                    >
                      View Musica Room
                      <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="room-post-title"
                      className="block text-xs font-medium text-white/80"
                    >
                      Headline
                    </label>
                    <span className="text-xs text-white/45 tabular-nums">
                      {postTitle.length} / {BLUEPRINT_MAX_POST_TITLE_LEN}
                    </span>
                  </div>
                  <input
                    id="room-post-title"
                    type="text"
                    maxLength={BLUEPRINT_MAX_POST_TITLE_LEN}
                    value={postTitle}
                    onChange={(e) => {
                      setPostTitle(e.target.value);
                      if (postError) setPostError(null);
                    }}
                    placeholder="Sound Map 2.0 & faster Live Atmosphere"
                    className="min-h-[46px] w-full rounded-xl bg-white/[0.04] border border-white/15 px-4 py-2.5 text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-[#d2459a] focus:ring-2 focus:ring-[#d2459a]/25 transition-colors"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label
                      htmlFor="room-post-version"
                      className="block text-xs font-medium text-white/80"
                    >
                      Version or tag
                    </label>
                    <input
                      id="room-post-version"
                      type="text"
                      maxLength={BLUEPRINT_MAX_POST_VERSION_LEN}
                      value={postVersion}
                      onChange={(e) => {
                        setPostVersion(e.target.value);
                        if (postError) setPostError(null);
                      }}
                      placeholder="v1.2 or Update"
                      className="min-h-[46px] w-full rounded-xl bg-white/[0.04] border border-white/15 px-4 py-2.5 text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-[#d2459a] focus:ring-2 focus:ring-[#d2459a]/25 transition-colors"
                    />
                  </div>

                  <div className="space-y-2">
                    <label
                      htmlFor="room-post-category"
                      className="block text-xs font-medium text-white/80"
                    >
                      Category
                    </label>
                    <select
                      id="room-post-category"
                      value={postCategory}
                      onChange={(e) => setPostCategory(e.target.value as PostCategory)}
                      className="min-h-[46px] w-full rounded-xl bg-[#160510] border border-white/15 px-4 py-2.5 text-sm text-white focus:outline-none focus:border-[#d2459a] focus:ring-2 focus:ring-[#d2459a]/25 transition-colors cursor-pointer"
                    >
                      <option value="features">Features</option>
                      <option value="design">Design &amp; Visuals</option>
                      <option value="safety">Safety &amp; Intelligence</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="room-post-summary"
                      className="block text-xs font-medium text-white/80"
                    >
                      Post summary
                    </label>
                    <span className="text-xs text-white/45 tabular-nums">
                      {postSummary.length} / {BLUEPRINT_MAX_POST_SUMMARY_LEN}
                    </span>
                  </div>
                  <textarea
                    id="room-post-summary"
                    rows={5}
                    maxLength={BLUEPRINT_MAX_POST_SUMMARY_LEN}
                    value={postSummary}
                    onChange={(e) => {
                      setPostSummary(e.target.value);
                      if (postError) setPostError(null);
                    }}
                    placeholder="Share what's new in Musica, upcoming milestones, or behind-the-scenes updates from Cork..."
                    className="w-full rounded-xl bg-white/[0.04] border border-white/15 px-4 py-3 text-sm text-white placeholder:text-white/35 leading-relaxed focus:outline-none focus:border-[#d2459a] focus:ring-2 focus:ring-[#d2459a]/25 transition-colors resize-y"
                  />
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="room-post-highlights"
                      className="block text-xs font-medium text-white/80"
                    >
                      Highlights <span className="text-white/40 font-normal">(optional, one bullet per line)</span>
                    </label>
                    <span className="text-xs text-white/45 tabular-nums">
                      {parsedHighlights.length} / {BLUEPRINT_MAX_POST_HIGHLIGHTS}
                    </span>
                  </div>
                  <textarea
                    id="room-post-highlights"
                    rows={4}
                    value={postHighlightsText}
                    onChange={(e) => setPostHighlightsText(e.target.value)}
                    placeholder={'Faster friend activity updates\nRedesigned Sound Map clustering\nImproved iOS 18 Liquid Glass animations'}
                    className="w-full rounded-xl bg-white/[0.04] border border-white/15 px-4 py-3 text-sm text-white placeholder:text-white/35 leading-relaxed focus:outline-none focus:border-[#d2459a] focus:ring-2 focus:ring-[#d2459a]/25 transition-colors resize-y"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
                  <div className="space-y-2">
                    <label
                      htmlFor="room-post-destination"
                      className="block text-xs font-medium text-white/80"
                    >
                      Link button destination
                    </label>
                    <select
                      id="room-post-destination"
                      value={postDestinationId}
                      onChange={(e) => setPostDestinationId(e.target.value)}
                      className="min-h-[46px] w-full rounded-xl bg-[#160510] border border-white/15 px-4 py-2.5 text-sm text-white focus:outline-none focus:border-[#d2459a] focus:ring-2 focus:ring-[#d2459a]/25 transition-colors cursor-pointer"
                    >
                      {ROOM_DESTINATIONS.map((dest) => (
                        <option key={dest.id} value={dest.id}>
                          {dest.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-2">
                    <span className="block text-xs font-medium text-white/80">Visibility</span>
                    <div className="inline-flex w-full items-center gap-1 p-1 rounded-xl border border-white/15 bg-white/[0.03]">
                      <button
                        type="button"
                        onClick={() => setPostPublished(true)}
                        className={`min-h-[36px] flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                          postPublished
                            ? 'bg-emerald-500/20 text-emerald-200'
                            : 'text-white/60 hover:text-white'
                        }`}
                      >
                        <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                        Live
                      </button>
                      <button
                        type="button"
                        onClick={() => setPostPublished(false)}
                        className={`min-h-[36px] flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                          !postPublished
                            ? 'bg-white/15 text-white'
                            : 'text-white/60 hover:text-white'
                        }`}
                      >
                        <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
                        Draft
                      </button>
                    </div>
                  </div>
                </div>

                {postError && (
                  <div
                    role="alert"
                    className="flex items-start gap-2 rounded-xl border border-rose-400/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200"
                  >
                    <AlertCircle className="w-4 h-4 text-rose-300 shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{postError}</span>
                  </div>
                )}

                <div className="pt-2 flex flex-wrap items-center gap-3">
                  <button
                    type="submit"
                    disabled={savingPost}
                    className="min-h-[46px] inline-flex items-center justify-center gap-2 bg-gradient-to-r from-[#d2459a] to-[#ff2d7a] text-white font-semibold px-6 py-2.5 rounded-full hover:opacity-95 shadow-lg shadow-[#d2459a]/25 transition active:scale-[0.99] text-sm whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
                  >
                    <Newspaper className="w-4 h-4" aria-hidden="true" />
                    {savingPost
                      ? 'Saving…'
                      : editingPostId
                      ? 'Save Changes'
                      : postPublished
                      ? 'Publish to Musica Room'
                      : 'Save Draft'}
                  </button>

                  {(postTitle || postSummary || postHighlightsText || editingPostId) && (
                    <button
                      type="button"
                      onClick={resetRoomPostForm}
                      className="min-h-[46px] inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.04] px-5 py-2.5 text-xs font-medium text-white/75 hover:text-white hover:bg-white/10 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Clear form
                    </button>
                  )}
                </div>
              </form>

              {/* Live Musica Room Card Preview */}
              <aside className="lg:col-span-5 rounded-2xl border border-white/10 bg-[#14050e] overflow-hidden">
                <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between text-xs text-white/55">
                  <span>Musica Room preview</span>
                  <span className={postPublished ? 'text-emerald-300 font-medium' : 'text-white/50'}>
                    {postPublished ? 'Public when saved' : 'Hidden draft'}
                  </span>
                </div>

                <div className="p-6 space-y-4">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-white/55">
                    <span className="font-mono font-semibold text-[#ffafd6] tabular-nums">
                      {postVersion.trim() || 'v1.0'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>Today</span>
                    <span aria-hidden="true">·</span>
                    <span className="text-white/75">{POST_CATEGORY_LABELS[postCategory]}</span>
                  </div>

                  <h3 className="text-xl font-extrabold tracking-tight text-white [text-wrap:balance]">
                    {postTitle.trim() || 'Your Musica Room headline will appear here'}
                  </h3>

                  <p className="text-sm text-white/75 leading-relaxed whitespace-pre-line break-words">
                    {postSummary.trim() ||
                      'Start writing on the left to preview how your announcement will look inside Musica Room.'}
                  </p>

                  {parsedHighlights.length > 0 && (
                    <ul className="space-y-2 pt-2 border-t border-white/10 text-sm text-white/75">
                      {parsedHighlights.map((point, index) => (
                        <li key={`${point}-${index}`} className="flex items-start gap-2.5">
                          <span className="text-[#ffafd6] mt-0.5 shrink-0" aria-hidden="true">
                            —
                          </span>
                          <span>{point}</span>
                        </li>
                      ))}
                    </ul>
                  )}

                  <div className="pt-3 border-t border-white/10 text-xs font-semibold text-[#ffafd6]">
                    {selectedRoomDestination.targetLabel} →
                  </div>
                </div>
              </aside>
            </div>

            {/* Existing Musica Room Posts List */}
            <div className="rounded-2xl border border-white/10 bg-white/[0.02] overflow-hidden">
              <div className="px-6 py-4 border-b border-white/10 flex flex-wrap items-center justify-between gap-3">
                <h3 className="text-sm font-bold text-white">
                  All Musica Room Posts ({roomPosts.length})
                </h3>
                <span className="text-xs text-white/50 tabular-nums">
                  {publishedRoomPostsCount} live · {roomPosts.length - publishedRoomPostsCount} draft
                </span>
              </div>

              {roomPosts.length === 0 ? (
                <div className="py-14 px-6 text-center space-y-2.5">
                  <Newspaper className="w-8 h-8 text-white/30 mx-auto" aria-hidden="true" />
                  <p className="text-base font-semibold text-white">No Musica Room posts yet</p>
                  <p className="text-sm text-white/55 max-w-md mx-auto">
                    Write your first announcement above. Once published, it replaces the empty state on /musica-room automatically.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-white/[0.08]">
                  {roomPosts.map((post) => {
                    const isPendingDelete = pendingDeletePostId === post.id;
                    const isBeingEdited = editingPostId === post.id;
                    return (
                      <div
                        key={post.id}
                        className={`p-5 sm:p-6 flex flex-col sm:flex-row sm:items-start justify-between gap-4 transition-colors ${
                          isBeingEdited ? 'bg-[#d2459a]/[0.08]' : 'hover:bg-white/[0.02]'
                        }`}
                      >
                        <div className="space-y-1.5 min-w-0">
                          <div className="flex flex-wrap items-center gap-2 text-xs text-white/55">
                            <span
                              className={`font-semibold ${
                                post.published ? 'text-emerald-300' : 'text-white/50'
                              }`}
                            >
                              {post.published ? 'Live' : 'Draft'}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono text-[#ffafd6] tabular-nums">
                              {post.version}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{POST_CATEGORY_LABELS[post.category]}</span>
                            <span aria-hidden="true">·</span>
                            <span className="tabular-nums">{formatDateTime(post.createdAt)}</span>
                          </div>
                          <h4 className="text-base font-bold text-white break-words">
                            {post.title}
                          </h4>
                          <p className="text-xs sm:text-sm text-white/65 line-clamp-2 max-w-3xl">
                            {post.summary}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleEditRoomPost(post)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-white/80 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleToggleRoomPostPublished(post)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-white/80 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                          >
                            {post.published ? (
                              <>
                                <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
                                Unpublish
                              </>
                            ) : (
                              <>
                                <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                                Publish
                              </>
                            )}
                          </button>
                          {isPendingDelete ? (
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => void handleDeleteRoomPost(post)}
                                className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-rose-500/20 text-rose-200 hover:bg-rose-500/30 transition-colors cursor-pointer"
                              >
                                Confirm
                              </button>
                              <button
                                type="button"
                                onClick={() => setPendingDeletePostId(null)}
                                className="px-2 py-1.5 rounded-lg text-xs text-white/60 hover:text-white cursor-pointer"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setPendingDeletePostId(post.id)}
                              aria-label={`Delete ${post.title}`}
                              className="p-1.5 rounded-lg text-white/45 hover:text-rose-300 hover:bg-rose-500/10 transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" aria-hidden="true" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </section>
        )}

        {/* =====================================================================
            TAB 5: ADS & REVENUE (GOOGLE ADSENSE EASY SETUP)
           ===================================================================== */}
        {activeTab === 'ads' && (
          <section className="space-y-6">
            {(() => {
              const detectedClient = parseAdSenseClientId(adClientInput);
              const adsActive = Boolean(detectedClient && adsEnabled);
              const liveAdsTxtLine = detectedClient ? formatAdsTxtLine(detectedClient) : null;

              return (
                <>
                  {/* Status & 3-Step Beginner Walkthrough */}
                  <div className="rounded-2xl border border-[#d2459a]/30 bg-gradient-to-br from-[#23061a]/90 via-[#150410]/90 to-[#0d020a]/95 p-5 sm:p-6 space-y-5">
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                      <div className="space-y-1">
                        <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#ffafd6]">
                          <Coins className="w-4 h-4" aria-hidden="true" />
                          Website Monetization (Google AdSense)
                        </div>
                        <h2 className="text-lg sm:text-xl font-bold text-white">
                          {adsActive
                            ? 'Google AdSense is connected and live'
                            : detectedClient
                              ? 'AdSense Publisher ID saved (currently paused)'
                              : 'Connect Google AdSense in 3 quick steps'}
                        </h2>
                        <p className="text-xs sm:text-sm text-white/65 max-w-2xl leading-relaxed">
                          Google AdMob only works inside native iOS/Android apps. For this website,
                          Musica uses <strong className="text-white/90">Google AdSense</strong>{' '}
                          (linked to your same Google publisher account) with automatic EU/Ireland
                          GDPR cookie consent and automatic <span className="font-mono text-white/85">/ads.txt</span>.
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                        <button
                          type="button"
                          disabled={savingAds}
                          onClick={() => void handleSaveAdSettings(!adsEnabled)}
                          className={`min-h-[38px] inline-flex items-center gap-2 rounded-xl border px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                            adsEnabled
                              ? 'border-emerald-400/35 bg-emerald-500/15 text-emerald-200'
                              : 'border-white/15 bg-white/[0.04] text-white/70 hover:text-white'
                          }`}
                        >
                          <span
                            className={`w-2 h-2 rounded-full ${
                              adsEnabled ? 'bg-emerald-400' : 'bg-white/35'
                            }`}
                            aria-hidden="true"
                          />
                          {adsEnabled ? 'Website Ads: ON' : 'Website Ads: PAUSED'}
                        </button>
                        <a
                          href="https://www.google.com/adsense/start/"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl bg-white text-[#1f1f1f] px-4 py-1.5 text-xs font-semibold hover:bg-white/95 transition"
                        >
                          Open Google AdSense
                          <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                        </a>
                      </div>
                    </div>

                    <ol className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                      <li className="rounded-xl border border-white/10 bg-black/25 p-4 space-y-1.5">
                        <div className="font-semibold text-white flex items-center gap-2">
                          <span className="w-5 h-5 rounded-full bg-[#d2459a]/25 text-[#ffafd6] inline-flex items-center justify-center text-[11px] font-bold">
                            1
                          </span>
                          Sign up at Google AdSense
                        </div>
                        <p className="text-white/60 leading-relaxed">
                          Click <strong className="text-white/85">Open Google AdSense</strong> above,
                          sign in with your Google account, and enter your site URL (for example{' '}
                          <span className="font-mono text-white/80">musica.irish</span>).
                        </p>
                      </li>
                      <li className="rounded-xl border border-white/10 bg-black/25 p-4 space-y-1.5">
                        <div className="font-semibold text-white flex items-center gap-2">
                          <span className="w-5 h-5 rounded-full bg-[#d2459a]/25 text-[#ffafd6] inline-flex items-center justify-center text-[11px] font-bold">
                            2
                          </span>
                          Copy &amp; paste the code below
                        </div>
                        <p className="text-white/60 leading-relaxed">
                          Google will show you a code snippet or a{' '}
                          <span className="font-mono text-white/80">ca-pub-...</span> ID. Paste the
                          entire snippet straight into the box below and click{' '}
                          <strong className="text-white/85">Save Ad Settings</strong>.
                        </p>
                      </li>
                      <li className="rounded-xl border border-white/10 bg-black/25 p-4 space-y-1.5">
                        <div className="font-semibold text-white flex items-center gap-2">
                          <span className="w-5 h-5 rounded-full bg-[#d2459a]/25 text-[#ffafd6] inline-flex items-center justify-center text-[11px] font-bold">
                            3
                          </span>
                          Turn on Auto Ads &amp; verify
                        </div>
                        <p className="text-white/60 leading-relaxed">
                          In AdSense, click <strong className="text-white/85">Verify</strong>{' '}
                          (Musica adds the verification tag and <span className="font-mono text-white/80">/ads.txt</span>{' '}
                          automatically) and switch on <strong className="text-white/85">Auto Ads</strong>{' '}
                          to start earning once approved.
                        </p>
                      </li>
                    </ol>
                  </div>

                  {/* Publisher ID & Optional Banner Slots Form */}
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                    <div className="lg:col-span-7 rounded-2xl border border-white/10 bg-white/[0.03] p-5 sm:p-6 space-y-5">
                      <div className="space-y-2">
                        <label
                          htmlFor="admin-adsense-client"
                          className="block text-sm font-semibold text-white"
                        >
                          Google AdSense Publisher ID (or paste full AdSense snippet)
                        </label>
                        <textarea
                          id="admin-adsense-client"
                          rows={3}
                          value={adClientInput}
                          onChange={(e) => {
                            setAdClientInput(e.target.value);
                            if (adsError) setAdsError(null);
                          }}
                          placeholder="Paste ca-pub-1234567890123456 OR paste the full <script> tag from Google AdSense..."
                          className="w-full rounded-xl bg-black/35 border border-white/15 px-3.5 py-2.5 text-xs sm:text-sm font-mono text-white placeholder:text-white/35 focus:outline-none focus:border-[#d2459a] focus:ring-2 focus:ring-[#d2459a]/25"
                        />
                        {detectedClient ? (
                          <p className="text-xs text-emerald-300 flex items-center gap-1.5">
                            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                            <span>
                              Detected Publisher ID:{' '}
                              <strong className="font-mono">{detectedClient}</strong>
                            </span>
                          </p>
                        ) : (
                          <p className="text-xs text-white/50">
                            No code editing needed — Musica extracts your{' '}
                            <span className="font-mono">ca-pub-...</span> ID automatically.
                          </p>
                        )}
                      </div>

                      <div className="pt-4 border-t border-white/10 space-y-3">
                        <div>
                          <h3 className="text-sm font-semibold text-white">
                            Optional Manual Banner Slots
                          </h3>
                          <p className="text-xs text-white/55 mt-0.5 leading-relaxed">
                            Leave these blank if you use Google Auto Ads. If you create Display Ad
                            units in AdSense, paste each unit&apos;s numeric slot ID (or its full{' '}
                            <span className="font-mono">&lt;ins&gt;</span> snippet) below.
                          </p>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                          <div className="space-y-1.5">
                            <label
                              htmlFor="admin-slot-home"
                              className="block text-xs font-medium text-white/75"
                            >
                              Home Page Slot
                            </label>
                            <input
                              id="admin-slot-home"
                              type="text"
                              value={adSlotHomeInput}
                              onChange={(e) => {
                                setAdSlotHomeInput(e.target.value);
                                if (adsError) setAdsError(null);
                              }}
                              placeholder="Optional (e.g. 1234567890)"
                              className="w-full min-h-[40px] rounded-xl bg-black/35 border border-white/15 px-3 py-2 text-xs font-mono text-white placeholder:text-white/30 focus:outline-none focus:border-[#d2459a]"
                            />
                          </div>

                          <div className="space-y-1.5">
                            <label
                              htmlFor="admin-slot-room"
                              className="block text-xs font-medium text-white/75"
                            >
                              Musica Room Slot
                            </label>
                            <input
                              id="admin-slot-room"
                              type="text"
                              value={adSlotRoomInput}
                              onChange={(e) => {
                                setAdSlotRoomInput(e.target.value);
                                if (adsError) setAdsError(null);
                              }}
                              placeholder="Optional (e.g. 2345678901)"
                              className="w-full min-h-[40px] rounded-xl bg-black/35 border border-white/15 px-3 py-2 text-xs font-mono text-white placeholder:text-white/30 focus:outline-none focus:border-[#d2459a]"
                            />
                          </div>

                          <div className="space-y-1.5">
                            <label
                              htmlFor="admin-slot-intel"
                              className="block text-xs font-medium text-white/75"
                            >
                              Intelligence Slot
                            </label>
                            <input
                              id="admin-slot-intel"
                              type="text"
                              value={adSlotIntelInput}
                              onChange={(e) => {
                                setAdSlotIntelInput(e.target.value);
                                if (adsError) setAdsError(null);
                              }}
                              placeholder="Optional (e.g. 3456789012)"
                              className="w-full min-h-[40px] rounded-xl bg-black/35 border border-white/15 px-3 py-2 text-xs font-mono text-white placeholder:text-white/30 focus:outline-none focus:border-[#d2459a]"
                            />
                          </div>
                        </div>
                      </div>

                      {adsError && (
                        <p role="alert" className="text-xs text-rose-300 flex items-center gap-1.5">
                          <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          <span>{adsError}</span>
                        </p>
                      )}

                      <div className="flex flex-wrap items-center gap-3 pt-1">
                        <button
                          type="button"
                          disabled={savingAds}
                          onClick={() => void handleSaveAdSettings()}
                          className="min-h-[42px] inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#d2459a] to-[#ff2d7a] px-5 py-2 text-xs sm:text-sm font-semibold text-white hover:opacity-95 shadow-lg shadow-[#d2459a]/25 transition cursor-pointer disabled:opacity-50"
                        >
                          <Save className="w-4 h-4" aria-hidden="true" />
                          {savingAds ? 'Saving…' : 'Save Ad Settings'}
                        </button>
                      </div>
                    </div>

                    {/* Automatic /ads.txt & Compliance Status Card */}
                    <div className="lg:col-span-5 rounded-2xl border border-white/10 bg-white/[0.03] p-5 sm:p-6 space-y-4">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-sm font-semibold text-white">
                          Automatic <span className="font-mono text-[#ffafd6]">/ads.txt</span>
                        </h3>
                        <a
                          href="/ads.txt"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs text-[#ffafd6] hover:text-white inline-flex items-center gap-1 transition-colors"
                        >
                          Open /ads.txt
                          <ExternalLink className="w-3 h-3" aria-hidden="true" />
                        </a>
                      </div>

                      <p className="text-xs text-white/60 leading-relaxed">
                        Once you save your Publisher ID, Musica automatically serves the exact{' '}
                        <span className="font-mono text-white/80">/ads.txt</span> file Google
                        requires — no file editing needed.
                      </p>

                      <div className="rounded-xl bg-black/40 border border-white/10 p-3 font-mono text-[11px] text-white/80 break-all">
                        {liveAdsTxtLine ??
                          '# Waiting for your Google AdSense Publisher ID (ca-pub-...)'}
                      </div>

                      {liveAdsTxtLine && (
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              await navigator.clipboard.writeText(liveAdsTxtLine);
                              setCopiedAdsTxt(true);
                              window.setTimeout(() => setCopiedAdsTxt(false), 2000);
                            } catch {
                              showToast('error', 'Clipboard access was blocked by the browser.');
                            }
                          }}
                          className="min-h-[36px] inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.04] px-3.5 py-1.5 text-xs font-medium text-white/85 hover:text-white hover:bg-white/10 transition cursor-pointer"
                        >
                          {copiedAdsTxt ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-emerald-300" aria-hidden="true" />
                              Copied ads.txt line
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                              Copy ads.txt line
                            </>
                          )}
                        </button>
                      )}

                      <div className="pt-3 border-t border-white/10 space-y-2 text-xs text-white/60">
                        <div className="flex items-start gap-2">
                          <CheckCircle2
                            className="w-4 h-4 text-emerald-300 shrink-0 mt-0.5"
                            aria-hidden="true"
                          />
                          <span>
                            <strong className="text-white/85">EU / Ireland GDPR ready:</strong>{' '}
                            AdSense scripts stay blocked until visitors click Accept Ads, and they
                            can change it anytime via Ad Preferences in the footer.
                          </span>
                        </div>
                        <div className="flex items-start gap-2">
                          <CheckCircle2
                            className="w-4 h-4 text-emerald-300 shrink-0 mt-0.5"
                            aria-hidden="true"
                          />
                          <span>
                            <strong className="text-white/85">Zero-cookie verification:</strong>{' '}
                            Google&apos;s site verification meta tag is added automatically so
                            Google can approve your site right away.
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </>
              );
            })()}
          </section>
        )}
      </div>

      {/* =====================================================================
          EXPLICIT SEND CONFIRMATION DIALOG (MANDATORY BEFORE GMAIL API SEND)
         ===================================================================== */}
      {confirmSendOpen && (
        <div
          className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/75 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-send-title"
          onClick={() => !sendingGmail && setConfirmSendOpen(false)}
        >
          <div
            className="relative w-full max-w-lg rounded-3xl bg-[#160411] border border-white/15 p-6 sm:p-8 shadow-2xl text-white space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              disabled={sendingGmail}
              onClick={() => setConfirmSendOpen(false)}
              aria-label="Close confirmation dialog"
              className="absolute top-4 right-4 w-9 h-9 rounded-full bg-white/[0.06] hover:bg-white/15 border border-white/10 flex items-center justify-center text-white/80 hover:text-white transition-colors cursor-pointer disabled:opacity-40"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>

            <div className="space-y-1.5 pr-8">
              <p className="text-xs font-semibold text-[#ffafd6]">Confirm Gmail Send</p>
              <h2 id="confirm-send-title" className="text-xl font-bold text-white">
                Send newsletter to {composerRecipients.length} subscriber
                {composerRecipients.length === 1 ? '' : 's'}?
              </h2>
              <p className="text-xs text-white/65 leading-relaxed">
                This will immediately send a real email via Gmail (BCC keeps subscriber addresses
                private).
              </p>
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 space-y-2.5 text-xs">
              <div className="flex justify-between gap-4">
                <span className="text-white/50">From</span>
                <span className="text-white font-medium text-right">
                  Musica &lt;{NEWSLETTER_SENDER_EMAIL}&gt;
                </span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-white/50">Subject</span>
                <span className="text-white font-medium text-right break-words">
                  {subject.trim()}
                </span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-white/50">Recipients (BCC)</span>
                <span className="text-white font-medium tabular-nums">
                  {composerRecipients.length} active
                </span>
              </div>
              <div className="pt-2 border-t border-white/10 max-h-24 overflow-y-auto text-[11px] text-white/60 leading-relaxed break-all">
                {composerRecipients
                  .slice(0, 15)
                  .map((r) => r.email)
                  .join(', ')}
                {composerRecipients.length > 15
                  ? ` + ${composerRecipients.length - 15} more`
                  : ''}
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-1">
              <button
                type="button"
                disabled={sendingGmail}
                onClick={() => setConfirmSendOpen(false)}
                className="min-h-[44px] rounded-full border border-white/15 bg-white/[0.04] px-5 py-2 text-xs font-medium text-white/80 hover:text-white hover:bg-white/10 transition cursor-pointer disabled:opacity-40"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={sendingGmail}
                onClick={() => void handleConfirmGmailSend()}
                className="min-h-[44px] inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#d2459a] to-[#ff2d7a] px-6 py-2 text-xs sm:text-sm font-semibold text-white hover:opacity-95 shadow-lg shadow-[#d2459a]/25 transition cursor-pointer disabled:opacity-60"
              >
                <Send className="w-4 h-4" aria-hidden="true" />
                {sendingGmail ? 'Sending via Gmail…' : 'Confirm & Send Now'}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
};
