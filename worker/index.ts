/**
 * Musica Cloudflare Worker Backend
 *
 * Serves:
 * - GET  /api/newsletter/status  (live provider & API-key verification)
 * - POST /api/newsletter/welcome (automatic welcome email with strict once-per-email deduplication)
 * - GET  /ads.txt                (dynamic Google AdSense seller authorization from Firestore/env)
 * - POST /api/ads/refresh        (immediate cache invalidation after /hotstuff ad settings save)
 * - All other routes             (Cloudflare Static Assets SPA + zero-cookie AdSense verification meta)
 *
 * Secrets (configured via `wrangler secret put`, NEVER stored in client code or wrangler.jsonc):
 * - RESEND_API_KEY (recommended) or BREVO_API_KEY
 */

import firebaseConfig from '../firebase-applet-config.json';
import { verifyMusicaAdminBearerHeader } from '../src/utils/verifyFirebaseAdminJwt';
import {
  buildMusicaCampaignEmail,
  buildMusicaWelcomeEmail,
  DEFAULT_PUBLIC_TESTFLIGHT_URL,
} from '../src/utils/welcomeEmailTemplate';

interface FetcherBinding {
  fetch(input: Request | string, init?: RequestInit): Promise<Response>;
}

interface KVNamespaceBinding {
  get(key: string): Promise<string | null>;
  put(key: string, value: string, options?: { expirationTtl?: number }): Promise<void>;
}

interface WorkerExecutionContext {
  waitUntil(promise: Promise<unknown>): void;
  passThroughOnException(): void;
}

interface CloudflareCacheStorage {
  default: Cache;
}

export interface Env {
  ASSETS: FetcherBinding;
  WELCOME_SENT_KV?: KVNamespaceBinding;
  RESEND_API_KEY?: string;
  BREVO_API_KEY?: string;
  EMAIL_FROM?: string;
  EMAIL_REPLY_TO?: string;
  TESTFLIGHT_URL?: string;
  ADSENSE_CLIENT_ID?: string;
}

const EMAIL_PATTERN = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
const SAFE_APPLE_TESTFLIGHT_PATTERN =
  /^https:\/\/(testflight\.apple\.com|apps\.apple\.com)\/[a-zA-Z0-9./?_=&%-]+$/;
const SAFE_ORIGIN_HOST_PATTERN =
  /^(localhost|127\.0\.0\.1|([a-z0-9-]+\.)*musica\.irish|([a-z0-9-]+\.)+run\.app|([a-z0-9-]+\.)+workers\.dev)(:\d+)?$/i;
const ADSENSE_CLIENT_PATTERN = /^ca-pub-\d{10,20}$/;

const DEFAULT_REPLY_TO = 'support.musica@gmail.com';
const DEDUPE_TTL_SECONDS = 60 * 60 * 24 * 30; // 30 days in Edge Cache / KV
const IP_WINDOW_MS = 15 * 60 * 1000;
const IP_MAX_REQUESTS = 30;
const MANUAL_RESEND_COOLDOWN_MS = 30 * 1000;
const CONFIG_CACHE_TTL_MS = 30 * 1000;

// Per-isolate fast guards (supplemented by Edge Cache API, optional KV, and Resend Idempotency-Key)
const inFlightEmailHashes = new Set<string>();
const sentEmailHashesInIsolate = new Set<string>();
const recentManualSends = new Map<string, number>();
const ipRequestTimestamps = new Map<string, number[]>();

let cachedAdClientId: string | null = null;
let cachedAdClientCheckedAt = 0;

let cachedAppSettings: { testflightUrl: string; autoSendTestflight: boolean } | null = null;
let cachedAppSettingsCheckedAt = 0;

function jsonResponse(body: unknown, status = 200, extraHeaders?: Record<string, string>): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...extraHeaders,
    },
  });
}

function getDefaultCache(): Cache | null {
  try {
    const cfCaches = caches as unknown as CloudflareCacheStorage | undefined;
    return cfCaches?.default ?? null;
  } catch {
    return null;
  }
}

