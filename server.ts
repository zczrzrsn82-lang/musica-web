import 'dotenv/config';
import express, { Request, Response } from 'express';
import fs from 'fs';
import http from 'http';
import nodemailer, { type Transporter } from 'nodemailer';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import {
  buildMusicaWelcomeEmail,
  DEFAULT_PUBLIC_TESTFLIGHT_URL,
} from './src/utils/welcomeEmailTemplate';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

const EMAIL_PATTERN = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
const SAFE_APPLE_TESTFLIGHT_PATTERN =
  /^https:\/\/(testflight\.apple\.com|apps\.apple\.com)\/[a-zA-Z0-9./?_=&%-]+$/;
const SAFE_ORIGIN_HOST_PATTERN =
  /^(localhost|127\.0\.0\.1|([a-z0-9-]+\.)*musica\.irish|([a-z0-9-]+\.)+run\.app|([a-z0-9-]+\.)+workers\.dev)(:\d+)?$/i;

const EMAIL_COOLDOWN_MS = 10 * 60 * 1000; // 1 welcome email per address per 10 min
const IP_WINDOW_MS = 15 * 60 * 1000; // 15 min window per IP
const IP_MAX_REQUESTS = 10;

const recentEmailSends = new Map<string, number>();
const ipRequestTimestamps = new Map<string, number[]>();

const ADSENSE_CLIENT_PATTERN = /^ca-pub-\d{10,20}$/;
const ADS_CONFIG_CACHE_TTL_MS = 30 * 1000;

interface FirebaseAppletConfig {
  projectId?: string;
  firestoreDatabaseId?: string;
}

let firebaseProjectId = '';
let firebaseDatabaseId = '(default)';
try {
  const rawConfig = fs.readFileSync(path.resolve(__dirname, 'firebase-applet-config.json'), 'utf8');
  const parsed = JSON.parse(rawConfig) as FirebaseAppletConfig;
  if (typeof parsed.projectId === 'string' && /^[a-z0-9-]+$/i.test(parsed.projectId)) {
    firebaseProjectId = parsed.projectId;
  }
  if (
    typeof parsed.firestoreDatabaseId === 'string' &&
    /^[a-z0-9()-]+$/i.test(parsed.firestoreDatabaseId)
  ) {
    firebaseDatabaseId = parsed.firestoreDatabaseId;
  }
} catch {
  // Fallback to env-only AdSense config if firebase-applet-config.json is unavailable
}

let cachedAdClientId: string | null = null;
let cachedAdClientCheckedAt = 0;

