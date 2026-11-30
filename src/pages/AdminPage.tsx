import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  Download,
  Eye,
  EyeOff,
  History,
  Lock,
  LogOut,
  Mail,
  Plus,
  RefreshCw,
  Search,
  Send,
  Trash2,
  UserCheck,
  UserMinus,
  Users,
} from 'lucide-react';
import { NavigateFn } from '../types/navigation';
import { normalizeEmail, validateEmail } from '../utils/emailValidation';

interface AdminPageProps {
  onNavigate: NavigateFn;
}

interface AdminStatus {
  envConfigured: boolean;
  claimed: boolean;
  needsSetup: boolean;
  emailProviderConfigured: boolean;
  fromAddress: string;
}

interface Subscriber {
  id: string;
  email: string;
  status: 'active' | 'unsubscribed';
  source: 'newsletter-form' | 'admin-added';
  subscribedAt: string;
}

interface Campaign {
  id: string;
  subject: string;
  previewText: string;
  body: string;
  recipientCount: number;
  recipients: string[];
  status: 'sent' | 'saved_draft' | 'partial_failure';
  provider: 'resend' | 'local';
  sentAt: string;
  errorSummary?: string;
}

type AdminTab = 'subscribers' | 'compose' | 'history';
type StatusFilter = 'all' | 'active' | 'unsubscribed';

async function parseJsonSafe<T>(response: Response): Promise<T | null> {
  const contentType = response.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) return null;
  try {
    return (await response.json()) as T;
  } catch {
    return null;
  }
}

