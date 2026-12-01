/**
 * Phase 0 Security TDD Verification Suite for Musica Firestore Rules.
 * Verifies all "Dirty Dozen" adversarial payloads defined in security_spec.md
 * against the rule logic invariants mirrored verbatim from firestore.rules.
 */

interface MockAuth {
  uid: string;
  email: string;
  email_verified: boolean;
}

const SERVER_TIME = Symbol('request.time');
const ID_REGEX = /^[a-zA-Z0-9_-]+$/;
const EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9-]+(\.[a-zA-Z0-9-]+)+$/;
const OWNER_EMAIL = 'rhyskavanagh56@gmail.com';
const BOOTSTRAPPED_ADMIN_EMAILS = [
  'rhyskavanagh56@gmail.com',
  'support.musica@gmail.com',
  'musicaatwork@musica.irish',
  'nr.musica.newsletter@gmail.com',
];

function isValidId(id: unknown): boolean {
  return typeof id === 'string' && id.length >= 1 && id.length <= 128 && ID_REGEX.test(id);
}

function isValidEmail(email: unknown): boolean {
  return (
    typeof email === 'string' && email.length >= 5 && email.length <= 254 && EMAIL_REGEX.test(email)
  );
}

function isVerifiedUser(auth: MockAuth | null): boolean {
  return auth !== null && auth.email_verified === true;
}

function isBootstrappedAdmin(auth: MockAuth | null): boolean {
  return isVerifiedUser(auth) && auth !== null && BOOTSTRAPPED_ADMIN_EMAILS.includes(auth.email);
}

function isValidSubscriber(data: Record<string, unknown>): boolean {
  const keys = Object.keys(data);
  const allowed = ['email', 'status', 'source', 'subscribedAt', 'updatedAt'];
  const hasAll = allowed.every((k) => k in data);
  const hasOnly = keys.every((k) => allowed.includes(k));
  return (
    hasAll &&
    hasOnly &&
    isValidEmail(data.email) &&
    (data.status === 'active' || data.status === 'unsubscribed') &&
    (data.source === 'newsletter-form' || data.source === 'admin-added') &&
    data.subscribedAt === SERVER_TIME &&
    data.updatedAt === SERVER_TIME
  );
}

function evalSubscriberCreate(
  auth: MockAuth | null,
  id: string,
  data: Record<string, unknown>
): boolean {
  if (!isValidId(id) || !isValidSubscriber(data)) return false;
  return (
    (data.status === 'active' && data.source === 'newsletter-form') || isBootstrappedAdmin(auth)
  );
}

function evalSubscriberRead(auth: MockAuth | null, id?: string): boolean {
  if (!isVerifiedUser(auth)) return false;
  if (id !== undefined && !isValidId(id)) return false;
  return isBootstrappedAdmin(auth);
}

function evalAdminCreate(
  auth: MockAuth | null,
  adminId: string,
  data: Record<string, unknown>
): boolean {
  if (!isBootstrappedAdmin(auth) || !isValidId(adminId)) return false;
  return data.uid === adminId && data.grantedBy === auth?.uid && data.role === 'admin';
}

function evalCampaignCreate(
  auth: MockAuth | null,
  campaignId: string,
  data: Record<string, unknown>
): boolean {
  if (!isVerifiedUser(auth) || !isValidId(campaignId) || !isBootstrappedAdmin(auth)) return false;
  if (typeof data.body !== 'string' || data.body.length < 1 || data.body.length > 20000) {
    return false;
  }
  if (!Array.isArray(data.recipients) || data.recipients.length > 500) return false;
  return data.createdByUid === auth?.uid && data.createdByEmail === auth?.email;
}

function evalSubscriberUpdate(
  auth: MockAuth | null,
  id: string,
  existing: Record<string, unknown>,
  incoming: Record<string, unknown>
): boolean {
  if (!isVerifiedUser(auth) || !isValidId(id) || !isBootstrappedAdmin(auth)) return false;
  if (
    incoming.email !== existing.email ||
    incoming.source !== existing.source ||
    incoming.subscribedAt !== existing.subscribedAt
  ) {
    return false;
  }
  return incoming.status === 'active' || incoming.status === 'unsubscribed';
}