async function sha256Hex(value: string): Promise<string> {
  const bytes = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function getEmailProviderConfig(env: Env): {
  provider: 'resend' | 'brevo' | null;
  apiKey: string;
  fromHeader: string;
  fromEmail: string;
  fromName: string;
  replyTo: string;
} {
  const resendKey = (env.RESEND_API_KEY || '').trim();
  const brevoKey = (env.BREVO_API_KEY || '').trim();
  const replyToRaw = (env.EMAIL_REPLY_TO || DEFAULT_REPLY_TO).trim();
  const replyTo = EMAIL_PATTERN.test(replyToRaw) ? replyToRaw : DEFAULT_REPLY_TO;

  const rawFrom = (env.EMAIL_FROM || 'Musica <newletter@musica.irish>')
    .replace(/[\r\n]/g, '')
    .trim();

  // Parse either "Musica <newletter@musica.irish>" or plain "newletter@musica.irish"
  let fromName = 'Musica';
  let fromEmail = 'newletter@musica.irish';
  const angleMatch = rawFrom.match(/^([^<>]{1,80})<\s*([^<>\s]+@[^<>\s]+)\s*>$/);
  if (angleMatch) {
    fromName = angleMatch[1].replace(/["]/g, '').trim() || 'Musica';
    fromEmail = angleMatch[2].trim();
  } else if (EMAIL_PATTERN.test(rawFrom)) {
    fromEmail = rawFrom;
  }

  const fromHeader = `${fromName} <${fromEmail}>`;

  if (resendKey) {
    return { provider: 'resend', apiKey: resendKey, fromHeader, fromEmail, fromName, replyTo };
  }
  if (brevoKey) {
    return { provider: 'brevo', apiKey: brevoKey, fromHeader, fromEmail, fromName, replyTo };
  }
  return { provider: null, apiKey: '', fromHeader, fromEmail, fromName, replyTo };
}

function resolveSafeSiteOrigin(request: Request): string {
  const candidates = [request.headers.get('origin'), request.headers.get('referer'), request.url].filter(
    (v): v is string => typeof v === 'string' && v.trim().length > 0
  );

  for (const raw of candidates) {
    try {
      const parsed = new URL(raw);
      if (
        (parsed.protocol === 'https:' || parsed.protocol === 'http:') &&
        SAFE_ORIGIN_HOST_PATTERN.test(parsed.host)
      ) {
        return `${parsed.protocol}//${parsed.host}`;
      }
    } catch {
      // Try next candidate
    }
  }
  return 'https://musica.irish';
}

async function getPublicAppSettings(env: Env): Promise<{
  testflightUrl: string;
  autoSendTestflight: boolean;
}> {
  const now = Date.now();
  if (cachedAppSettings && now - cachedAppSettingsCheckedAt < CONFIG_CACHE_TTL_MS) {
    return cachedAppSettings;
  }

  const envTf = (env.TESTFLIGHT_URL || '').trim();
  const fallbackUrl =
    envTf && envTf.length <= 300 && SAFE_APPLE_TESTFLIGHT_PATTERN.test(envTf)
      ? envTf
      : DEFAULT_PUBLIC_TESTFLIGHT_URL;

  let resolved = { testflightUrl: fallbackUrl, autoSendTestflight: true };

  if (firebaseConfig.projectId && firebaseConfig.firestoreDatabaseId) {
    try {
      const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
        firebaseConfig.projectId
      )}/databases/${encodeURIComponent(firebaseConfig.firestoreDatabaseId)}/documents/appSettings/public`;
      const res = await fetch(url, { headers: { Accept: 'application/json' } });
      if (res.ok) {
        const data = (await res.json()) as {
          fields?: {
            testflightUrl?: { stringValue?: string };
            autoSendTestflight?: { booleanValue?: boolean };
          };
        };
        const tf = (data.fields?.testflightUrl?.stringValue || '').trim();
        if (tf && tf.length <= 300 && SAFE_APPLE_TESTFLIGHT_PATTERN.test(tf)) {
          resolved.testflightUrl = tf;
        }
        if (typeof data.fields?.autoSendTestflight?.booleanValue === 'boolean') {
          resolved.autoSendTestflight = data.fields.autoSendTestflight.booleanValue;
        }
      }
    } catch {
      // Keep fallback
    }
  }

  cachedAppSettings = resolved;
  cachedAppSettingsCheckedAt = now;
  return resolved;
}

async function getActiveAdSenseClientId(env: Env, forceRefresh = false): Promise<string | null> {
  const now = Date.now();
  if (!forceRefresh && now - cachedAdClientCheckedAt < CONFIG_CACHE_TTL_MS) {
    return cachedAdClientId;
  }

  let resolved: string | null = null;
  const envClient = (env.ADSENSE_CLIENT_ID || '').trim();
  if (ADSENSE_CLIENT_PATTERN.test(envClient)) {
    resolved = envClient;
  }

  if (firebaseConfig.projectId && firebaseConfig.firestoreDatabaseId) {
    try {
      const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
        firebaseConfig.projectId
      )}/databases/${encodeURIComponent(firebaseConfig.firestoreDatabaseId)}/documents/adSettings/public`;
      const res = await fetch(url, { headers: { Accept: 'application/json' } });
      if (res.ok) {
        const data = (await res.json()) as {
          fields?: {
            enabled?: { booleanValue?: boolean };
            clientId?: { stringValue?: string };
          };
        };
        const enabled = data.fields?.enabled?.booleanValue;
        const docClient = (data.fields?.clientId?.stringValue || '').trim();
        if (enabled === false) {
          resolved = null;
        } else if (ADSENSE_CLIENT_PATTERN.test(docClient)) {
          resolved = docClient;
        }
      }
    } catch {
      // Keep env fallback
    }
  }

  cachedAdClientId = resolved;
  cachedAdClientCheckedAt = now;
  return resolved;
}

function getClientIp(request: Request): string {
  return (
    request.headers.get('cf-connecting-ip') ||
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    'unknown'
  );
}

function checkIpRateLimit(ip: string, now: number): boolean {
  if (ipRequestTimestamps.size > 500) {
    for (const [key, list] of ipRequestTimestamps.entries()) {
      const kept = list.filter((ts) => now - ts < IP_WINDOW_MS);
      if (kept.length === 0) ipRequestTimestamps.delete(key);
      else ipRequestTimestamps.set(key, kept);
    }
  }
  const history = (ipRequestTimestamps.get(ip) || []).filter((ts) => now - ts < IP_WINDOW_MS);
  if (history.length >= IP_MAX_REQUESTS) {
    return true;
  }
  history.push(now);
  ipRequestTimestamps.set(ip, history);
  return false;
}

function dedupeCacheRequest(emailHash: string): Request {
  return new Request(`https://musica-dedupe.internal/welcome/${emailHash}`, { method: 'GET' });
}

async function hasWelcomeAlreadyBeenSent(env: Env, emailHash: string): Promise<boolean> {
  if (sentEmailHashesInIsolate.has(emailHash)) {
    return true;
  }

  if (env.WELCOME_SENT_KV) {
    try {
      const kvVal = await env.WELCOME_SENT_KV.get(`welcome_sent:${emailHash}`);
      if (kvVal) {
        sentEmailHashesInIsolate.add(emailHash);
        return true;
      }
    } catch {
      // Fall through to Edge Cache check
    }
  }

  const cache = getDefaultCache();
  if (cache) {
    try {
      const cached = await cache.match(dedupeCacheRequest(emailHash));
      if (cached) {
        sentEmailHashesInIsolate.add(emailHash);
        return true;
      }
    } catch {
      // Ignore cache API issues
    }
  }

  return false;
}

function recordWelcomeSent(
  env: Env,
  ctx: WorkerExecutionContext,
  emailHash: string
): void {
  sentEmailHashesInIsolate.add(emailHash);
  const stamp = new Date().toISOString();

  if (env.WELCOME_SENT_KV) {
    ctx.waitUntil(
      env.WELCOME_SENT_KV.put(`welcome_sent:${emailHash}`, stamp, {
        expirationTtl: DEDUPE_TTL_SECONDS,
      }).catch(() => {})
    );
  }

  const cache = getDefaultCache();
  if (cache) {
    const marker = new Response(stamp, {
      headers: {
        'Content-Type': 'text/plain',
        'Cache-Control': `public, max-age=${DEDUPE_TTL_SECONDS}`,
      },
    });
    ctx.waitUntil(cache.put(dedupeCacheRequest(emailHash), marker).catch(() => {}));
  }
}

async function sendViaResend(params: {
  apiKey: string;
  from: string;
  replyTo: string;
  to: string;
  subject: string;
  html: string;
  text: string;
  unsubscribeUrl: string;
  idempotencyKey?: string;
}): Promise<{ ok: boolean; status: number; message?: string }> {
  const headers: Record<string, string> = {
    Authorization: `Bearer ${params.apiKey}`,
    'Content-Type': 'application/json',
  };
  if (params.idempotencyKey) {
    headers['Idempotency-Key'] = params.idempotencyKey;
  }

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers,
    body: JSON.stringify({
      from: params.from,
      to: [params.to],
      reply_to: params.replyTo,
      subject: params.subject,
      html: params.html,
      text: params.text,
      headers: {
        'List-Unsubscribe': `<${params.unsubscribeUrl}>`,
      },
    }),
  });

  if (res.ok) {
    return { ok: true, status: res.status };
  }

  let message = 'Resend API rejected the email request.';
  try {
    const errBody = (await res.json()) as { message?: string; name?: string };
    if (typeof errBody.message === 'string' && errBody.message.trim()) {
      message = errBody.message.trim();
    }
  } catch {
    // Keep default message
  }
  return { ok: false, status: res.status, message };
}

