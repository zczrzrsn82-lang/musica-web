import 'dotenv/config';
import express, { Request, Response } from 'express';
import fs from 'fs';
import http from 'http';
import nodemailer, { type Transporter } from 'nodemailer';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { verifyMusicaAdminBearerHeader } from './src/utils/verifyFirebaseAdminJwt';
import {
  buildMusicaCampaignEmail,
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

const EMAIL_COOLDOWN_MS = 30 * 1000; // 1 welcome email per address per 30 seconds
const IP_WINDOW_MS = 15 * 60 * 1000; // 15 min window per IP
const IP_MAX_REQUESTS = 30;
const ALLOWED_PUBLIC_API_ORIGINS = new Set([
  'https://musica.irish',
  'https://www.musica.irish',
]);

const recentEmailSends = new Map<string, number>();
const sentAutoWelcomeEmails = new Set<string>();
const inFlightWelcomeEmails = new Set<string>();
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
      if (response.status === 404) {
        // Document not created yet — use defaults silently
      } else if (response.ok) {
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

function getResendConfig(): {
  apiKey: string;
  fromHeader: string;
  fromEmail: string;
  replyTo: string;
} {
  const apiKey = (process.env.RESEND_API_KEY || '').trim();
  const replyToRaw = (process.env.EMAIL_REPLY_TO || 'support.musica@gmail.com').trim();
  const replyTo = EMAIL_PATTERN.test(replyToRaw) ? replyToRaw : 'support.musica@gmail.com';
  const rawFrom = (process.env.EMAIL_FROM || 'Musica <newletter@musica.irish>')
    .replace(/[\r\n]/g, '')
    .trim();

  let fromName = 'Musica';
  let fromEmail = 'newletter@musica.irish';
  const angleMatch = rawFrom.match(/^([^<>]{1,80})<\s*([^<>\s]+@[^<>\s]+)\s*>$/);
  if (angleMatch) {
    fromName = angleMatch[1].replace(/["]/g, '').trim() || 'Musica';
    fromEmail = angleMatch[2].trim();
  } else if (EMAIL_PATTERN.test(rawFrom)) {
    fromEmail = rawFrom;
  }

  return {
    apiKey,
    fromHeader: `${fromName} <${fromEmail}>`,
    fromEmail,
    replyTo,
  };
}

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
  app.use(express.json({ limit: '128kb' }));

  app.use('/api/newsletter', (req: Request, res: Response, next) => {
    const origin = req.get('origin');
    if (origin && ALLOWED_PUBLIC_API_ORIGINS.has(origin)) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
      if (req.method === 'OPTIONS') {
        res.status(204).end();
        return;
      }
    }
    next();
  });

  app.get('/api/newsletter/status', async (req: Request, res: Response) => {
    const resend = getResendConfig();
    if (resend.apiKey) {
      if (req.query.verify !== '1') {
        res.json({
          configured: true,
          provider: 'resend',
          senderEmail: resend.fromEmail,
        });
        return;
      }
      try {
        const apiRes = await fetch('https://api.resend.com/domains', {
          headers: {
            Authorization: `Bearer ${resend.apiKey}`,
            Accept: 'application/json',
          },
          signal: AbortSignal.timeout(5000),
        });
        if (apiRes.ok) {
          res.json({
            configured: true,
            verified: true,
            provider: 'resend',
            senderEmail: resend.fromEmail,
            replyTo: resend.replyTo,
          });
          return;
        }
        let hint = 'Resend API key was rejected. Check RESEND_API_KEY.';
        try {
          const errData = (await apiRes.json()) as { name?: string; message?: string };
          if (
            errData.name === 'restricted_api_key' ||
            (typeof errData.message === 'string' &&
              errData.message.toLowerCase().includes('restricted to only send emails'))
          ) {
            res.json({
              configured: true,
              verified: true,
              provider: 'resend',
              senderEmail: resend.fromEmail,
              replyTo: resend.replyTo,
            });
            return;
          }
          if (typeof errData.message === 'string' && errData.message.trim()) {
            hint = errData.message.trim();
          }
        } catch {
          // Keep default hint
        }
        res.json({
          configured: true,
          verified: false,
          provider: 'resend',
          senderEmail: resend.fromEmail,
          hint,
        });
        return;
      } catch {
        res.json({
          configured: true,
          verified: false,
          provider: 'resend',
          senderEmail: resend.fromEmail,
          hint: 'Could not reach Resend API right now.',
        });
        return;
      }
    }

    const { user, pass, host, port } = getSmtpConfig();
    const configured = Boolean(user && pass);
    if (!configured || req.query.verify !== '1') {
      res.json({
        configured,
        senderEmail: configured ? user : null,
      });
      return;
    }

    const transporter = getTransporter();
    if (!transporter) {
      res.json({ configured: false, verified: false, senderEmail: null });
      return;
    }

    try {
      await transporter.verify();
      res.json({
        configured: true,
        verified: true,
        senderEmail: user,
        host: host || 'gmail',
        port: port || 465,
      });
    } catch (err) {
      const e = err as { code?: string; responseCode?: number; message?: string };
      console.error(
        'SMTP verification failed:',
        e.code || 'UNKNOWN',
        e.responseCode || '',
        e.message || ''
      );
      res.json({
        configured: true,
        verified: false,
        senderEmail: user,
        errorCode: e.code || 'SMTP_ERROR',
        responseCode: e.responseCode ?? null,
        hint:
          e.responseCode === 535 || e.code === 'EAUTH'
            ? 'Gmail rejected the login. Make sure 2-Step Verification is ON for support.musica@gmail.com and SMTP_APP_PASSWORD is a 16-character Google App Password (not your normal Gmail password).'
            : 'Could not reach the Gmail SMTP server from this environment.',
      });
    }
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

    const resend = getResendConfig();
    const smtp = getSmtpConfig();
    const transporter = resend.apiKey ? null : getTransporter();
    if (!resend.apiKey && !transporter) {
      res.status(200).json({ sent: false, configured: false });
      return;
    }

    const requestedMode =
      body?.mode === 'test' || body?.mode === 'resend' ? body.mode : 'auto';
    const isManualResend =
      requestedMode !== 'auto' &&
      (await verifyMusicaAdminBearerHeader(req.get('authorization'), firebaseProjectId)) !== null;

    if (!isManualResend && (sentAutoWelcomeEmails.has(rawEmail) || inFlightWelcomeEmails.has(rawEmail))) {
      res.status(200).json({ sent: false, alreadySent: true, configured: true });
      return;
    }

    const now = Date.now();
    const ip = getClientIp(req);
    const limitReason = isRateLimited(ip, rawEmail, now);
    if (limitReason) {
      res.status(200).json({
        sent: false,
        alreadySent: false,
        configured: true,
        rateLimited: true,
        error: limitReason,
      });
      return;
    }

    const testflightUrl = resolveSafeTestflightUrl(body?.testflightUrl);
    const siteOrigin = resolveSafeSiteOrigin(req);
    const emailContent = buildMusicaWelcomeEmail({
      recipientEmail: rawEmail,
      testflightUrl,
      siteOrigin,
    });

    inFlightWelcomeEmails.add(rawEmail);
    try {
      if (resend.apiKey) {
        const resendRes = await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${resend.apiKey}`,
            'Content-Type': 'application/json',
            'Idempotency-Key': isManualResend
              ? `musica-manual-${encodeURIComponent(rawEmail)}-${Math.floor(now / 1000)}`
              : `musica-welcome-${encodeURIComponent(rawEmail)}`,
          },
          body: JSON.stringify({
            from: resend.fromHeader,
            to: [rawEmail],
            reply_to: resend.replyTo,
            subject: emailContent.subject,
            text: emailContent.text,
            html: emailContent.html,
            headers: {
              'List-Unsubscribe': `<${emailContent.unsubscribeUrl}>`,
            },
          }),
          signal: AbortSignal.timeout(10000),
        });
        if (!resendRes.ok) {
          let errMsg = 'Resend API rejected the welcome email.';
          try {
            const errBody = (await resendRes.json()) as { message?: string };
            if (typeof errBody.message === 'string' && errBody.message.trim()) {
              errMsg = errBody.message.trim();
            }
          } catch {
            // Keep default error
          }
          res.status(502).json({
            sent: false,
            alreadySent: false,
            configured: true,
            provider: 'resend',
            error: errMsg,
          });
          return;
        }
        recentEmailSends.set(rawEmail, now);
        sentAutoWelcomeEmails.add(rawEmail);
        res.status(200).json({ sent: true, alreadySent: false, configured: true, provider: 'resend' });
        return;
      }

      if (transporter) {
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
        sentAutoWelcomeEmails.add(rawEmail);
        res.status(200).json({ sent: true, alreadySent: false, configured: true, provider: 'smtp' });
      }
    } catch (err) {
      console.error('Failed to send Musica welcome email:', err instanceof Error ? err.message : 'Email error');
      res.status(502).json({
        sent: false,
        alreadySent: false,
        configured: true,
        error: 'Could not dispatch welcome email right now.',
      });
    } finally {
      inFlightWelcomeEmails.delete(rawEmail);
    }
  });

  app.post('/api/newsletter/campaign', async (req: Request, res: Response) => {
    const adminEmail = await verifyMusicaAdminBearerHeader(
      req.get('authorization'),
      firebaseProjectId
    );
    if (!adminEmail) {
      res
        .status(401)
        .json({ delivered: 0, failed: 0, configured: true, error: 'Admin authentication required.' });
      return;
    }

    const body = req.body as Record<string, unknown> | undefined;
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
      res
        .status(400)
        .json({ delivered: 0, failed: 0, error: 'Please provide at least one valid recipient.' });
      return;
    }

    const subject =
      typeof body?.subject === 'string' ? body.subject.replace(/[\r\n]+/g, ' ').trim() : '';
    const previewText =
      typeof body?.previewText === 'string'
        ? body.previewText.replace(/[\r\n]+/g, ' ').trim()
        : '';
    const messageBody = typeof body?.body === 'string' ? body.body.trim() : '';

    if (!subject || subject.length > 200) {
      res
        .status(400)
        .json({ delivered: 0, failed: recipients.length, error: 'Subject must be 1–200 characters.' });
      return;
    }
    if (previewText.length > 200) {
      res.status(400).json({
        delivered: 0,
        failed: recipients.length,
        error: 'Preview text must be 200 characters or fewer.',
      });
      return;
    }
    if (!messageBody || messageBody.length > 20000) {
      res.status(400).json({
        delivered: 0,
        failed: recipients.length,
        error: 'Message body must be 1–20,000 characters.',
      });
      return;
    }

    const rawTf = typeof body?.testflightUrl === 'string' ? body.testflightUrl.trim() : '';
    const testflightUrl =
      rawTf && rawTf.length <= 300 && SAFE_APPLE_TESTFLIGHT_PATTERN.test(rawTf)
        ? rawTf
        : undefined;

    const resend = getResendConfig();
    const smtp = getSmtpConfig();
    const transporter = resend.apiKey ? null : getTransporter();
    if (!resend.apiKey && !transporter) {
      res.status(200).json({
        delivered: 0,
        failed: recipients.length,
        configured: false,
        error: 'RESEND_API_KEY is not configured on the server yet.',
      });
      return;
    }

    const siteOrigin = resolveSafeSiteOrigin(req);
    let delivered = 0;
    let failed = 0;
    const errors: string[] = [];

    if (resend.apiKey) {
      const CHUNK_SIZE = 100;
      for (let i = 0; i < recipients.length; i += CHUNK_SIZE) {
        const chunk = recipients.slice(i, i + CHUNK_SIZE);
        try {
          if (chunk.length === 1) {
            const emailContent = buildMusicaCampaignEmail({
              subject,
              previewText,
              body: messageBody,
              testflightUrl,
              recipientEmail: chunk[0],
              siteOrigin,
            });
            const resendRes = await fetch('https://api.resend.com/emails', {
              method: 'POST',
              headers: {
                Authorization: `Bearer ${resend.apiKey}`,
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({
                from: resend.fromHeader,
                to: [chunk[0]],
                reply_to: resend.replyTo,
                subject: emailContent.subject,
                text: emailContent.text,
                html: emailContent.html,
                headers: {
                  'List-Unsubscribe': `<${emailContent.unsubscribeUrl}>`,
                },
              }),
              signal: AbortSignal.timeout(15000),
            });
            if (resendRes.ok) {
              delivered += 1;
            } else {
              failed += 1;
              let errMsg = 'Resend API rejected the newsletter email.';
              try {
                const errBody = (await resendRes.json()) as { message?: string };
                if (typeof errBody.message === 'string' && errBody.message.trim()) {
                  errMsg = errBody.message.trim();
                }
              } catch {
                // Keep default error
              }
              if (!errors.includes(errMsg)) errors.push(errMsg);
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
                from: resend.fromHeader,
                to: [recipientEmail],
                reply_to: resend.replyTo,
                subject: emailContent.subject,
                text: emailContent.text,
                html: emailContent.html,
                headers: {
                  'List-Unsubscribe': `<${emailContent.unsubscribeUrl}>`,
                },
              };
            });
            const batchRes = await fetch('https://api.resend.com/emails/batch', {
              method: 'POST',
              headers: {
                Authorization: `Bearer ${resend.apiKey}`,
                'Content-Type': 'application/json',
              },
              body: JSON.stringify(messages),
              signal: AbortSignal.timeout(20000),
            });
            if (batchRes.ok) {
              delivered += chunk.length;
            } else {
              failed += chunk.length;
              let errMsg = 'Resend API rejected the newsletter batch.';
              try {
                const errBody = (await batchRes.json()) as { message?: string };
                if (typeof errBody.message === 'string' && errBody.message.trim()) {
                  errMsg = errBody.message.trim();
                }
              } catch {
                // Keep default error
              }
              if (!errors.includes(errMsg)) errors.push(errMsg);
            }
          }
        } catch {
          failed += chunk.length;
          if (!errors.includes('Could not reach Resend API right now.')) {
            errors.push('Could not reach Resend API right now.');
          }
        }
      }
      res.status(200).json({
        delivered,
        failed,
        errors,
        configured: true,
        provider: 'resend',
        senderEmail: resend.fromEmail,
      });
      return;
    }

    if (transporter) {
      for (const recipientEmail of recipients) {
        const emailContent = buildMusicaCampaignEmail({
          subject,
          previewText,
          body: messageBody,
          testflightUrl,
          recipientEmail,
          siteOrigin,
        });
        try {
          await transporter.sendMail({
            from: `${smtp.fromName} <${smtp.user}>`,
            to: recipientEmail,
            replyTo: `${smtp.fromName} <${smtp.user}>`,
            subject: emailContent.subject,
            text: emailContent.text,
            html: emailContent.html,
            headers: {
              'List-Unsubscribe': `<${emailContent.unsubscribeUrl}>`,
            },
          });
          delivered += 1;
        } catch {
          failed += 1;
          if (!errors.includes('SMTP could not deliver to one or more recipients.')) {
            errors.push('SMTP could not deliver to one or more recipients.');
          }
        }
      }
      res.status(200).json({
        delivered,
        failed,
        errors,
        configured: true,
        provider: 'smtp',
        senderEmail: smtp.user,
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

  app.get('/sitemap.xml', (_req: Request, res: Response) => {
    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    const distDir = path.resolve(__dirname, 'dist');
    const sitemapPath = path.resolve(distDir, 'sitemap.xml');
    if (fs.existsSync(sitemapPath)) {
      res.sendFile(sitemapPath);
    } else {
      res.status(200).send(`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>https://musica.irish/</loc><changefreq>daily</changefreq><priority>1.0</priority></url>
  <url><loc>https://musica.irish/intelligence</loc><changefreq>weekly</changefreq><priority>0.8</priority></url>
  <url><loc>https://musica.irish/musica-room</loc><changefreq>daily</changefreq><priority>0.9</priority></url>
  <url><loc>https://musica.irish/community-guidelines</loc><changefreq>monthly</changefreq><priority>0.5</priority></url>
  <url><loc>https://musica.irish/privacy</loc><changefreq>monthly</changefreq><priority>0.4</priority></url>
  <url><loc>https://musica.irish/terms</loc><changefreq>monthly</changefreq><priority>0.4</priority></url>
</urlset>`);
    }
  });

  app.get('/api/tiktok/feed', (_req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'public, max-age=300');
    res.status(200).json({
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

    app.use(
      '/assets',
      express.static(path.resolve(distDir, 'assets'), {
        index: false,
        setHeaders: (res) => {
          res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
        },
      })
    );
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