export function runDirtyDozenChecks(): { passed: number; failed: string[] } {
  const adminAuth: MockAuth = { uid: 'owner-uid', email: OWNER_EMAIL, email_verified: true };
  const normalUser: MockAuth = { uid: 'user1', email: 'fan@example.com', email_verified: true };
  const spoofAuth: MockAuth = { uid: 'spoof', email: OWNER_EMAIL, email_verified: false };

  const cases: Array<{ name: string; allowed: boolean }> = [
    { name: '1. Unauthenticated subscriber read', allowed: evalSubscriberRead(null, 'sub_1') },
    { name: '2. Non-admin subscriber list', allowed: evalSubscriberRead(normalUser) },
    { name: '3. Unverified email admin spoof', allowed: evalSubscriberRead(spoofAuth) },
    {
      name: '4. Shadow field injection on public signup',
      allowed: evalSubscriberCreate(null, 'sub_2', {
        email: 'a@b.com',
        status: 'active',
        source: 'newsletter-form',
        subscribedAt: SERVER_TIME,
        updatedAt: SERVER_TIME,
        isAdmin: true,
      }),
    },
    {
      name: '5. Public signup spoofing admin source',
      allowed: evalSubscriberCreate(null, 'sub_3', {
        email: 'a@b.com',
        status: 'active',
        source: 'admin-added',
        subscribedAt: SERVER_TIME,
        updatedAt: SERVER_TIME,
      }),
    },
    {
      name: '6. Public signup creating unsubscribed record',
      allowed: evalSubscriberCreate(null, 'sub_4', {
        email: 'a@b.com',
        status: 'unsubscribed',
        source: 'newsletter-form',
        subscribedAt: SERVER_TIME,
        updatedAt: SERVER_TIME,
      }),
    },
    {
      name: '7. Forged client timestamp on signup',
      allowed: evalSubscriberCreate(null, 'sub_5', {
        email: 'a@b.com',
        status: 'active',
        source: 'newsletter-form',
        subscribedAt: '2020-01-01T00:00:00Z',
        updatedAt: '2020-01-01T00:00:00Z',
      }),
    },
    {
      name: '8. ID poisoning on document path',
      allowed: evalSubscriberCreate(null, 'invalid$id!bad..chars', {
        email: 'a@b.com',
        status: 'active',
        source: 'newsletter-form',
        subscribedAt: SERVER_TIME,
        updatedAt: SERVER_TIME,
      }),
    },
    {
      name: '9. Oversized campaign body payload',
      allowed: evalCampaignCreate(adminAuth, 'camp_1', {
        body: 'x'.repeat(20001),
        recipients: [],
        createdByUid: adminAuth.uid,
        createdByEmail: adminAuth.email,
      }),
    },
    {
      name: '10. Non-admin privilege escalation',
      allowed: evalAdminCreate(normalUser, 'attacker_uid', {
        uid: 'attacker_uid',
        email: 'attacker@evil.com',
        role: 'admin',
        grantedBy: 'attacker_uid',
      }),
    },
    {
      name: '11. Campaign identity spoofing',
      allowed: evalCampaignCreate(adminAuth, 'camp_2', {
        body: 'Hello world',
        recipients: ['a@b.com'],
        createdByUid: 'different_uid',
        createdByEmail: adminAuth.email,
      }),
    },
    {
      name: '12. Immutable email tampering on subscriber update',
      allowed: evalSubscriberUpdate(
        adminAuth,
        'sub_1',
        { email: 'orig@b.com', source: 'newsletter-form', subscribedAt: SERVER_TIME },
        { email: 'changed@b.com', source: 'newsletter-form', subscribedAt: SERVER_TIME, status: 'active' }
      ),
    },
  ];

  const failed = cases.filter((c) => c.allowed).map((c) => c.name);
  return { passed: cases.length - failed.length, failed };
}