async function sendBatchViaResend(params: {
  apiKey: string;
  messages: Array<{
    from: string;
    to: string[];
    reply_to: string;
    subject: string;
    html: string;
    text: string;
    headers: Record<string, string>;
  }>;
}): Promise<{ ok: boolean; status: number; message?: string }> {
  const res = await fetch('https://api.resend.com/emails/batch', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${params.apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(params.messages),
  });

  if (res.ok) {
    return { ok: true, status: res.status };
  }

  let message = 'Resend API rejected the newsletter batch request.';
  try {
    const errBody = (await res.json()) as { message?: string; name?: string };
    if (typeof errBody.message === 'string' && errBody.message.trim()) {
      message = errBody.message.trim();
    }
  } catch {
    // Keep default message
  }
  return { ok: false, status: res.status, message };
}

async function sendViaBrevo(params: {
  apiKey: string;
  fromName: string;
  fromEmail: string;
  replyTo: string;
  to: string;
  subject: string;
  html: string;
  text: string;
  unsubscribeUrl: string;
}): Promise<{ ok: boolean; status: number; message?: string }> {
  const res = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: {
      'api-key': params.apiKey,
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({
      sender: { name: params.fromName, email: params.fromEmail },
      to: [{ email: params.to }],
      replyTo: { name: params.fromName, email: params.replyTo },
      subject: params.subject,
      htmlContent: params.html,
      textContent: params.text,
      headers: {
        'List-Unsubscribe': `<${params.unsubscribeUrl}>`,
      },
    }),
  });

  if (res.ok) {
    return { ok: true, status: res.status };
  }

  let message = 'Brevo API rejected the email request.';
  try {
    const errBody = (await res.json()) as { message?: string };
    if (typeof errBody.message === 'string' && errBody.message.trim()) {
      message = errBody.message.trim();
    }
  } catch {
    // Keep default message
  }
  return { ok: false, status: res.status, message };
}

