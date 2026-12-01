/**
 * Client-side Gmail API newsletter dispatcher.
 * Uses the user's in-memory OAuth access token (gmail.send scope) to send
 * branded multipart/alternative HTML + plain-text emails via Gmail API.
 */

import { DEFAULT_TESTFLIGHT_URL } from '../firebase';
import { buildMusicaWelcomeEmail } from './welcomeEmailTemplate';

export interface GmailSendParams {
  accessToken: string;
  senderEmail: string;
  recipients: string[];
  subject: string;
  previewText: string;
  body: string;
  testflightUrl?: string;
  siteOrigin?: string;
}

export interface GmailSendResult {
  delivered: number;
  failed: number;
  errors: string[];
  authExpired: boolean;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function toBase64Utf8(input: string): string {
  const bytes = new TextEncoder().encode(input);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function toBase64UrlUtf8(input: string): string {
  return toBase64Utf8(input).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function encodeMimeHeader(value: string): string {
  const clean = value.replace(/[\r\n]+/g, ' ').trim();
  if (/^[\x20-\x7E]*$/.test(clean)) {
    return clean;
  }
  return `=?UTF-8?B?${toBase64Utf8(clean)}?=`;
}

function resolveSiteOrigin(siteOrigin?: string): string {
  if (siteOrigin && siteOrigin.trim()) {
    return siteOrigin.trim().replace(/\/+$/, '');
  }
  if (typeof window !== 'undefined' && window.location?.origin) {
    return window.location.origin.replace(/\/+$/, '');
  }
  return 'https://musica.irish';
}

export function buildUnsubscribeUrl(siteOrigin?: string, recipientEmail?: string): string {
  const origin = resolveSiteOrigin(siteOrigin);
  if (recipientEmail && recipientEmail.trim()) {
    const encoded = encodeURIComponent(recipientEmail.trim().toLowerCase());
    return `${origin}/?unsubscribe=1&email=${encoded}#newsletter`;
  }
  return `${origin}/?unsubscribe=1#newsletter`;
}

function buildBrandedHtml(params: {
  subject: string;
  previewText: string;
  body: string;
  testflightUrl?: string;
  unsubscribeUrl: string;
  siteOrigin: string;
}): string {
  const paragraphs = params.body
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter(Boolean)
    .map(
      (block) =>
        `<p style="margin:0 0 18px;color:#f2e6ec;font-size:15px;line-height:1.7;">${escapeHtml(
          block
        ).replace(/\n/g, '<br />')}</p>`
    )
    .join('');

  const safePreview = params.previewText
    ? `<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${escapeHtml(
        params.previewText
      )}</div>`
    : '';

  const testflightBlock = params.testflightUrl
    ? `<tr>
        <td style="padding:0 32px 28px;">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#220718;border:1px solid rgba(255,175,214,0.22);border-radius:16px;">
            <tr>
              <td style="padding:20px 24px;">
                <p style="margin:0 0 4px;color:#ffafd6;font-size:11px;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;">iOS 18+ Early Access</p>
                <p style="margin:0 0 14px;color:#ffffff;font-size:15px;font-weight:700;line-height:1.4;">Join the Musica TestFlight Beta</p>
                <a href="${escapeHtml(params.testflightUrl)}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:11px 22px;background-color:#d2459a;background-image:linear-gradient(90deg,#d2459a,#ff2d7a);color:#ffffff;text-decoration:none;border-radius:999px;font-size:13px;font-weight:700;">Open in Apple TestFlight →</a>
              </td>
            </tr>
          </table>
        </td>
      </tr>`
    : '';

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>${escapeHtml(params.subject)}</title>
</head>
<body style="margin:0;padding:36px 16px;background-color:#0d0208;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#ffffff;">
  ${safePreview}
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;margin:0 auto;background-color:#160410;border:1px solid rgba(255,255,255,0.12);border-radius:24px;overflow:hidden;">
    <tr>
      <td style="padding:28px 32px 22px;background-color:#1f0616;border-bottom:1px solid rgba(255,255,255,0.08);">
        <p style="margin:0 0 8px;color:#ffafd6;font-size:12px;font-weight:600;letter-spacing:0.04em;">Musica · Cork, Ireland</p>
        <h1 style="margin:0;color:#ffffff;font-size:24px;line-height:1.25;font-weight:800;">${escapeHtml(
          params.subject
        )}</h1>
      </td>
    </tr>
    <tr>
      <td style="padding:28px 32px 16px;">
        ${paragraphs}
      </td>
    </tr>
    ${testflightBlock}
    <tr>
      <td style="padding:22px 32px 28px;border-top:1px solid rgba(255,255,255,0.08);color:rgba(255,255,255,0.55);font-size:12px;line-height:1.65;">
        <p style="margin:0 0 10px;">
          You received this email because you signed up for Musica download &amp; newsletter updates (<a href="${escapeHtml(
            params.siteOrigin
          )}" style="color:#ffafd6;text-decoration:none;">${escapeHtml(
            params.siteOrigin.replace(/^https?:\/\//, '')
          )}</a>).
        </p>
        <p style="margin:0;">
          Don’t want these updates anymore?
          <a href="${escapeHtml(
            params.unsubscribeUrl
          )}" target="_blank" rel="noopener noreferrer" style="display:inline-block;margin-left:6px;padding:4px 12px;border-radius:999px;border:1px solid rgba(255,255,255,0.2);color:#ffffff;text-decoration:none;font-weight:600;font-size:11px;">Unsubscribe</a>
        </p>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

