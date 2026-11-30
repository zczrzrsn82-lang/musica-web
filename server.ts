import 'dotenv/config';
import crypto from 'crypto';
import express, { NextFunction, Request, Response } from 'express';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { normalizeEmail, validateEmail } from './src/utils/emailValidation.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

// Confined server-side data store directory (never uses user-supplied path segments)
const DATA_DIR = path.resolve(__dirname, 'data');
const STORE_PATH = path.resolve(DATA_DIR, 'newsletter-store.json');

// Session signing key: read from env or fall back to an ephemeral in-memory 256-bit key
const SESSION_SECRET =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.trim().length >= 32
    ? process.env.SESSION_SECRET.trim()
    : crypto.randomBytes(32).toString('hex');

const TOKEN_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours
const MAX_LOGIN_ATTEMPTS = 10;
const LOGIN_WINDOW_MS = 15 * 60 * 1000; // 15 minutes

export interface SubscriberRecord {
  id: string;
  email: string;
  status: 'active' | 'unsubscribed';
  source: 'newsletter-form' | 'admin-added';
  subscribedAt: string;
}

export interface CampaignRecord {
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

interface AdminCredentialHash {
  salt: string;
  hash: string;
  claimedAt: string;
}

interface NewsletterStore {
  adminCredential: AdminCredentialHash | null;
  subscribers: SubscriberRecord[];
  campaigns: CampaignRecord[];
}

const revokedTokenIds = new Set<string>();
const loginAttemptsByIp = new Map<string, { count: number; resetAt: number }>();

function ensureStoreDirectory(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true, mode: 0o700 });
  }
}

function readStore(): NewsletterStore {
  ensureStoreDirectory();
  if (!fs.existsSync(STORE_PATH)) {
    return {
      adminCredential: null,
      subscribers: [],
      campaigns: [],
    };
  }
  try {
    const raw = fs.readFileSync(STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as Partial<NewsletterStore>;
    return {
      adminCredential: parsed.adminCredential ?? null,
      subscribers: Array.isArray(parsed.subscribers) ? parsed.subscribers : [],
      campaigns: Array.isArray(parsed.campaigns) ? parsed.campaigns : [],
    };
  } catch {
    return {
      adminCredential: null,
      subscribers: [],
      campaigns: [],
    };
  }
}

function writeStore(store: NewsletterStore): void {
  ensureStoreDirectory();
  const tmpPath = path.resolve(DATA_DIR, `newsletter-store.${crypto.randomUUID()}.tmp`);
  fs.writeFileSync(tmpPath, JSON.stringify(store, null, 2), { encoding: 'utf8', mode: 0o600 });
  fs.renameSync(tmpPath, STORE_PATH);
}

function hashPassword(password: string): { salt: string; hash: string } {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return { salt, hash: derived };
}

function verifyScryptPassword(password: string, salt: string, expectedHex: string): boolean {
  const actual = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHex, 'hex');
  if (actual.length !== expected.length) return false;
  return crypto.timingSafeEqual(actual, expected);
}

function timingSafeStringMatch(input: string, secret: string): boolean {
  const a = crypto.createHash('sha256').update(input).digest();
  const b = crypto.createHash('sha256').update(secret).digest();
  return crypto.timingSafeEqual(a, b);
}

function getEnvAdminPasscode(): string | null {
  const raw = process.env.ADMIN_PASSCODE?.trim();
  return raw && raw.length > 0 ? raw : null;
}

function createSessionToken(): string {
  const payload = {
    jti: crypto.randomUUID(),
    role: 'admin',
    iat: Date.now(),
    exp: Date.now() + TOKEN_TTL_MS,
  };
  const encodedPayload = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const signature = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encodedPayload)
    .digest('base64url');
  return `${encodedPayload}.${signature}`;
}