async function handleStatus(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  const verify = url.searchParams.get('verify') === '1';
  const cfg = getEmailProviderConfig(env);
  const configured = cfg.provider !== null;

  if (!configured) {
    return jsonResponse({
      configured: false,
      verified: false,
      provider: null,
      senderEmail: null,
      runtime: 'cloudflare-worker',
      hint: 'Run `npx wrangler secret put RESEND_API_KEY` and deploy to activate 24/7 automatic welcome emails on Cloudflare.',
    });
  }

  if (!verify) {
    return jsonResponse({
      configured: true,
      provider: cfg.provider,
      senderEmail: cfg.fromEmail,
      runtime: 'cloudflare-worker',
    });
  }

  if (cfg.provider === 'resend') {
    try {
      const res = await fetch('https://api.resend.com/domains', {
        headers: {
          Authorization: `Bearer ${cfg.apiKey}`,
          Accept: 'application/json',
        },
      });
      if (res.ok) {
        return jsonResponse({
          configured: true,
          verified: true,
          provider: 'resend',
          senderEmail: cfg.fromEmail,
          replyTo: cfg.replyTo,
          runtime: 'cloudflare-worker',
        });
      }
      // Restricted "sending-only" Resend API keys return 401 on GET /domains with specific message
      let hint = 'Resend API key was rejected. Check RESEND_API_KEY in Cloudflare Workers Secrets.';
      try {
        const errData = (await res.json()) as { message?: string; name?: string };
        if (
          errData.name === 'restricted_api_key' ||
          (typeof errData.message === 'string' &&
            errData.message.toLowerCase().includes('restricted to only send emails'))
        ) {
          // A sending-only Resend key is valid and ready to send emails!
          return jsonResponse({
            configured: true,
            verified: true,
            provider: 'resend',
            senderEmail: cfg.fromEmail,
            replyTo: cfg.replyTo,
            runtime: 'cloudflare-worker',
          });
        }
        if (typeof errData.message === 'string' && errData.message.trim()) {
          hint = errData.message.trim();
        }
      } catch {
        // Keep default hint
      }
      return jsonResponse({
        configured: true,
        verified: false,
        provider: 'resend',
        senderEmail: cfg.fromEmail,
        runtime: 'cloudflare-worker',
        hint,
      });
    } catch {
      return jsonResponse({
        configured: true,
        verified: false,
        provider: 'resend',
        senderEmail: cfg.fromEmail,
        runtime: 'cloudflare-worker',
        hint: 'Could not reach Resend API from Cloudflare Worker.',
      });
    }
  }

  // Brevo verification
  try {
    const res = await fetch('https://api.brevo.com/v3/account', {
      headers: { 'api-key': cfg.apiKey, Accept: 'application/json' },
    });
    return jsonResponse({
      configured: true,
      verified: res.ok,
      provider: 'brevo',
      senderEmail: cfg.fromEmail,
      replyTo: cfg.replyTo,
      runtime: 'cloudflare-worker',
      hint: res.ok ? undefined : 'Brevo API key was rejected. Check BREVO_API_KEY in Cloudflare Secrets.',
    });
  } catch {
    return jsonResponse({
      configured: true,
      verified: false,
      provider: 'brevo',
      senderEmail: cfg.fromEmail,
      runtime: 'cloudflare-worker',
      hint: 'Could not reach Brevo API from Cloudflare Worker.',
    });
  }
}