function buildRawMimeMessage(params: {
  senderEmail: string;
  toEmail?: string;
  bccRecipients?: string[];
  subject: string;
  previewText: string;
  body: string;
  testflightUrl?: string;
  unsubscribeUrl: string;
  siteOrigin: string;
  customHtml?: string;
  customPlainText?: string;
}): string {
  const boundary = `musica_alt_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
  const tfLine = params.testflightUrl
    ? `\n\nOpen Musica in Apple TestFlight (iOS 18+):\n${params.testflightUrl}`
    : '';
  const footerText = `\n\n---\nYou received this email because you signed up for Musica updates.\nUnsubscribe anytime: ${params.unsubscribeUrl}`;
  const plainText =
    params.customPlainText ??
    (params.previewText
      ? `${params.previewText}\n\n${params.body}${tfLine}${footerText}`
      : `${params.body}${tfLine}${footerText}`);

  const html =
    params.customHtml ??
    buildBrandedHtml({
      subject: params.subject,
      previewText: params.previewText,
      body: params.body,
      testflightUrl: params.testflightUrl,
      unsubscribeUrl: params.unsubscribeUrl,
      siteOrigin: params.siteOrigin,
    });

  const safeSender = params.senderEmail.replace(/[\r\n<>]+/g, '').trim();
  const safeTo = params.toEmail
    ? params.toEmail.replace(/[\r\n<>]+/g, '').trim()
    : `Musica Newsletter <${safeSender}>`;

  const lines = [
    `From: Musica <${safeSender}>`,
    `To: ${safeTo}`,
    `Reply-To: Musica <${safeSender}>`,
    `List-Unsubscribe: <${params.unsubscribeUrl}>`,
  ];

  if (params.bccRecipients && params.bccRecipients.length > 0) {
    const safeBcc = params.bccRecipients
      .map((email) => email.replace(/[\r\n<>]+/g, '').trim())
      .filter(Boolean)
      .join(', ');
    if (safeBcc) {
      lines.push(`Bcc: ${safeBcc}`);
    }
  }

  lines.push(
    `Subject: ${encodeMimeHeader(params.subject)}`,
    'MIME-Version: 1.0',
    `Content-Type: multipart/alternative; boundary="${boundary}"`,
    '',
    `--${boundary}`,
    'Content-Type: text/plain; charset="UTF-8"',
    'Content-Transfer-Encoding: base64',
    '',
    toBase64Utf8(plainText),
    '',
    `--${boundary}`,
    'Content-Type: text/html; charset="UTF-8"',
    'Content-Transfer-Encoding: base64',
    '',
    toBase64Utf8(html),
    '',
    `--${boundary}--`
  );

  return toBase64UrlUtf8(lines.join('\r\n'));
}

export async function sendNewsletterViaGmail(
  params: GmailSendParams
): Promise<GmailSendResult> {
  const BATCH_SIZE = 50;
  let delivered = 0;
  let failed = 0;
  let authExpired = false;
  const errors: string[] = [];
  const siteOrigin = resolveSiteOrigin(params.siteOrigin);
  const genericUnsubscribeUrl = buildUnsubscribeUrl(siteOrigin);

  for (let i = 0; i < params.recipients.length; i += BATCH_SIZE) {
    const chunk = params.recipients.slice(i, i + BATCH_SIZE);
    const isSingleRecipient = chunk.length === 1;
    const unsubscribeUrl = isSingleRecipient
      ? buildUnsubscribeUrl(siteOrigin, chunk[0])
      : genericUnsubscribeUrl;

    const raw = buildRawMimeMessage({
      senderEmail: params.senderEmail,
      toEmail: isSingleRecipient ? chunk[0] : undefined,
      bccRecipients: isSingleRecipient ? undefined : chunk,
      subject: params.subject,
      previewText: params.previewText,
      body: params.body,
      testflightUrl: params.testflightUrl,
      unsubscribeUrl,
      siteOrigin,
    });

    const response = await fetch(
      'https://gmail.googleapis.com/gmail/v1/users/me/messages/send',
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${params.accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ raw }),
      }
    );

    if (response.ok) {
      delivered += chunk.length;
    } else {
      failed += chunk.length;
      if (response.status === 401 || response.status === 403) {
        authExpired = true;
      }
      let detail = `Gmail API HTTP ${response.status}`;
      try {
        const errJson = (await response.json()) as {
          error?: { message?: string };
        };
        if (errJson?.error?.message) {
          detail = errJson.error.message;
        }
      } catch {
        // Keep HTTP fallback
      }
      errors.push(detail);
      if (authExpired) {
        break;
      }
    }
  }

  return { delivered, failed, errors, authExpired };
}

export async function sendTestflightWelcomeViaGmail(params: {
  accessToken: string;
  senderEmail: string;
  recipientEmail: string;
  testflightUrl?: string;
  siteOrigin?: string;
}): Promise<GmailSendResult> {
  const tfUrl = params.testflightUrl?.trim() || DEFAULT_TESTFLIGHT_URL;
  const siteOrigin = resolveSiteOrigin(params.siteOrigin);
  const welcome = buildMusicaWelcomeEmail({
    recipientEmail: params.recipientEmail,
    testflightUrl: tfUrl,
    siteOrigin,
  });

  const raw = buildRawMimeMessage({
    senderEmail: params.senderEmail,
    toEmail: params.recipientEmail,
    subject: welcome.subject,
    previewText: welcome.previewText,
    body: welcome.text,
    testflightUrl: tfUrl,
    unsubscribeUrl: welcome.unsubscribeUrl,
    siteOrigin,
    customHtml: welcome.html,
    customPlainText: welcome.text,
  });

  const response = await fetch(
    'https://gmail.googleapis.com/gmail/v1/users/me/messages/send',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${params.accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ raw }),
    }
  );

  if (response.ok) {
    return { delivered: 1, failed: 0, errors: [], authExpired: false };
  }

  const authExpired = response.status === 401 || response.status === 403;
  let detail = `Gmail API HTTP ${response.status}`;
  try {
    const errJson = (await response.json()) as { error?: { message?: string } };
    if (errJson?.error?.message) {
      detail = errJson.error.message;
    }
  } catch {
    // Keep HTTP fallback
  }

  return { delivered: 0, failed: 1, errors: [detail], authExpired };
}
