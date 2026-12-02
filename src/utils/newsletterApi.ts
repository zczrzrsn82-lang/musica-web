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