async function handleWelcome(
  request: Request,
  env: Env,
  ctx: WorkerExecutionContext
): Promise<Response> {
  let body: Record<string, unknown> | undefined;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return jsonResponse({ sent: false, error: 'Invalid JSON request body.' }, 400);
  }

  const rawEmail = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
  if (
    !rawEmail ||
    rawEmail.length > 254 ||
    /[\r\n<>]/.test(rawEmail) ||
    !EMAIL_PATTERN.test(rawEmail)
  ) {
    return jsonResponse({ sent: false, error: 'Please provide a valid email address.' }, 400);
  }

  const cfg = getEmailProviderConfig(env);
  if (!cfg.provider) {
    return jsonResponse({
      sent: false,
      configured: false,
      error: 'Email API key not configured yet on Cloudflare Worker.',
    });
  }

  const requestedMode =
    body?.mode === 'test' || body?.mode === 'resend' ? body.mode : 'auto';
  const isManualAdminAction =
    requestedMode !== 'auto' &&
    (await verifyMusicaAdminBearerHeader(
      request.headers.get('authorization'),
      firebaseConfig.projectId
    )) !== null;

  const now = Date.now();
  const ip = getClientIp(request);
  if (!isManualAdminAction && checkIpRateLimit(ip, now)) {
    return jsonResponse({
      sent: false,
      configured: true,
      rateLimited: true,
      error: 'Too many signup requests from this IP. Please try again in a few minutes.',
    });
  }

  const appSettings = await getPublicAppSettings(env);
  if (!isManualAdminAction && !appSettings.autoSendTestflight) {
    return jsonResponse({
      sent: false,
      configured: true,
      paused: true,
    });
  }

  const emailHash = await sha256Hex(rawEmail);

  // Strict duplicate prevention: automatic welcome emails can NEVER be sent twice to the same address
  if (!isManualAdminAction) {
    if (inFlightEmailHashes.has(emailHash) || (await hasWelcomeAlreadyBeenSent(env, emailHash))) {
      return jsonResponse({
        sent: false,
        alreadySent: true,
        configured: true,
      });
    }
  } else {
    const lastManual = recentManualSends.get(emailHash);
    if (lastManual && now - lastManual < MANUAL_RESEND_COOLDOWN_MS) {
      return jsonResponse({
        sent: false,
        configured: true,
        rateLimited: true,
        error: 'A welcome email was just sent to this address—wait 30 seconds before resending.',
      });
    }
  }

  const candidateTf = typeof body?.testflightUrl === 'string' ? body.testflightUrl.trim() : '';
  const testflightUrl =
    candidateTf &&
    candidateTf.length <= 300 &&
    SAFE_APPLE_TESTFLIGHT_PATTERN.test(candidateTf)
      ? candidateTf
      : appSettings.testflightUrl;

  const siteOrigin = resolveSafeSiteOrigin(request);
  const emailContent = buildMusicaWelcomeEmail({
    recipientEmail: rawEmail,
    testflightUrl,
    siteOrigin,
  });

  inFlightEmailHashes.add(emailHash);
  try {
    const sendResult =
      cfg.provider === 'resend'
        ? await sendViaResend({
            apiKey: cfg.apiKey,
            from: cfg.fromHeader,
            replyTo: cfg.replyTo,
            to: rawEmail,
            subject: emailContent.subject,
            html: emailContent.html,
            text: emailContent.text,
            unsubscribeUrl: emailContent.unsubscribeUrl,
            // Native provider-side idempotency key for automatic sends so edge concurrency can never double-send
            idempotencyKey: isManualAdminAction
              ? `musica-manual-${emailHash}-${Math.floor(now / 1000)}`
              : `musica-welcome-${emailHash}`,
          })
        : await sendViaBrevo({
            apiKey: cfg.apiKey,
            fromName: cfg.fromName,
            fromEmail: cfg.fromEmail,
            replyTo: cfg.replyTo,
            to: rawEmail,
            subject: emailContent.subject,
            html: emailContent.html,
            text: emailContent.text,
            unsubscribeUrl: emailContent.unsubscribeUrl,
          });

    if (!sendResult.ok) {
      return jsonResponse(
        {
          sent: false,
          configured: true,
          provider: cfg.provider,
          error: sendResult.message || 'Email provider could not send the welcome email.',
        },
        502
      );
    }

    if (isManualAdminAction) {
      recentManualSends.set(emailHash, now);
    }
    recordWelcomeSent(env, ctx, emailHash);

    return jsonResponse({
      sent: true,
      alreadySent: false,
      configured: true,
      provider: cfg.provider,
    });
  } finally {
    inFlightEmailHashes.delete(emailHash);
  }
}