async function getActiveAdSenseClientId(forceRefresh = false): Promise<string | null> {
  const now = Date.now();
  if (!forceRefresh && now - cachedAdClientCheckedAt < ADS_CONFIG_CACHE_TTL_MS) {
    return cachedAdClientId;
  }

  let resolved: string | null = null;
  const envClient = (process.env.VITE_ADSENSE_CLIENT_ID || '').trim();
  if (ADSENSE_CLIENT_PATTERN.test(envClient)) {
    resolved = envClient;
  }

  if (firebaseProjectId) {
    try {
      const firestoreUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
        firebaseProjectId
      )}/databases/${encodeURIComponent(firebaseDatabaseId)}/documents/adSettings/public`;
      const response = await fetch(firestoreUrl, {
        headers: { Accept: 'application/json' },
        signal: AbortSignal.timeout(3000),
      });
      if (response.ok) {
        const data = (await response.json()) as {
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
      // Keep env fallback cleanly if Firestore REST fetch times out
    }
  }

  cachedAdClientId = resolved;
  cachedAdClientCheckedAt = now;
  return resolved;
}

let cachedTransporter: Transporter | null = null;
let cachedTransporterKey = '';

function getSmtpConfig(): {
  user: string;
  pass: string;
  fromName: string;
  host?: string;
  port?: number;
} {
  const user = (process.env.SMTP_USER || '').trim();
  const pass = (process.env.SMTP_APP_PASSWORD || '').replace(/\s+/g, '');
  const fromName = (process.env.SMTP_FROM_NAME || 'Musica')
    .replace(/[\r\n<>"]/g, '')
    .trim() || 'Musica';
  const host = (process.env.SMTP_HOST || '').trim() || undefined;
  const parsedPort = Number(process.env.SMTP_PORT);
  const port = Number.isFinite(parsedPort) && parsedPort > 0 ? parsedPort : undefined;
  return { user, pass, fromName, host, port };
}

function getTransporter(): Transporter | null {
  const { user, pass, host, port } = getSmtpConfig();
  if (!user || !pass) return null;

  const key = `${user}:${host || 'gmail'}:${port || 'default'}:${pass.length}`;
  if (cachedTransporter && cachedTransporterKey === key) {
    return cachedTransporter;
  }

  cachedTransporter = host
    ? nodemailer.createTransport({
        host,
        port: port ?? 465,
        secure: (port ?? 465) === 465,
        auth: { user, pass },
      })
    : nodemailer.createTransport({
        service: 'gmail',
        auth: { user, pass },
      });
  cachedTransporterKey = key;
  return cachedTransporter;
}

function resolveSafeTestflightUrl(candidate: unknown): string {
  const envDefault = (process.env.TESTFLIGHT_URL || '').trim();
  const fallback =
    envDefault &&
    envDefault.length <= 300 &&
    SAFE_APPLE_TESTFLIGHT_PATTERN.test(envDefault)
      ? envDefault
      : DEFAULT_PUBLIC_TESTFLIGHT_URL;

  if (
    typeof candidate === 'string' &&
    candidate.trim().length <= 300 &&
    SAFE_APPLE_TESTFLIGHT_PATTERN.test(candidate.trim())
  ) {
    return candidate.trim();
  }
  return fallback;
}

function resolveSafeSiteOrigin(req: Request): string {
  const candidates = [req.get('origin'), req.get('referer')].filter(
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

  const forwardedHost = (req.get('x-forwarded-host') || req.get('host') || '')
    .split(',')[0]
    ?.trim();
  if (forwardedHost && SAFE_ORIGIN_HOST_PATTERN.test(forwardedHost)) {
    const proto =
      req.get('x-forwarded-proto')?.split(',')[0]?.trim() ||
      (forwardedHost.startsWith('localhost') || forwardedHost.startsWith('127.0.0.1')
        ? 'http'
        : 'https');
    if (proto === 'http' || proto === 'https') {
      return `${proto}://${forwardedHost}`;
    }
  }

  return 'https://musica.irish';
}

function getClientIp(req: Request): string {
  const forwarded = req.get('x-forwarded-for');
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim();
    if (first) return first;
  }
  return req.socket.remoteAddress || 'unknown';
}

function isRateLimited(ip: string, normalizedEmail: string, now: number): string | null {
  // Prune stale entries when maps grow
  if (recentEmailSends.size > 500) {
    for (const [key, ts] of recentEmailSends.entries()) {
      if (now - ts > EMAIL_COOLDOWN_MS) recentEmailSends.delete(key);
    }
  }
  if (ipRequestTimestamps.size > 500) {
    for (const [key, list] of ipRequestTimestamps.entries()) {
      const kept = list.filter((ts) => now - ts < IP_WINDOW_MS);
      if (kept.length === 0) ipRequestTimestamps.delete(key);
      else ipRequestTimestamps.set(key, kept);
    }
  }

  const lastSentForEmail = recentEmailSends.get(normalizedEmail);
  if (lastSentForEmail && now - lastSentForEmail < EMAIL_COOLDOWN_MS) {
    return 'Welcome email was already sent to this address recently.';
  }

  const ipHistory = (ipRequestTimestamps.get(ip) || []).filter(
    (ts) => now - ts < IP_WINDOW_MS
  );
  if (ipHistory.length >= IP_MAX_REQUESTS) {
    return 'Too many welcome email requests. Please try again in a few minutes.';
  }

  ipHistory.push(now);
  ipRequestTimestamps.set(ip, ipHistory);
  return null;
}

