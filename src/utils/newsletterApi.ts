export interface WelcomeEmailDispatchResult {
  sent: boolean;
  alreadySent: boolean;
  configured: boolean;
  rateLimited: boolean;
  staticHost: boolean;
  provider?: string | null;
  error?: string;
}

export interface NewsletterServerStatus {
  configured: boolean;
  verified: boolean;
  senderEmail: string | null;
  provider?: string | null;
  runtime?: string | null;
  staticHost: boolean;
  hint?: string;
}

export async function dispatchWelcomeEmail(params: {
  email: string;
  testflightUrl: string;
  mode?: 'auto' | 'resend' | 'test';
  idToken?: string;
}): Promise<WelcomeEmailDispatchResult> {
  try {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (params.idToken) {
      headers.Authorization = `Bearer ${params.idToken}`;
    }

    const res = await fetch('/api/newsletter/welcome', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        email: params.email,
        testflightUrl: params.testflightUrl,
        mode: params.mode ?? 'auto',
      }),
    });

    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      return {
        sent: false,
        alreadySent: false,
        configured: false,
        rateLimited: false,
        staticHost: true,
        error: 'Cloudflare Worker email route is not deployed on this host yet.',
      };
    }

    const data = (await res.json()) as {
      sent?: boolean;
      alreadySent?: boolean;
      configured?: boolean;
      rateLimited?: boolean;
      provider?: string | null;
      error?: string;
    };

    return {
      sent: data.sent === true,
      alreadySent: data.alreadySent === true,
      configured: data.configured === true,
      rateLimited: data.rateLimited === true,
      staticHost: false,
      provider: typeof data.provider === 'string' ? data.provider : null,
      error: typeof data.error === 'string' ? data.error : undefined,
    };
  } catch {
    return {
      sent: false,
      alreadySent: false,
      configured: false,
      rateLimited: false,
      staticHost: true,
      error: 'Could not reach the Musica email worker.',
    };
  }
}

export async function fetchNewsletterServerStatus(
  verify = true
): Promise<NewsletterServerStatus> {
  try {
    const res = await fetch(`/api/newsletter/status${verify ? '?verify=1' : ''}`, {
      headers: { Accept: 'application/json' },
    });
    const contentType = res.headers.get('content-type') || '';
    if (!res.ok || !contentType.includes('application/json')) {
      return {
        configured: false,
        verified: false,
        senderEmail: null,
        provider: null,
        runtime: null,
        staticHost: true,
      };
    }

    const data = (await res.json()) as {
      configured?: boolean;
      verified?: boolean;
      senderEmail?: string | null;
      provider?: string | null;
      runtime?: string | null;
      hint?: string;
    };

    return {
      configured: data.configured === true,
      verified: verify ? data.verified === true : data.configured === true,
      senderEmail: typeof data.senderEmail === 'string' ? data.senderEmail : null,
      provider: typeof data.provider === 'string' ? data.provider : null,
      runtime: typeof data.runtime === 'string' ? data.runtime : null,
      staticHost: false,
      hint: typeof data.hint === 'string' ? data.hint : undefined,
    };
  } catch {
    return {
      configured: false,
      verified: false,
      senderEmail: null,
      provider: null,
      runtime: null,
      staticHost: true,
    };
  }
}

export interface NewsletterCampaignDispatchResult {
  delivered: number;
  failed: number;
  errors: string[];
  configured: boolean;
  unauthorized: boolean;
  staticHost: boolean;
  provider?: string | null;
  senderEmail?: string | null;
}

export async function dispatchNewsletterCampaign(params: {
  recipients: string[];
  subject: string;
  previewText: string;
  body: string;
  testflightUrl?: string;
  idToken: string;
}): Promise<NewsletterCampaignDispatchResult> {
  try {
    const res = await fetch('/api/newsletter/campaign', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${params.idToken}`,
      },
      body: JSON.stringify({
        recipients: params.recipients,
        subject: params.subject,
        previewText: params.previewText,
        body: params.body,
        testflightUrl: params.testflightUrl || undefined,
      }),
    });

    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      return {
        delivered: 0,
        failed: params.recipients.length,
        errors: ['Cloudflare Worker email route is not deployed on this host yet.'],
        configured: false,
        unauthorized: false,
        staticHost: true,
      };
    }

    const data = (await res.json()) as {
      delivered?: number;
      failed?: number;
      errors?: string[];
      error?: string;
      configured?: boolean;
      provider?: string | null;
      senderEmail?: string | null;
    };

    if (res.status === 401 || res.status === 403) {
      return {
        delivered: 0,
        failed: params.recipients.length,
        errors: [data.error || 'Admin authentication expired. Please sign in again.'],
        configured: true,
        unauthorized: true,
        staticHost: false,
      };
    }

    const errors: string[] = Array.isArray(data.errors)
      ? data.errors.filter((e): e is string => typeof e === 'string' && e.trim().length > 0)
      : [];
    if (typeof data.error === 'string' && data.error.trim() && !errors.includes(data.error.trim())) {
      errors.push(data.error.trim());
    }

    return {
      delivered: typeof data.delivered === 'number' ? data.delivered : 0,
      failed: typeof data.failed === 'number' ? data.failed : params.recipients.length,
      errors,
      configured: data.configured !== false,
      unauthorized: false,
      staticHost: false,
      provider: typeof data.provider === 'string' ? data.provider : null,
      senderEmail: typeof data.senderEmail === 'string' ? data.senderEmail : null,
    };
  } catch {
    return {
      delivered: 0,
      failed: params.recipients.length,
      errors: ['Could not reach the Musica email server right now.'],
      configured: false,
      unauthorized: false,
      staticHost: true,
    };
  }
}

