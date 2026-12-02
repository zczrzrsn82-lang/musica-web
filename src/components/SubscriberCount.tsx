import React, { useEffect, useRef, useState } from 'react';
import { doc, onSnapshot } from 'firebase/firestore';
import { useFirebase } from '../context/FirebaseContext';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  NEWSLETTER_STATS_COLLECTION,
  NEWSLETTER_STATS_DOC_ID,
  NEWSLETTER_STATS_PATH,
  reconcileSubscriberStatsFromCollection,
} from '../utils/subscriberStats';

interface SubscriberCountProps {
  variant?: 'hero' | 'newsletter';
  className?: string;
}

const numberFormatter = new Intl.NumberFormat('en-IE');

export const SubscriberCount: React.FC<SubscriberCountProps> = ({
  variant = 'hero',
  className = '',
}) => {
  const { authReady, isAdmin } = useFirebase();
  const [activeCount, setActiveCount] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const reconciledRef = useRef(false);

  // Subscribe to the public non-PII aggregate stats document in Firestore
  useEffect(() => {
    const statsRef = doc(db, NEWSLETTER_STATS_COLLECTION, NEWSLETTER_STATS_DOC_ID);

    const unsubscribe = onSnapshot(
      statsRef,
      (snapshot) => {
        setHasError(false);
        if (snapshot.exists()) {
          const data = snapshot.data();
          const rawActive =
            typeof data?.activeCount === 'number' && Number.isFinite(data.activeCount)
              ? Math.max(0, Math.floor(data.activeCount))
              : 0;
          setActiveCount(rawActive);
        } else {
          setActiveCount(0);
        }
        setLoading(false);
      },
      (err) => {
        try {
          handleFirestoreError(err, OperationType.GET, NEWSLETTER_STATS_PATH);
        } catch {
          // Keep the landing page resilient if Firestore is temporarily unreachable
        }
        setHasError(true);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);

  // If a verified admin views the landing page, quietly reconcile the public counter
  // against the authoritative /newsletterSubscribers collection once per session.
  useEffect(() => {
    if (!authReady || !isAdmin || reconciledRef.current) return;
    reconciledRef.current = true;
    void reconcileSubscriberStatsFromCollection();
  }, [authReady, isAdmin]);

  if (variant === 'newsletter') {
    return (
      <div
        aria-live="polite"
        className={`pt-5 border-t border-white/10 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1.5 ${className}`}
      >
        <div className="flex items-baseline gap-2.5">
          {loading ? (
            <span
              aria-label="Loading subscriber count"
              className="inline-block w-14 h-7 rounded-md bg-white/10 animate-pulse motion-reduce:animate-none align-middle"
            />
          ) : hasError ? (
            <span className="text-sm font-medium text-white/60">
              Subscriber count unavailable
            </span>
          ) : (
            <>
              <span className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white tabular-nums">
                {numberFormatter.format(activeCount ?? 0)}
              </span>
              <span className="text-xs sm:text-sm font-medium text-white/75">
                {activeCount === 1 ? 'newsletter subscriber' : 'newsletter subscribers'}
              </span>
            </>
          )}
        </div>
        {!loading && !hasError && (
          <span className="text-xs text-white/50">
            Active readers on Musica Dispatch
          </span>
        )}
      </div>
    );
  }

  return (
    <div
      aria-live="polite"
      className={`mt-7 flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-xs sm:text-sm text-white/65 ${className}`}
    >
      {loading ? (
        <span
          aria-label="Loading subscriber count"
          className="inline-block w-52 h-4 rounded bg-white/10 animate-pulse motion-reduce:animate-none"
        />
      ) : hasError ? (
        <>
          <span>Musica Newsletter</span>
          <span aria-hidden="true" className="text-white/30">
            ·
          </span>
          <span>iOS 18+ TestFlight waitlist</span>
        </>
      ) : activeCount && activeCount > 0 ? (
        <>
          <span>
            <strong className="font-semibold text-white tabular-nums">
              {numberFormatter.format(activeCount)}
            </strong>{' '}
            {activeCount === 1 ? 'subscriber' : 'subscribers'} on the newsletter
          </span>
          <span aria-hidden="true" className="text-white/30">
            ·
          </span>
          <span>iOS 18+ TestFlight &amp; Cork studio dispatches</span>
        </>
      ) : (
        <>
          <span>Be among the first on the Musica newsletter</span>
          <span aria-hidden="true" className="text-white/30">
            ·
          </span>
          <span>iOS 18+ TestFlight &amp; Cork studio dispatches</span>
        </>
      )}
    </div>
  );
};