async function startServer(): Promise<void> {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '4kb' }));

  app.get('/api/newsletter/status', (_req: Request, res: Response) => {
    const { user, pass } = getSmtpConfig();
    const configured = Boolean(user && pass);
    res.json({
      configured,
      senderEmail: configured ? user : null,
    });
  });

  app.post('/api/newsletter/welcome', async (req: Request, res: Response) => {
    const body = req.body as Record<string, unknown> | undefined;
    const rawEmail = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';

    if (
      !rawEmail ||
      rawEmail.length > 254 ||
      /[\r\n<>]/.test(rawEmail) ||
      !EMAIL_PATTERN.test(rawEmail)
    ) {
      res.status(400).json({ sent: false, error: 'Please provide a valid email address.' });
      return;
    }

    const smtp = getSmtpConfig();
    const transporter = getTransporter();
    if (!transporter) {
      res.status(200).json({ sent: false, configured: false });
      return;
    }

    const now = Date.now();
    const ip = getClientIp(req);
    const limitReason = isRateLimited(ip, rawEmail, now);
    if (limitReason) {
      res.status(200).json({ sent: false, configured: true, rateLimited: true });
      return;
    }

    const testflightUrl = resolveSafeTestflightUrl(body?.testflightUrl);
    const siteOrigin = resolveSafeSiteOrigin(req);
    const emailContent = buildMusicaWelcomeEmail({
      recipientEmail: rawEmail,
      testflightUrl,
      siteOrigin,
    });

    try {
      await transporter.sendMail({
        from: `${smtp.fromName} <${smtp.user}>`,
        to: rawEmail,
        replyTo: `${smtp.fromName} <${smtp.user}>`,
        subject: emailContent.subject,
        text: emailContent.text,
        html: emailContent.html,
        headers: {
          'List-Unsubscribe': `<${emailContent.unsubscribeUrl}>`,
        },
      });
      recentEmailSends.set(rawEmail, now);
      res.status(200).json({ sent: true, configured: true });
    } catch (err) {
      console.error('Failed to send Musica welcome email:', err instanceof Error ? err.message : 'SMTP error');
      res.status(502).json({
        sent: false,
        configured: true,
        error: 'Could not dispatch welcome email via SMTP right now.',
      });
    }
  });

  app.get('/ads.txt', async (_req: Request, res: Response) => {
    const clientId = await getActiveAdSenseClientId();
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=300');
    if (clientId && ADSENSE_CLIENT_PATTERN.test(clientId)) {
      const pubId = clientId.replace(/^ca-/i, '');
      res.status(200).send(`google.com, ${pubId}, DIRECT, f08c47fec0942fa0\n`);
      return;
    }
    res
      .status(200)
      .send(
        '# Musica Google AdSense ads.txt\n# Paste your Google AdSense Publisher ID in /hotstuff -> Ads & Revenue to activate automatically.\n'
      );
  });

  app.post('/api/ads/refresh', (_req: Request, res: Response) => {
    cachedAdClientCheckedAt = 0;
    res.status(200).json({ ok: true });
  });

  const httpServer = http.createServer(app);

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
    const distIndexPath = path.resolve(distDir, 'index.html');
    const baseIndexHtml = fs.existsSync(distIndexPath)
      ? fs.readFileSync(distIndexPath, 'utf8')
      : null;

    app.use(express.static(distDir, { index: false }));
    app.get('*', async (_req: Request, res: Response) => {
      if (!baseIndexHtml) {
        res.sendFile(distIndexPath);
        return;
      }
      const clientId = await getActiveAdSenseClientId();
      const html =
        clientId && ADSENSE_CLIENT_PATTERN.test(clientId)
          ? baseIndexHtml.replace(
              '</head>',
              `    <meta name="google-adsense-account" content="${clientId}" />\n  </head>`
            )
          : baseIndexHtml;
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.status(200).send(html);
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