function verifySessionToken(token: string): { jti: string; exp: number } | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encodedPayload, receivedSig] = parts;
  if (!encodedPayload || !receivedSig) return null;

  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encodedPayload)
    .digest('base64url');

  const a = Buffer.from(receivedSig, 'utf8');
  const b = Buffer.from(expectedSig, 'utf8');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(encodedPayload, 'base64url').toString('utf8')) as {
      jti?: string;
      role?: string;
      exp?: number;
    };
    if (
      parsed.role !== 'admin' ||
      typeof parsed.jti !== 'string' ||
      typeof parsed.exp !== 'number'
    ) {
      return null;
    }
    if (Date.now() > parsed.exp || revokedTokenIds.has(parsed.jti)) {
      return null;
    }
    return { jti: parsed.jti, exp: parsed.exp };
  } catch {
    return null;
  }
}

function extractBearerToken(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  const token = authHeader.slice(7).trim();
  return token.length > 0 ? token : null;
}

function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const token = extractBearerToken(req);
  if (!token) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  const session = verifySessionToken(token);
  if (!session) {
    res.status(401).json({ error: 'Your admin session has expired. Please sign in again.' });
    return;
  }
  (req as Request & { adminSession?: { jti: string; exp: number } }).adminSession = session;
  next();
}

