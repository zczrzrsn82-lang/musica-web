/**
 * Client-side Gmail API newsletter dispatcher.
 * Uses the user's in-memory OAuth access token (gmail.send scope) to send
 * branded multipart/alternative HTML + plain-text emails via Gmail API.
 */

export interface GmailSendParams {
  accessToken: string;
  senderEmail: string;
  recipients: string[];
  subject: string;
  previewText: string;
  body: string;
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
  // Pure printable ASCII needs no RFC 2047 encoding
  if (/^[\x20-\x7E]*$/.test(clean)) {
    return clean;
  }
  return `=?UTF-8?B?${toBase64Utf8(clean)}?=`;
}

function buildBrandedHtml(subject: string, previewText: string, body: string): string {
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
        You received this email because you signed up for Musica updates. Reply to this email anytime to unsubscribe.
      </td>
    </tr>
  </table>
</body>
</html>`;
}

function buildRawMimeMessage(params: {
  senderEmail: string;
  bccRecipients: string[];
  subject: string;
  previewText: string;
  body: string;
}): string {
  const boundary = `musica_alt_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
  const plainText = params.previewText
    ? `${params.previewText}\n\n${params.body}\n\n---\nYou received this email because you signed up for Musica updates. Reply to this email anytime to unsubscribe.`
    : `${params.body}\n\n---\nYou received this email because you signed up for Musica updates. Reply to this email anytime to unsubscribe.`;

  const html = buildBrandedHtml(params.subject, params.previewText, params.body);
  const safeSender = params.senderEmail.replace(/[\r\n<>]+/g, '').trim();
  const safeBcc = params.bccRecipients
    .map((email) => email.replace(/[\r\n<>]+/g, '').trim())
    .filter(Boolean)
    .join(', ');

  const lines = [
    `From: Musica <${safeSender}>`,
    `To: Musica Newsletter <${safeSender}>`,
    `Reply-To: Musica <${safeSender}>`,
    `Bcc: ${safeBcc}`,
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
    `--${boundary}--`,
  ];

  return toBase64UrlUtf8(lines.join('\r\n'));
}

export async function sendNewsletterViaGmail(
  params: GmailSendParams
): Promise<GmailSendResult> {
  // Send in BCC chunks of 50 to protect subscriber privacy and respect Gmail limits
  const BATCH_SIZE = 50;
  let delivered = 0;
  let failed = 0;
  let authExpired = false;
  const errors: string[] = [];

  for (let i = 0; i < params.recipients.length; i += BATCH_SIZE) {
    const chunk = params.recipients.slice(i, i + BATCH_SIZE);
    const raw = buildRawMimeMessage({
      senderEmail: params.senderEmail,
      bccRecipients: chunk,
      subject: params.subject,
      previewText: params.previewText,
      body: params.body,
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