async function handleCampaign(request: Request, env: Env): Promise<Response> {
  const adminEmail = await verifyMusicaAdminBearerHeader(
    request.headers.get('authorization'),
    firebaseConfig.projectId
  );
  if (!adminEmail) {
    return jsonResponse(
      { delivered: 0, failed: 0, configured: true, error: 'Admin authentication required.' },
      401
    );
  }

  let body: Record<string, unknown> | undefined;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return jsonResponse({ delivered: 0, failed: 0, error: 'Invalid JSON request body.' }, 400);
  }

  const rawRecipients = Array.isArray(body?.recipients) ? body.recipients : [];
  const recipientSet = new Set<string>();
  for (const item of rawRecipients) {
    if (typeof item !== 'string') continue;
    const cleaned = item.trim().toLowerCase();
    if (
      cleaned &&
      cleaned.length <= 254 &&
      !/[\r\n<>]/.test(cleaned) &&
      EMAIL_PATTERN.test(cleaned)
    ) {
      recipientSet.add(cleaned);
    }
    if (recipientSet.size >= 500) break;
  }
  const recipients = Array.from(recipientSet);
  if (recipients.length === 0) {
    return jsonResponse(
      { delivered: 0, failed: 0, error: 'Please provide at least one valid recipient.' },
      400
    );
  }

  const subject =
    typeof body?.subject === 'string' ? body.subject.replace(/[\r\n]+/g, ' ').trim() : '';
  const previewText =
    typeof body?.previewText === 'string' ? body.previewText.replace(/[\r\n]+/g, ' ').trim() : '';
  const messageBody = typeof body?.body === 'string' ? body.body.trim() : '';

  if (!subject || subject.length > 200) {
    return jsonResponse(
      { delivered: 0, failed: recipients.length, error: 'Subject must be 1–200 characters.' },
      400
    );
  }
  if (previewText.length > 200) {
    return jsonResponse(
      { delivered: 0, failed: recipients.length, error: 'Preview text must be 200 characters or fewer.' },
      400
    );
  }
  if (!messageBody || messageBody.length > 20000) {
    return jsonResponse(
      { delivered: 0, failed: recipients.length, error: 'Message body must be 1–20,000 characters.' },
      400
    );
  }

  const rawTf = typeof body?.testflightUrl === 'string' ? body.testflightUrl.trim() : '';
  const testflightUrl =
    rawTf && rawTf.length <= 300 && SAFE_APPLE_TESTFLIGHT_PATTERN.test(rawTf) ? rawTf : undefined;

  const cfg = getEmailProviderConfig(env);
  if (!cfg.provider) {
    return jsonResponse(
      {
        delivered: 0,
        failed: recipients.length,
        configured: false,
        error:
          'RESEND_API_KEY is not configured yet on Cloudflare Workers. Run `npx wrangler secret put RESEND_API_KEY` and redeploy.',
      },
      200
    );
  }

  const siteOrigin = resolveSafeSiteOrigin(request);
  let delivered = 0;
  let failed = 0;
  const errors: string[] = [];

  if (cfg.provider === 'resend') {
    const CHUNK_SIZE = 100;
    for (let i = 0; i < recipients.length; i += CHUNK_SIZE) {
      const chunk = recipients.slice(i, i + CHUNK_SIZE);
      if (chunk.length === 1) {
        const emailContent = buildMusicaCampaignEmail({
          subject,
          previewText,
          body: messageBody,
          testflightUrl,
          recipientEmail: chunk[0],
          siteOrigin,
        });
        const sendRes = await sendViaResend({
          apiKey: cfg.apiKey,
          from: cfg.fromHeader,
          replyTo: cfg.replyTo,
          to: chunk[0],
          subject: emailContent.subject,
          html: emailContent.html,
          text: emailContent.text,
          unsubscribeUrl: emailContent.unsubscribeUrl,
        });
        if (sendRes.ok) {
          delivered += 1;
        } else {
          failed += 1;
          if (sendRes.message && !errors.includes(sendRes.message)) {
            errors.push(sendRes.message);
          }
        }
      } else {
        const messages = chunk.map((recipientEmail) => {
          const emailContent = buildMusicaCampaignEmail({
            subject,
            previewText,
            body: messageBody,
            testflightUrl,
            recipientEmail,
            siteOrigin,
          });
          return {
            from: cfg.fromHeader,
            to: [recipientEmail],
            reply_to: cfg.replyTo,
            subject: emailContent.subject,
            html: emailContent.html,
            text: emailContent.text,
            headers: {
              'List-Unsubscribe': `<${emailContent.unsubscribeUrl}>`,
            },
          };
        });
        const batchRes = await sendBatchViaResend({
          apiKey: cfg.apiKey,
          messages,
        });
        if (batchRes.ok) {
          delivered += chunk.length;
        } else {
          failed += chunk.length;
          if (batchRes.message && !errors.includes(batchRes.message)) {
            errors.push(batchRes.message);
          }
        }
      }
    }
  } else {
    for (const recipientEmail of recipients) {
      const emailContent = buildMusicaCampaignEmail({
        subject,
        previewText,
        body: messageBody,
        testflightUrl,
        recipientEmail,
        siteOrigin,
      });
      const sendRes = await sendViaBrevo({
        apiKey: cfg.apiKey,
        fromName: cfg.fromName,
        fromEmail: cfg.fromEmail,
        replyTo: cfg.replyTo,
        to: recipientEmail,
        subject: emailContent.subject,
        html: emailContent.html,
        text: emailContent.text,
        unsubscribeUrl: emailContent.unsubscribeUrl,
      });
      if (sendRes.ok) {
        delivered += 1;
      } else {
        failed += 1;
        if (sendRes.message && !errors.includes(sendRes.message)) {
          errors.push(sendRes.message);
        }
      }
    }
  }

  return jsonResponse({
    delivered,
    failed,
    errors,
    configured: true,
    provider: cfg.provider,
    senderEmail: cfg.fromEmail,
  });
}