function escapeCsvCell(value: string): string {
  const trimmedStart = value.trimStart();
  const neutralized = /^[=+\-@\t\r]/.test(trimmedStart) ? `'${value}` : value;
  return `"${neutralized.replace(/"/g, '""')}"`;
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

export const AdminPage: React.FC<AdminPageProps> = ({ onNavigate }) => {
  // Admin Bearer token is kept strictly in React memory (never persisted to browser storage)
  const [token, setToken] = useState<string | null>(null);
  const [status, setStatus] = useState<AdminStatus | null>(null);
  const [statusLoading, setStatusLoading] = useState(true);
  const [statusError, setStatusError] = useState<string | null>(null);

  // Auth form state
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authSubmitting, setAuthSubmitting] = useState(false);

  // Dashboard state
  const [activeTab, setActiveTab] = useState<AdminTab>('subscribers');
  const [subscribers, setSubscribers] = useState<Subscriber[]>([]);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [dataLoading, setDataLoading] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);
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
  const [copiedBcc, setCopiedBcc] = useState(false);

  // Composer state
  const [targetMode, setTargetMode] = useState<'all-active' | 'selected'>('all-active');
  const [subject, setSubject] = useState('');
  const [previewText, setPreviewText] = useState('');
  const [body, setBody] = useState('');
  const [composerError, setComposerError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  const showToast = useCallback((kind: 'success' | 'info' | 'error', text: string) => {
    setToast({ kind, text });
  }, []);

  const fetchAdminStatus = useCallback(async () => {
    setStatusLoading(true);
    setStatusError(null);
    try {
      const response = await fetch('/api/admin/status');
      const data = await parseJsonSafe<AdminStatus & { error?: string }>(response);
      if (!response.ok || !data) {
        setStatusError(
          data?.error ||
            'Admin API is unavailable. Start the Express server (npm run dev) to manage subscribers.'
        );
        return;
      }
      setStatus(data);
    } catch {
      setStatusError(
        'Could not connect to the admin API. Ensure the backend server is running.'
      );
    } finally {
      setStatusLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchAdminStatus();
  }, [fetchAdminStatus]);

  const fetchDashboardData = useCallback(async (authToken: string) => {
    setDataLoading(true);
    setDataError(null);
    try {
      const response = await fetch('/api/admin/subscribers', {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      const data = await parseJsonSafe<{
        subscribers: Subscriber[];
        campaigns: Campaign[];
        emailProviderConfigured: boolean;
        fromAddress: string;
        error?: string;
      }>(response);

      if (response.status === 401) {
        setToken(null);
        setAuthError(data?.error || 'Your session expired. Please sign in again.');
        return;
      }

      if (!response.ok || !data) {
        setDataError(data?.error || 'Failed to load subscribers.');
        return;
      }

      setSubscribers(data.subscribers);
      setCampaigns(data.campaigns);
      setStatus((prev) =>
        prev
          ? {
              ...prev,
              emailProviderConfigured: data.emailProviderConfigured,
              fromAddress: data.fromAddress,
            }
          : prev
      );
    } catch {
      setDataError('Network error while loading newsletter data.');
    } finally {
      setDataLoading(false);
    }
  }, []);

  useEffect(() => {
    if (token) {
      void fetchDashboardData(token);
    }
  }, [token, fetchDashboardData]);

  // Keep selectedIds synced with still-existing subscribers
  useEffect(() => {
    const validSet = new Set(subscribers.map((s) => s.id));
    setSelectedIds((prev) => prev.filter((id) => validSet.has(id)));
  }, [subscribers]);

  const handleAuthSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setAuthError(null);

    if (!status) return;

    if (status.needsSetup) {
      if (password.length < 8) {
        setAuthError('Password must be at least 8 characters long.');
        return;
      }
      if (password !== confirmPassword) {
        setAuthError('Passwords do not match.');
        return;
      }
    } else if (!password) {
      setAuthError('Please enter your admin password.');
      return;
    }

    setAuthSubmitting(true);
    try {
      const endpoint = status.needsSetup ? '/api/admin/setup' : '/api/admin/login';
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });

      const data = await parseJsonSafe<{ token?: string; error?: string }>(response);
      if (!response.ok || !data?.token) {
        setAuthError(data?.error || 'Authentication failed. Please check your password.');
        return;
      }

      setToken(data.token);
      setPassword('');
      setConfirmPassword('');
      setStatus((prev) => (prev ? { ...prev, needsSetup: false, claimed: true } : prev));
    } catch {
      setAuthError('Unable to reach the authentication server.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleSignOut = async () => {
    const currentToken = token;
    setToken(null);
    setSubscribers([]);
    setCampaigns([]);
    setSelectedIds([]);
    setToast(null);
    if (currentToken) {
      try {
        await fetch('/api/admin/logout', {
          method: 'POST',
          headers: { Authorization: `Bearer ${currentToken}` },
        });
      } catch {
        // Ignore network errors on sign out
      }
    }
  };

  const activeSubscribers = useMemo(
    () => subscribers.filter((item) => item.status === 'active'),
    [subscribers]
  );

  const unsubscribedCount = subscribers.length - activeSubscribers.length;

  const filteredSubscribers = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return subscribers.filter((item) => {
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;
      if (query && !item.email.toLowerCase().includes(query)) return false;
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
    if (!token) return;

    const validationError = validateEmail(newEmail);
    if (validationError) {
      setNewEmailError(validationError);
      return;
    }

    setNewEmailError(null);
    setAddingEmail(true);
    try {
      const response = await fetch('/api/admin/subscribers', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ email: normalizeEmail(newEmail) }),
      });

      const data = await parseJsonSafe<{ subscriber?: Subscriber; error?: string }>(response);
      if (response.status === 401) {
        setToken(null);
        return;
      }
      if (!response.ok || !data?.subscriber) {
        setNewEmailError(data?.error || 'Could not add subscriber.');
        return;
      }

      setSubscribers((prev) => [data.subscriber!, ...prev]);
      setNewEmail('');
      showToast('success', `Added ${data.subscriber.email} to subscribers.`);
    } catch {
      setNewEmailError('Network error while adding subscriber.');
    } finally {
      setAddingEmail(false);
    }
  };

  const handleToggleSubscriberStatus = async (subscriber: Subscriber) => {
    if (!token) return;
    const nextStatus = subscriber.status === 'active' ? 'unsubscribed' : 'active';
    try {
      const response = await fetch(`/api/admin/subscribers/${encodeURIComponent(subscriber.id)}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status: nextStatus }),
      });
      const data = await parseJsonSafe<{ subscriber?: Subscriber; error?: string }>(response);
      if (response.status === 401) {
        setToken(null);
        return;
      }
      if (!response.ok || !data?.subscriber) {
        showToast('error', data?.error || 'Could not update subscriber status.');
        return;
      }
      setSubscribers((prev) =>
        prev.map((item) => (item.id === subscriber.id ? data.subscriber! : item))
      );
      showToast(
        'info',
        `${subscriber.email} marked as ${nextStatus === 'active' ? 'Active' : 'Unsubscribed'}.`
      );
    } catch {
      showToast('error', 'Network error while updating subscriber.');
    }
  };

  const handleDeleteSubscriber = async (subscriber: Subscriber) => {
    if (!token) return;
    try {
      const response = await fetch(`/api/admin/subscribers/${encodeURIComponent(subscriber.id)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (response.status === 401) {
        setToken(null);
        return;
      }
      if (!response.ok) {
        const data = await parseJsonSafe<{ error?: string }>(response);
        showToast('error', data?.error || 'Could not delete subscriber.');
        return;
      }
      setSubscribers((prev) => prev.filter((item) => item.id !== subscriber.id));
      setPendingDeleteId(null);
      showToast('info', `Removed ${subscriber.email} from the list.`);
    } catch {
      showToast('error', 'Network error while removing subscriber.');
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
      showToast('success', `Copied ${emails.length} recipient email${emails.length === 1 ? '' : 's'} for BCC.`);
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

  const handleSendCampaign = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!token) return;
    setComposerError(null);

    if (!subject.trim()) {
      setComposerError('Enter a subject line before sending.');
      return;
    }
    if (!body.trim()) {
      setComposerError('Write your newsletter message before sending.');
      return;
    }
    if (composerRecipients.length === 0) {
      setComposerError(
        targetMode === 'selected'
          ? 'No active subscribers are currently selected.'
          : 'There are no active subscribers to send to yet.'
      );
      return;
    }

    setSending(true);
    try {
      const response = await fetch('/api/admin/send', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          subject: subject.trim(),
          previewText: previewText.trim(),
          body: body.trim(),
          recipientIds:
            targetMode === 'selected' ? composerRecipients.map((item) => item.id) : undefined,
        }),
      });

      const data = await parseJsonSafe<{
        campaign?: Campaign;
        message?: string;
        error?: string;
      }>(response);

      if (response.status === 401) {
        setToken(null);
        return;
      }

      if (!response.ok || !data?.campaign) {
        setComposerError(data?.error || 'Could not process the newsletter campaign.');
        return;
      }

      setCampaigns((prev) => [data.campaign!, ...prev]);
      showToast(
        data.campaign.status === 'sent' ? 'success' : 'info',
        data.message || 'Campaign processed.'
      );
    } catch {
      setComposerError('Network error while contacting the send endpoint.');
    } finally {
      setSending(false);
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

  // ---------------------------------------------------------------------------
  // Unauthenticated View: Loading / Setup / Sign In
  // ---------------------------------------------------------------------------
  if (!token) {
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
              <span className="text-[#ffafd6]">Newsletter Admin</span>
            </p>
            <h1 className="text-3xl font-extrabold tracking-tight text-white [text-wrap:balance]">
              {status?.needsSetup ? 'Set up admin access' : 'Sign in to Newsletter Admin'}
            </h1>
            <p className="text-sm text-white/65 leading-relaxed">
              {status?.needsSetup
                ? 'Choose a password to lock your subscriber list and campaign console. You can also override it later with the ADMIN_PASSCODE environment variable.'
                : 'Enter your server admin password to view subscriber emails and send newsletter updates.'}
            </p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-white/[0.025] p-6 sm:p-8">
            {statusLoading ? (
              <div className="space-y-4 animate-pulse" aria-busy="true">
                <div className="h-4 w-32 rounded bg-white/10" />
                <div className="h-12 w-full rounded-xl bg-white/10" />
                <div className="h-12 w-full rounded-full bg-white/10" />
              </div>
            ) : statusError ? (
              <div className="space-y-4">
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-xl border border-rose-400/30 bg-rose-500/10 p-4 text-sm text-rose-200"
                >
                  <AlertCircle className="w-4 h-4 text-rose-300 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{statusError}</span>
                </div>
                <button
                  type="button"
                  onClick={() => void fetchAdminStatus()}
                  className="min-h-[44px] w-full inline-flex items-center justify-center gap-2 rounded-full border border-white/15 bg-white/[0.05] px-5 py-2.5 text-sm font-medium text-white hover:bg-white/10 transition cursor-pointer"
                >
                  <RefreshCw className="w-4 h-4" aria-hidden="true" />
                  Retry connection
                </button>
              </div>
            ) : (
              <form onSubmit={handleAuthSubmit} noValidate className="space-y-5">
                <div className="space-y-2">
                  <label
                    htmlFor="admin-password"
                    className="block text-xs font-medium text-white/80"
                  >
                    {status?.needsSetup ? 'Create admin password' : 'Admin password'}
                  </label>
                  <div className="relative">
                    <input
                      id="admin-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete={status?.needsSetup ? 'new-password' : 'current-password'}
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        if (authError) setAuthError(null);
                      }}
                      placeholder={status?.needsSetup ? 'At least 8 characters' : 'Enter password'}
                      className="min-h-[48px] w-full rounded-xl bg-white/[0.04] border border-white/15 pl-4 pr-11 py-3 text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-[#d2459a] focus:ring-2 focus:ring-[#d2459a]/30 transition-colors"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-2 top-1/2 -translate-y-1/2 w-9 h-9 rounded-lg inline-flex items-center justify-center text-white/55 hover:text-white transition-colors cursor-pointer"
                    >
                      {showPassword ? (
                        <EyeOff className="w-4 h-4" aria-hidden="true" />
                      ) : (
                        <Eye className="w-4 h-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </div>

                {status?.needsSetup && (
                  <div className="space-y-2">
                    <label
                      htmlFor="admin-password-confirm"
                      className="block text-xs font-medium text-white/80"
                    >
                      Confirm admin password
                    </label>
                    <input
                      id="admin-password-confirm"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      value={confirmPassword}
                      onChange={(e) => {
                        setConfirmPassword(e.target.value);
                        if (authError) setAuthError(null);
                      }}
                      placeholder="Re-enter password"
                      className="min-h-[48px] w-full rounded-xl bg-white/[0.04] border border-white/15 px-4 py-3 text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-[#d2459a] focus:ring-2 focus:ring-[#d2459a]/30 transition-colors"
                    />
                  </div>
                )}

                {authError && (
                  <div
                    role="alert"
                    className="flex items-start gap-2 rounded-xl border border-rose-400/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200"
                  >
                    <AlertCircle
                      className="w-4 h-4 text-rose-300 shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <span>{authError}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={authSubmitting}
                  className="min-h-[48px] w-full inline-flex items-center justify-center gap-2 bg-gradient-to-r from-[#d2459a] to-[#ff2d7a] text-white font-semibold px-6 py-3 rounded-full hover:opacity-95 shadow-lg shadow-[#d2459a]/25 transition active:scale-[0.99] text-sm whitespace-nowrap cursor-pointer disabled:opacity-60"
                >
                  <Lock className="w-4 h-4" aria-hidden="true" />
                  {authSubmitting
                    ? status?.needsSetup
                      ? 'Saving password…'
                      : 'Signing in…'
                    : status?.needsSetup
                    ? 'Claim Admin Access'
                    : 'Sign In'}
                </button>
              </form>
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
            <div className="flex items-center gap-2 text-xs text-white/55">
              <button
                type="button"
                onClick={() => onNavigate('/')}
                className="hover:text-white transition-colors cursor-pointer"
              >
                Musica
              </button>
              <span aria-hidden="true">/</span>
              <span className="text-[#ffafd6]">Newsletter Admin</span>
              <span aria-hidden="true">·</span>
              <span>
                {status?.emailProviderConfigured
                  ? `Resend live delivery (${status.fromAddress})`
                  : 'Local draft mode · Add RESEND_API_KEY for direct send'}
              </span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
              Newsletter Console
            </h1>
          </div>

          <div className="flex items-center gap-3 shrink-0">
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
          aria-label="Newsletter summary"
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
            <p className="text-xs text-white/55">Unsubscribed</p>
            <p className="text-2xl sm:text-3xl font-bold text-white/80 tabular-nums">
              {unsubscribedCount}
            </p>
          </div>
          <div className="p-5 sm:p-6 space-y-1">
            <p className="text-xs text-white/55">Campaigns Logged</p>
            <p className="text-2xl sm:text-3xl font-bold text-white tabular-nums">
              {campaigns.length}
            </p>
          </div>
        </section>

        {/* Primary Workspace Tabs + Refresh */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div
            role="tablist"
            aria-label="Admin sections"
            className="inline-flex items-center gap-1 p-1 rounded-xl border border-white/10 bg-white/[0.03]"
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
          </div>

          <button
            type="button"
            onClick={() => token && void fetchDashboardData(token)}
            disabled={dataLoading}
            className="min-h-[40px] inline-flex items-center gap-2 rounded-lg border border-white/10 bg-white/[0.03] px-3.5 py-2 text-xs font-medium text-white/75 hover:text-white hover:bg-white/[0.07] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${dataLoading ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            Refresh
          </button>
        </div>

        {dataError && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-rose-400/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200"
          >
            <AlertCircle className="w-4 h-4 text-rose-300 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{dataError}</span>
          </div>
        )}

        {/* =====================================================================
            TAB 1: SUBSCRIBERS
           ===================================================================== */}
        {activeTab === 'subscribers' && (
          <section className="space-y-5">
            {/* Toolbar: Search, Filter, Add Subscriber */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
              {/* Search & Filter */}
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
                      ? 'Emails submitted through the newsletter form on the home page appear here automatically, or you can add one above.'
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
                        <th className="py-3 px-4">Source</th>
                        <th className="py-3 px-4">Subscribed</th>
                        <th className="py-3 pl-4 pr-5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.07] text-sm">
                      {filteredSubscribers.map((item) => {
                        const isSelected = selectedIds.includes(item.id);
                        const isPendingDelete = pendingDeleteId === item.id;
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
                            <td className="py-3 px-4 text-xs text-white/55 whitespace-nowrap">
                              {item.source === 'newsletter-form' ? 'Home form' : 'Added manually'}
                            </td>
                            <td className="py-3 px-4 text-xs text-white/60 tabular-nums whitespace-nowrap">
                              {formatDateTime(item.subscribedAt)}
                            </td>
                            <td className="py-3 pl-4 pr-5 text-right whitespace-nowrap">
                              <div className="inline-flex items-center justify-end gap-2">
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
            TAB 2: COMPOSE & SEND
           ===================================================================== */}
        {activeTab === 'compose' && (
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Composer Form */}
            <form
              onSubmit={handleSendCampaign}
              noValidate
              className="lg:col-span-7 rounded-2xl border border-white/10 bg-white/[0.02] p-6 sm:p-8 space-y-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-white/10">
                <div>
                  <h2 className="text-lg font-bold text-white">Compose Newsletter</h2>
                  <p className="text-xs text-white/55 mt-0.5">
                    Sending from {status?.fromAddress || 'Musica <newsletter@musica.app>'}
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

              <div className="space-y-2">
                <label htmlFor="campaign-subject" className="block text-xs font-medium text-white/80">
                  Subject line
                </label>
                <input
                  id="campaign-subject"
                  type="text"
                  maxLength={200}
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
                <label htmlFor="campaign-preview" className="block text-xs font-medium text-white/80">
                  Preview text <span className="text-white/40 font-normal">(optional)</span>
                </label>
                <input
                  id="campaign-preview"
                  type="text"
                  maxLength={200}
                  value={previewText}
                  onChange={(e) => setPreviewText(e.target.value)}
                  placeholder="A quick summary shown in inbox previews…"
                  className="min-h-[46px] w-full rounded-xl bg-white/[0.04] border border-white/15 px-4 py-2.5 text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-[#d2459a] focus:ring-2 focus:ring-[#d2459a]/25 transition-colors"
                />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label htmlFor="campaign-body" className="block text-xs font-medium text-white/80">
                    Message
                  </label>
                  <span className="text-xs text-white/45 tabular-nums">
                    {body.length.toLocaleString()} / 20,000
                  </span>
                </div>
                <textarea
                  id="campaign-body"
                  rows={9}
                  maxLength={20000}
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

              {composerError && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-xl border border-rose-400/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200"
                >
                  <AlertCircle className="w-4 h-4 text-rose-300 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{composerError}</span>
                </div>
              )}

              {!status?.emailProviderConfigured && (
                <p className="text-xs text-white/55 leading-relaxed">
                  Direct sending uses Resend. Add{' '}
                  <code className="font-mono text-white/80">RESEND_API_KEY</code> and{' '}
                  <code className="font-mono text-white/80">NEWSLETTER_FROM_EMAIL</code> on the
                  server to dispatch directly, or use Open in Mail App / Copy BCC below right now.
                </p>
              )}

              <div className="pt-2 flex flex-wrap items-center gap-3">
                <button
                  type="submit"
                  disabled={sending || composerRecipients.length === 0}
                  className="min-h-[46px] inline-flex items-center justify-center gap-2 bg-gradient-to-r from-[#d2459a] to-[#ff2d7a] text-white font-semibold px-6 py-2.5 rounded-full hover:opacity-95 shadow-lg shadow-[#d2459a]/25 transition active:scale-[0.99] text-sm whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Send className="w-4 h-4" aria-hidden="true" />
                  {sending
                    ? 'Processing…'
                    : status?.emailProviderConfigured
                    ? `Send to ${composerRecipients.length} subscriber${
                        composerRecipients.length === 1 ? '' : 's'
                      }`
                    : `Save campaign (${composerRecipients.length} recipient${
                        composerRecipients.length === 1 ? '' : 's'
                      })`}
                </button>

                {composerRecipients.length > 0 && (
                  <>
                    <a
                      href={buildMailtoHref(composerRecipients.map((s) => s.email))}
                      className="min-h-[46px] inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.04] px-5 py-2.5 text-xs font-medium text-white hover:bg-white/10 transition-colors whitespace-nowrap shrink-0"
                    >
                      <Mail className="w-4 h-4" aria-hidden="true" />
                      Open in Mail App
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

            {/* Live Branded Email Preview (Safe React Rendering) */}
            <aside className="lg:col-span-5 rounded-2xl border border-white/10 bg-[#14050e] overflow-hidden">
              <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between text-xs text-white/55">
                <span>Email preview</span>
                <span className="tabular-nums">
                  {composerRecipients.length} recipient{composerRecipients.length === 1 ? '' : 's'}
                </span>
              </div>

              <div className="p-6 space-y-5">
                <div className="space-y-1.5 pb-4 border-b border-white/10">
                  <p className="text-xs font-semibold text-[#ffafd6]">Musica Newsletter</p>
                  <h3 className="text-xl font-extrabold tracking-tight text-white [text-wrap:balance]">
                    {subject.trim() || 'Your subject line will appear here'}
                  </h3>
                  {previewText.trim() && (
                    <p className="text-xs text-white/55">{previewText.trim()}</p>
                  )}
                </div>

                <div className="space-y-3.5 text-sm text-white/80 leading-relaxed min-h-[160px]">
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

                <div className="pt-4 border-t border-white/10 text-xs text-white/45 leading-relaxed">
                  You received this email because you subscribed to Musica updates. Reply to this
                  email anytime to unsubscribe.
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
                      <th className="py-3 px-4">Delivery</th>
                      <th className="py-3 px-4">Date</th>
                      <th className="py-3 pl-4 pr-5 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.07] text-sm">
                    {campaigns.map((campaign) => (
                      <tr key={campaign.id} className="hover:bg-white/[0.025] transition-colors">
                        <td className="py-3.5 pl-5 pr-4">
                          <p className="font-medium text-white">{campaign.subject}</p>
                          {campaign.errorSummary && (
                            <p className="text-xs text-rose-300 mt-0.5">{campaign.errorSummary}</p>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-right tabular-nums text-white/80">
                          {campaign.recipientCount}
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap text-xs">
                          {campaign.status === 'sent' ? (
                            <span className="inline-flex items-center gap-1.5 text-emerald-300 font-medium">
                              <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                              Sent via Resend
                            </span>
                          ) : campaign.status === 'partial_failure' ? (
                            <span className="inline-flex items-center gap-1.5 text-amber-300 font-medium">
                              <AlertCircle className="w-3.5 h-3.5" aria-hidden="true" />
                              Partial delivery
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 text-white/60 font-medium">
                              <Mail className="w-3.5 h-3.5" aria-hidden="true" />
                              Saved locally
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-xs text-white/60 tabular-nums whitespace-nowrap">
                          {formatDateTime(campaign.sentAt)}
                        </td>
                        <td className="py-3.5 pl-4 pr-5 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => handleLoadCampaignIntoComposer(campaign)}
                            className="px-3 py-1.5 rounded-lg text-xs font-medium text-white/75 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                          >
                            Load in composer
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}
      </div>
    </main>
  );
};