function checkLoginRateLimit(ip: string): { allowed: boolean; retryAfterSec?: number } {
  const now = Date.now();
  const entry = loginAttemptsByIp.get(ip);
  if (!entry || now > entry.resetAt) {
    loginAttemptsByIp.set(ip, { count: 1, resetAt: now + LOGIN_WINDOW_MS });
    return { allowed: true };
  }
  if (entry.count >= MAX_LOGIN_ATTEMPTS) {
    return { allowed: false, retryAfterSec: Math.ceil((entry.resetAt - now) / 1000) };
  }
  entry.count += 1;
  return { allowed: true };
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function buildNewsletterHtml(subject: string, previewText: string, body: string): string {
  const paragraphs = body
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter(Boolean)
    .map(
      (block) =>
        `<p style="margin:0 0 16px;color:#e9dde4;font-size:15px;line-height:1.65;">${escapeHtml(
          block
        ).replace(/\n/g, '<br />')}</p>`
    )
    .join('');

  const safePreview = previewText
    ? `<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${escapeHtml(
        previewText
      )}</div>`
    : '';

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>${escapeHtml(subject)}</title>
</head>
<body style="margin:0;padding:32px 16px;background-color:#0d0208;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#ffffff;">
  ${safePreview}
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;margin:0 auto;background-color:#170611;border:1px solid rgba(255,255,255,0.12);border-radius:20px;overflow:hidden;">
    <tr>
      <td style="padding:28px 32px 20px;border-bottom:1px solid rgba(255,255,255,0.08);">
        <p style="margin:0 0 8px;color:#ffafd6;font-size:12px;font-weight:600;letter-spacing:0.04em;">Musica Newsletter</p>
        <h1 style="margin:0;color:#ffffff;font-size:24px;line-height:1.25;font-weight:800;">${escapeHtml(
          subject
        )}</h1>
      </td>
    </tr>
    <tr>
      <td style="padding:28px 32px;">
        ${paragraphs}
      </td>
    </tr>
    <tr>
      <td style="padding:20px 32px 28px;border-top:1px solid rgba(255,255,255,0.08);color:rgba(255,255,255,0.5);font-size:12px;line-height:1.6;">
        You received this email because you subscribed to Musica updates. Reply to this email anytime to unsubscribe.
      </td>
    </tr>
  </table>
</body>
</html>`;
}

async function dispatchViaResend(params: {
  apiKey: string;
  fromAddress: string;
  recipients: string[];
  subject: string;
  previewText: string;
  body: string;
}): Promise<{ delivered: number; failed: number; errors: string[] }> {
  const html = buildNewsletterHtml(params.subject, params.previewText, params.body);
  const text = params.previewText ? `${params.previewText}\n\n${params.body}` : params.body;
  const BATCH_SIZE = 100;

  let delivered = 0;
  let failed = 0;
  const errors: string[] = [];

  for (let i = 0; i < params.recipients.length; i += BATCH_SIZE) {
    const chunk = params.recipients.slice(i, i + BATCH_SIZE);
    const payload = chunk.map((recipient) => ({
      from: params.fromAddress,
      to: [recipient],
      subject: params.subject,
      html,
      text,
    }));

    const response = await fetch('https://api.resend.com/emails/batch', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${params.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    if (response.ok) {
      delivered += chunk.length;
    } else {
      failed += chunk.length;
      let detail = `HTTP ${response.status}`;
      try {
        const errBody = (await response.json()) as { message?: string };
        if (errBody?.message) detail = errBody.message;
      } catch {
        // Keep HTTP status fallback
      }
      errors.push(detail);
    }
  }

  return { delivered, failed, errors };
}

async function startServer(): Promise<void> {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '64kb' }));

  // ---------------------------------------------------------------------------
  // Public Newsletter Subscription Endpoint
  // ---------------------------------------------------------------------------
  app.post('/api/newsletter/subscribe', (req: Request, res: Response) => {
    const rawEmail = typeof req.body?.email === 'string' ? req.body.email : '';
    const validationError = validateEmail(rawEmail);
    if (validationError) {
      res.status(400).json({ error: validationError });
      return;
    }

    const email = normalizeEmail(rawEmail);
    const store = readStore();
    const existing = store.subscribers.find((item) => item.email === email);

    if (existing) {
      if (existing.status === 'unsubscribed') {
        existing.status = 'active';
        existing.subscribedAt = new Date().toISOString();
        writeStore(store);
      }
      res.status(200).json({ ok: true, email, alreadySubscribed: true });
      return;
    }

    const record: SubscriberRecord = {
      id: crypto.randomUUID(),
      email,
      status: 'active',
      source: 'newsletter-form',
      subscribedAt: new Date().toISOString(),
    };

    store.subscribers.unshift(record);
    writeStore(store);

    res.status(201).json({ ok: true, email, alreadySubscribed: false });
  });

  // ---------------------------------------------------------------------------
  // Admin Auth Status, First-Run Setup & Login
  // ---------------------------------------------------------------------------
  app.get('/api/admin/status', (_req: Request, res: Response) => {
    const store = readStore();
    const envPasscode = getEnvAdminPasscode();
    const resendKey = process.env.RESEND_API_KEY?.trim();
    const fromEmail =
      process.env.NEWSLETTER_FROM_EMAIL?.trim() || 'Musica <newsletter@musica.app>';

    res.json({
      envConfigured: Boolean(envPasscode),
      claimed: Boolean(store.adminCredential),
      needsSetup: !envPasscode && !store.adminCredential,
      emailProviderConfigured: Boolean(resendKey),
      fromAddress: fromEmail,
    });
  });

  app.post('/api/admin/setup', (req: Request, res: Response) => {
    const envPasscode = getEnvAdminPasscode();
    const store = readStore();

    if (envPasscode || store.adminCredential) {
      res.status(409).json({
        error: 'Admin password has already been configured. Please sign in instead.',
      });
      return;
    }

    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (password.length < 8 || password.length > 128) {
      res.status(400).json({ error: 'Password must be between 8 and 128 characters.' });
      return;
    }

    const { salt, hash } = hashPassword(password);
    store.adminCredential = {
      salt,
      hash,
      claimedAt: new Date().toISOString(),
    };
    writeStore(store);

    const token = createSessionToken();
    res.status(201).json({ token });
  });

  app.post('/api/admin/login', (req: Request, res: Response) => {
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    const rate = checkLoginRateLimit(ip);
    if (!rate.allowed) {
      res.status(429).json({
        error: `Too many sign-in attempts. Try again in ${rate.retryAfterSec ?? 60} seconds.`,
      });
      return;
    }

    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!password) {
      res.status(400).json({ error: 'Please enter the admin password.' });
      return;
    }

    const envPasscode = getEnvAdminPasscode();
    const store = readStore();

    let authenticated = false;
    if (envPasscode) {
      // Configured environment passcode always overrides any claimed fallback hash
      authenticated = timingSafeStringMatch(password, envPasscode);
    } else if (store.adminCredential) {
      authenticated = verifyScryptPassword(
        password,
        store.adminCredential.salt,
        store.adminCredential.hash
      );
    } else {
      res.status(409).json({
        error: 'Admin access has not been set up yet. Create your admin password first.',
      });
      return;
    }

    if (!authenticated) {
      res.status(401).json({ error: 'Incorrect admin password.' });
      return;
    }

    loginAttemptsByIp.delete(ip);
    const token = createSessionToken();
    res.json({ token });
  });

  app.post('/api/admin/logout', requireAdmin, (req: Request, res: Response) => {
    const session = (req as Request & { adminSession?: { jti: string } }).adminSession;
    if (session?.jti) {
      revokedTokenIds.add(session.jti);
    }
    res.json({ ok: true });
  });

  // ---------------------------------------------------------------------------
  // Protected Admin Subscriber & Campaign Endpoints
  // ---------------------------------------------------------------------------
  app.get('/api/admin/subscribers', requireAdmin, (_req: Request, res: Response) => {
    const store = readStore();
    const resendKey = process.env.RESEND_API_KEY?.trim();
    const fromEmail =
      process.env.NEWSLETTER_FROM_EMAIL?.trim() || 'Musica <newsletter@musica.app>';

    res.json({
      subscribers: store.subscribers,
      campaigns: store.campaigns,
      emailProviderConfigured: Boolean(resendKey),
      fromAddress: fromEmail,
    });
  });

  app.post('/api/admin/subscribers', requireAdmin, (req: Request, res: Response) => {
    const rawEmail = typeof req.body?.email === 'string' ? req.body.email : '';
    const validationError = validateEmail(rawEmail);
    if (validationError) {
      res.status(400).json({ error: validationError });
      return;
    }

    const email = normalizeEmail(rawEmail);
    const store = readStore();
    if (store.subscribers.some((item) => item.email === email)) {
      res.status(409).json({ error: 'That email address is already on the subscriber list.' });
      return;
    }

    const record: SubscriberRecord = {
      id: crypto.randomUUID(),
      email,
      status: 'active',
      source: 'admin-added',
      subscribedAt: new Date().toISOString(),
    };

    store.subscribers.unshift(record);
    writeStore(store);

    res.status(201).json({ subscriber: record });
  });

  app.patch('/api/admin/subscribers/:id', requireAdmin, (req: Request, res: Response) => {
    const id = req.params.id;
    const status = req.body?.status;
    if (status !== 'active' && status !== 'unsubscribed') {
      res.status(400).json({ error: 'Status must be "active" or "unsubscribed".' });
      return;
    }

    const store = readStore();
    const target = store.subscribers.find((item) => item.id === id);
    if (!target) {
      res.status(404).json({ error: 'Subscriber not found.' });
      return;
    }

    target.status = status;
    writeStore(store);

    res.json({ subscriber: target });
  });

  app.delete('/api/admin/subscribers/:id', requireAdmin, (req: Request, res: Response) => {
    const id = req.params.id;
    const store = readStore();
    const index = store.subscribers.findIndex((item) => item.id === id);
    if (index === -1) {
      res.status(404).json({ error: 'Subscriber not found.' });
      return;
    }

    store.subscribers.splice(index, 1);
    writeStore(store);

    res.json({ ok: true });
  });

  app.post('/api/admin/send', requireAdmin, async (req: Request, res: Response) => {
    const subject = typeof req.body?.subject === 'string' ? req.body.subject.trim() : '';
    const previewText =
      typeof req.body?.previewText === 'string' ? req.body.previewText.trim() : '';
    const body = typeof req.body?.body === 'string' ? req.body.body.trim() : '';
    const recipientIds: string[] | null = Array.isArray(req.body?.recipientIds)
      ? req.body.recipientIds.filter((id: unknown): id is string => typeof id === 'string')
      : null;

    if (!subject || subject.length > 200) {
      res.status(400).json({ error: 'Subject is required and must be under 200 characters.' });
      return;
    }

    if (previewText.length > 200) {
      res.status(400).json({ error: 'Preview text must be under 200 characters.' });
      return;
    }

    if (!body || body.length > 20000) {
      res
        .status(400)
        .json({ error: 'Message body is required and must be under 20,000 characters.' });
      return;
    }

    const store = readStore();
    const activeSubscribers = store.subscribers.filter((item) => item.status === 'active');

    const selectedSubscribers =
      recipientIds && recipientIds.length > 0
        ? activeSubscribers.filter((item) => recipientIds.includes(item.id))
        : activeSubscribers;

    if (selectedSubscribers.length === 0) {
      res.status(400).json({ error: 'Select at least one active subscriber before sending.' });
      return;
    }

    const recipients = selectedSubscribers.map((item) => item.email);
    const resendApiKey = process.env.RESEND_API_KEY?.trim();
    const fromAddress =
      process.env.NEWSLETTER_FROM_EMAIL?.trim() || 'Musica <newsletter@musica.app>';

    if (resendApiKey) {
      try {
        const result = await dispatchViaResend({
          apiKey: resendApiKey,
          fromAddress,
          recipients,
          subject,
          previewText,
          body,
        });

        const campaign: CampaignRecord = {
          id: crypto.randomUUID(),
          subject,
          previewText,
          body,
          recipientCount: result.delivered,
          recipients,
          status: result.failed === 0 ? 'sent' : 'partial_failure',
          provider: 'resend',
          sentAt: new Date().toISOString(),
          errorSummary: result.errors.length > 0 ? result.errors.join('; ') : undefined,
        };

        store.campaigns.unshift(campaign);
        writeStore(store);

        res.json({
          campaign,
          delivered: result.delivered,
          failed: result.failed,
          message:
            result.failed === 0
              ? `Newsletter sent to ${result.delivered} subscriber${
                  result.delivered === 1 ? '' : 's'
                } via Resend.`
              : `Sent to ${result.delivered} subscriber${
                  result.delivered === 1 ? '' : 's'
                }; ${result.failed} failed (${result.errors.join('; ')}).`,
        });
        return;
      } catch (err) {
        res.status(502).json({
          error:
            err instanceof Error
              ? `Email provider request failed: ${err.message}`
              : 'Email provider request failed.',
        });
        return;
      }
    }

    // No RESEND_API_KEY configured yet: save honestly as a local draft record
    const campaign: CampaignRecord = {
      id: crypto.randomUUID(),
      subject,
      previewText,
      body,
      recipientCount: recipients.length,
      recipients,
      status: 'saved_draft',
      provider: 'local',
      sentAt: new Date().toISOString(),
    };

    store.campaigns.unshift(campaign);
    writeStore(store);

    res.json({
      campaign,
      delivered: 0,
      failed: 0,
      message:
        'Saved to campaign history. Add RESEND_API_KEY and NEWSLETTER_FROM_EMAIL on the server to send directly, or use Open in Mail App / Copy BCC below.',
    });
  });

  const httpServer = http.createServer(app);

  // ---------------------------------------------------------------------------
  // Vite Dev Middleware or Static Production Build
  // ---------------------------------------------------------------------------
  if (!IS_PROD) {
    const hmrDisabled = process.env.DISABLE_HMR === 'true';
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        allowedHosts: true,
        hmr: !hmrDisabled,
        ws: { server: httpServer },
        watch: hmrDisabled ? null : undefined,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Musica server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((error) => {
  console.error('Failed to start server:', error);
  process.exit(1);
});
