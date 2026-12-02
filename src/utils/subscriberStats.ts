import {
  collection,
  doc,
  getDoc,
  getDocs,
  runTransaction,
  serverTimestamp,
  setDoc,
  Timestamp,
} from 'firebase/firestore';
import { db, emailToSubscriberDocId } from '../firebase';

export const NEWSLETTER_STATS_COLLECTION = 'newsletterStats';
export const NEWSLETTER_STATS_DOC_ID = 'public';
export const NEWSLETTER_STATS_PATH = `${NEWSLETTER_STATS_COLLECTION}/${NEWSLETTER_STATS_DOC_ID}`;

export interface NewsletterStatsData {
  activeCount: number;
  totalCount: number;
}

export type PublicStatsAction = 'new-subscribe' | 'resubscribe' | 'unsubscribe' | 'new-unsubscribe';

function toSafeCount(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(10000000, Math.floor(value)));
}

function toMs(value: unknown): number {
  if (value instanceof Timestamp) {
    return value.toDate().getTime();
  }
  if (
    value &&
    typeof value === 'object' &&
    'toDate' in value &&
    typeof (value as { toDate: unknown }).toDate === 'function'
  ) {
    return (value as { toDate: () => Date }).toDate().getTime();
  }
  if (typeof value === 'string') {
    const parsed = Date.parse(value);
    return Number.isNaN(parsed) ? 0 : parsed;
  }
  return 0;
}

/**
 * Atomically adjusts the public non-PII counter document (`newsletterStats/public`)
 * after a public visitor subscribes, resubscribes, or unsubscribes.
 * Never throws so signup/unsubscribe flows remain completely resilient.
 */
export async function adjustPublicSubscriberStats(action: PublicStatsAction): Promise<void> {
  const statsRef = doc(db, NEWSLETTER_STATS_COLLECTION, NEWSLETTER_STATS_DOC_ID);

  try {
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(statsRef);

      if (!snap.exists()) {
        if (action === 'new-subscribe') {
          tx.set(statsRef, {
            activeCount: 1,
            totalCount: 1,
            updatedAt: serverTimestamp(),
          });
        } else if (action === 'new-unsubscribe') {
          tx.set(statsRef, {
            activeCount: 0,
            totalCount: 1,
            updatedAt: serverTimestamp(),
          });
        }
        return;
      }

      const data = snap.data();
      const currentActive = toSafeCount(data?.activeCount);
      const currentTotal = Math.max(currentActive, toSafeCount(data?.totalCount));

      if (action === 'new-subscribe') {
        tx.update(statsRef, {
          activeCount: currentActive + 1,
          totalCount: currentTotal + 1,
          updatedAt: serverTimestamp(),
        });
      } else if (action === 'resubscribe' && currentActive < currentTotal) {
        tx.update(statsRef, {
          activeCount: currentActive + 1,
          totalCount: currentTotal,
          updatedAt: serverTimestamp(),
        });
      } else if (action === 'unsubscribe' && currentActive > 0) {
        tx.update(statsRef, {
          activeCount: currentActive - 1,
          totalCount: currentTotal,
          updatedAt: serverTimestamp(),
        });
      }
    });
  } catch {
    // Non-blocking: admin reconciliation keeps stats exact if contention occurs
  }
}

/**
 * Authoritatively writes exact deduplicated subscriber totals from a verified admin session.
 * Skips redundant writes when the stored document already matches.
 */
export async function syncAuthoritativeSubscriberStats(
  activeCount: number,
  totalCount: number
): Promise<void> {
  const safeActive = toSafeCount(activeCount);
  const safeTotal = Math.max(safeActive, toSafeCount(totalCount));
  const statsRef = doc(db, NEWSLETTER_STATS_COLLECTION, NEWSLETTER_STATS_DOC_ID);

  try {
    const existing = await getDoc(statsRef);
    if (existing.exists()) {
      const data = existing.data();
      if (data?.activeCount === safeActive && data?.totalCount === safeTotal) {
        return;
      }
    }

    await setDoc(statsRef, {
      activeCount: safeActive,
      totalCount: safeTotal,
      updatedAt: serverTimestamp(),
    });
  } catch {
    // Non-blocking in case caller is not a verified admin or offline
  }
}

/**
 * Admin-only helper that computes the authoritative deduplicated subscriber counts
 * directly from `/newsletterSubscribers` and seeds/reconciles `/newsletterStats/public`.
 */
export async function reconcileSubscriberStatsFromCollection(): Promise<NewsletterStatsData | null> {
  try {
    const snapshot = await getDocs(collection(db, 'newsletterSubscribers'));

    const byEmail = new Map<
      string,
      Array<{ id: string; email: string; status: 'active' | 'unsubscribed'; updatedAtMs: number }>
    >();

    for (const docSnap of snapshot.docs) {
      const d = docSnap.data();
      const email = typeof d.email === 'string' ? d.email.trim().toLowerCase() : '';
      const key = email || docSnap.id;
      const group = byEmail.get(key) ?? [];
      group.push({
        id: docSnap.id,
        email,
        status: d.status === 'unsubscribed' ? 'unsubscribed' : 'active',
        updatedAtMs: toMs(d.updatedAt ?? d.subscribedAt),
      });
      byEmail.set(key, group);
    }

    let activeCount = 0;
    const totalCount = byEmail.size;

    for (const group of byEmail.values()) {
      group.sort((a, b) => b.updatedAtMs - a.updatedAtMs);
      const latest = group[0];
      const deterministicId = latest.email ? emailToSubscriberDocId(latest.email) : '';
      const deterministicDoc = deterministicId
        ? group.find((item) => item.id === deterministicId)
        : undefined;
      const primary =
        deterministicDoc && deterministicDoc.updatedAtMs >= latest.updatedAtMs - 1000
          ? deterministicDoc
          : latest;

      if (primary.status === 'active') {
        activeCount += 1;
      }
    }

    await syncAuthoritativeSubscriberStats(activeCount, totalCount);
    return { activeCount, totalCount };
  } catch {
    return null;
  }
}