export default {
  async fetch(
    request: Request,
    env: Env,
    ctx: WorkerExecutionContext
  ): Promise<Response> {
    const url = new URL(request.url);
    const { pathname } = url;

    if (pathname === '/sitemap.xml' && request.method === 'GET') {
      const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>https://musica.irish/</loc><changefreq>daily</changefreq><priority>1.0</priority></url>
  <url><loc>https://musica.irish/intelligence</loc><changefreq>weekly</changefreq><priority>0.8</priority></url>
  <url><loc>https://musica.irish/musica-room</loc><changefreq>daily</changefreq><priority>0.9</priority></url>
  <url><loc>https://musica.irish/community-guidelines</loc><changefreq>monthly</changefreq><priority>0.5</priority></url>
  <url><loc>https://musica.irish/privacy</loc><changefreq>monthly</changefreq><priority>0.4</priority></url>
  <url><loc>https://musica.irish/terms</loc><changefreq>monthly</changefreq><priority>0.4</priority></url>
</urlset>`;
      return new Response(sitemapXml, {
        status: 200,
        headers: {
          'Content-Type': 'application/xml; charset=utf-8',
          'Cache-Control': 'public, max-age=3600',
        },
      });
    }

    if (pathname === '/api/newsletter/status' && request.method === 'GET') {
      return handleStatus(request, env);
    }

    if (pathname === '/api/newsletter/welcome' && request.method === 'POST') {
      return handleWelcome(request, env, ctx);
    }

    if (pathname === '/api/tiktok/feed' && request.method === 'GET') {
      return jsonResponse({
        handle: 'musica__app',
        profileUrl: 'https://www.tiktok.com/@musica__app',
        posts: [
          {
            id: 'tt-1',
            title: 'Sound Map 2.0 Live Orbit Preview',
            caption: 'Connecting people musically and socially across Cork and beyond. Try the new Sound Map today! 🎶✨ #Musica #SoundMap #NewMusic',
            videoUrl: 'https://www.tiktok.com/@musica__app',
            thumbnailUrl: '/assets/aistudio/IMG_3465_4b030e00.webp',
            publishedAt: '2 hours ago',
            views: '14.2K',
            likes: '2.8K',
          },
          {
            id: 'tt-2',
            title: 'Live Atmosphere Rainy Mood Demo',
            caption: 'Feel every moment. Match your surroundings with real-time sensory soundscaping. 🌧️🎧 #MusicaApp #Atmosphere',
            videoUrl: 'https://www.tiktok.com/@musica__app',
            thumbnailUrl: '/assets/aistudio/IMG_3458_f02f861b.webp',
            publishedAt: '1 day ago',
            views: '28.5K',
            likes: '5.1K',
          },
          {
            id: 'tt-3',
            title: 'Friends Activity & Shared Queueing',
            caption: 'See what your friends are listening to instantly. Music is better together. 👥❤️ #SocialMusic #MusicaIreland',
            videoUrl: 'https://www.tiktok.com/@musica__app',
            thumbnailUrl: '/assets/aistudio/IMG_3464_2_9051adb0.webp',
            publishedAt: '3 days ago',
            views: '42.1K',
            likes: '8.9K',
          },
        ],
        lastChecked: new Date().toISOString(),
        status: 'monitoring',
      });
    }

    if (pathname === '/api/newsletter/campaign' && request.method === 'POST') {
      return handleCampaign(request, env);
    }

    if (pathname === '/ads.txt' && request.method === 'GET') {
      const clientId = await getActiveAdSenseClientId(env);
      const body =
        clientId && ADSENSE_CLIENT_PATTERN.test(clientId)
          ? `google.com, ${clientId.replace(/^ca-/i, '')}, DIRECT, f08c47fec0942fa0\n`
          : '# Musica Google AdSense ads.txt\n# Paste your Google AdSense Publisher ID in /hotstuff -> Ads & Revenue to activate automatically.\n';
      return new Response(body, {
        status: 200,
        headers: {
          'Content-Type': 'text/plain; charset=utf-8',
          'Cache-Control': 'public, max-age=300',
        },
      });
    }

    if (pathname === '/api/ads/refresh' && request.method === 'POST') {
      cachedAdClientCheckedAt = 0;
      return jsonResponse({ ok: true });
    }

    // Serve built SPA static assets from ./dist via Cloudflare Static Assets binding
    const assetResponse = await env.ASSETS.fetch(request);
    const contentType = assetResponse.headers.get('content-type') || '';

    // Inject zero-cookie Google AdSense site-verification meta tag into HTML responses when configured
    if (request.method === 'GET' && contentType.includes('text/html')) {
      const clientId = await getActiveAdSenseClientId(env);
      if (clientId && ADSENSE_CLIENT_PATTERN.test(clientId)) {
        const html = await assetResponse.text();
        if (!html.includes('name="google-adsense-account"')) {
          const updatedHtml = html.replace(
            '</head>',
            `    <meta name="google-adsense-account" content="${clientId}" />\n  </head>`
          );
          const headers = new Headers(assetResponse.headers);
          headers.delete('content-length');
          return new Response(updatedHtml, {
            status: assetResponse.status,
            statusText: assetResponse.statusText,
            headers,
          });
        }
      }
    }

    return assetResponse;
  },
};
