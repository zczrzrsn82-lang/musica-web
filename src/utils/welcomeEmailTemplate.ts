/**
 * Shared dark glassmorphic HTML + plain-text welcome email template for Musica.
 * Pure TypeScript (safe for both Node.js server.ts and browser Vite builds).
 */

export const DEFAULT_PUBLIC_TESTFLIGHT_URL =
  'https://apps.apple.com/app/testflight/id899247664';

export const WELCOME_EMAIL_SUBJECT =
  'Welcome to Musica — Your TestFlight Invite is Ready';

export const WELCOME_EMAIL_PREVIEW =
  'Your Apple TestFlight link is inside, plus App Store launch alerts and Musica newsletters.';

export function escapeEmailHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function buildWelcomeUnsubscribeUrl(
  siteOrigin: string,
  recipientEmail?: string
): string {
  const cleanOrigin = siteOrigin.trim().replace(/\/+$/, '') || 'https://musica.irish';
  if (recipientEmail && recipientEmail.trim()) {
    const encoded = encodeURIComponent(recipientEmail.trim().toLowerCase());
    return `${cleanOrigin}/?unsubscribe=1&email=${encoded}#newsletter`;
  }
  return `${cleanOrigin}/?unsubscribe=1#newsletter`;
}

export interface WelcomeEmailContent {
  subject: string;
  previewText: string;
  text: string;
  html: string;
  unsubscribeUrl: string;
}

export function buildMusicaWelcomeEmail(params: {
  recipientEmail?: string;
  testflightUrl?: string;
  siteOrigin?: string;
}): WelcomeEmailContent {
  const siteOrigin =
    (params.siteOrigin || 'https://musica.irish').trim().replace(/\/+$/, '');
  const displayDomain = siteOrigin.replace(/^https?:\/\//, '');
  const testflightUrl =
    (params.testflightUrl || DEFAULT_PUBLIC_TESTFLIGHT_URL).trim();
  const unsubscribeUrl = buildWelcomeUnsubscribeUrl(siteOrigin, params.recipientEmail);

  const safeSubject = escapeEmailHtml(WELCOME_EMAIL_SUBJECT);
  const safePreview = escapeEmailHtml(WELCOME_EMAIL_PREVIEW);
  const safeTfUrl = escapeEmailHtml(testflightUrl);
  const safeOrigin = escapeEmailHtml(siteOrigin);
  const safeDisplayDomain = escapeEmailHtml(displayDomain);
  const safeUnsubUrl = escapeEmailHtml(unsubscribeUrl);

  const text = [
    WELCOME_EMAIL_SUBJECT,
    '',
    'Thanks for signing up for Musica — we are excited to have you with us from Cork, Ireland.',
    '',
    '01. Your TestFlight Link',
    'Install the Apple TestFlight app on an iPhone running iOS 18+, then open your invite link below to join the Musica beta:',
    testflightUrl,
    '',
    '02. Launch Day Notification',
    'You are on our early-access list. As soon as Musica officially launches on the App Store, we will send you a direct notification so you can be among the first to download it.',
    '',
    '03. Musica Newsletters',
    'You will also receive occasional studio dispatches from Cork covering Sound Map updates, Live Atmosphere moods, and Musica Room releases.',
    '',
    '---',
    `You received this email because you signed up for Musica updates at ${displayDomain}.`,
    `Unsubscribe anytime: ${unsubscribeUrl}`,
  ].join('\n');

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>${safeSubject}</title>
</head>
<body style="margin:0;padding:36px 16px;background-color:#0d0208;font-family:'Plus Jakarta Sans',-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#ffffff;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;">${safePreview}</div>
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;margin:0 auto;background-color:#160410;background-image:radial-gradient(circle at 50% 0%,rgba(210,69,154,0.22) 0%,rgba(22,4,16,0) 58%);border:1px solid rgba(255,255,255,0.12);border-radius:24px;overflow:hidden;">
    <tr>
      <td style="padding:32px 32px 24px;border-bottom:1px solid rgba(255,255,255,0.08);">
        <table role="presentation" cellspacing="0" cellpadding="0" style="margin-bottom:20px;">
          <tr>
            <td style="vertical-align:middle;padding-right:10px;">
              <div style="width:32px;height:32px;border-radius:999px;background-color:#3a0d29;border:1px solid rgba(255,175,214,0.3);text-align:center;line-height:32px;color:#ffafd6;font-size:15px;font-weight:700;">&#9835;</div>
            </td>
            <td style="vertical-align:middle;font-size:13px;color:rgba(255,255,255,0.72);">
              <strong style="color:#ffffff;font-weight:700;">Musica</strong>
              <span style="color:rgba(255,255,255,0.35);padding:0 6px;">&middot;</span>
              <span>Cork, Ireland</span>
            </td>
          </tr>
        </table>
        <h1 style="margin:0 0 12px;color:#ffffff;font-size:26px;line-height:1.2;font-weight:800;letter-spacing:-0.02em;">${safeSubject}</h1>
        <p style="margin:0;color:rgba(255,255,255,0.76);font-size:15px;line-height:1.65;">
          Thanks for joining Musica. Your early-access invite is ready below, and here is everything you can expect from us next.
        </p>
      </td>
    </tr>

    <tr>
      <td style="padding:26px 32px;border-bottom:1px solid rgba(255,255,255,0.08);">
        <p style="margin:0 0 14px;color:#ffffff;font-size:15px;font-weight:700;letter-spacing:-0.01em;">01. Your TestFlight Link</p>
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#24081b;border:1px solid rgba(255,175,214,0.22);border-radius:16px;">
          <tr>
            <td style="padding:22px 24px;text-align:center;">
              <p style="margin:0 0 14px;color:rgba(255,255,255,0.82);font-size:14px;line-height:1.55;">
                Install Apple TestFlight on an iPhone running iOS 18+, then tap below to access the Musica beta build.
              </p>
              <a href="${safeTfUrl}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:12px 26px;background-color:#d2459a;background-image:linear-gradient(90deg,#d2459a,#ff2d7a);color:#ffffff;text-decoration:none;border-radius:999px;font-size:14px;font-weight:700;">Open in Apple TestFlight &rarr;</a>
            </td>
          </tr>
        </table>
      </td>
    </tr>

    <tr>
      <td style="padding:24px 32px;border-bottom:1px solid rgba(255,255,255,0.08);">
        <p style="margin:0 0 6px;color:#ffffff;font-size:15px;font-weight:700;letter-spacing:-0.01em;">02. Launch Day Notification</p>
        <p style="margin:0;color:rgba(255,255,255,0.72);font-size:14px;line-height:1.65;">
          You are on our early-access list and will be among the first notified the moment Musica officially launches on the App Store.
        </p>
      </td>
    </tr>

    <tr>
      <td style="padding:24px 32px;border-bottom:1px solid rgba(255,255,255,0.08);">
        <p style="margin:0 0 6px;color:#ffffff;font-size:15px;font-weight:700;letter-spacing:-0.01em;">03. Musica Newsletters</p>
        <p style="margin:0;color:rgba(255,255,255,0.72);font-size:14px;line-height:1.65;">
          You will also receive occasional studio dispatches from Cork covering new Sound Map updates, Live Atmosphere moods, and Musica Room release notes.
        </p>
      </td>
    </tr>

    <tr>
      <td style="padding:22px 32px 28px;">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
          <tr>
            <td style="vertical-align:middle;color:rgba(255,255,255,0.52);font-size:12px;line-height:1.6;padding-right:16px;">
              You received this email because you signed up for Musica updates at
              <a href="${safeOrigin}" style="color:#ffafd6;text-decoration:none;">${safeDisplayDomain}</a>.
            </td>
            <td style="vertical-align:middle;text-align:right;white-space:nowrap;">
              <a href="${safeUnsubUrl}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:7px 16px;border-radius:999px;border:1px solid rgba(255,255,255,0.22);color:#ffffff;text-decoration:none;font-size:12px;font-weight:600;">Unsubscribe</a>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  return {
    subject: WELCOME_EMAIL_SUBJECT,
    previewText: WELCOME_EMAIL_PREVIEW,
    text,
    html,
    unsubscribeUrl,
  };
}

export interface CampaignEmailContent {
  subject: string;
  previewText: string;
  text: string;
  html: string;
  unsubscribeUrl: string;
}

export function buildMusicaCampaignEmail(params: {
  subject: string;
  previewText?: string;
  body: string;
  testflightUrl?: string;
  recipientEmail?: string;
  siteOrigin?: string;
}): CampaignEmailContent {
  const siteOrigin =
    (params.siteOrigin || 'https://musica.irish').trim().replace(/\/+$/, '');
  const displayDomain = siteOrigin.replace(/^https?:\/\//, '');
  const cleanSubject = params.subject.replace(/[\r\n]+/g, ' ').trim();
  const cleanPreview = (params.previewText || '').replace(/[\r\n]+/g, ' ').trim();
  const cleanBody = params.body.trim();
  const cleanTfUrl = params.testflightUrl?.trim() || '';
  const unsubscribeUrl = buildWelcomeUnsubscribeUrl(siteOrigin, params.recipientEmail);

  const paragraphs = cleanBody
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter(Boolean)
    .map(
      (block) =>
        `<p style="margin:0 0 18px;color:#f2e6ec;font-size:15px;line-height:1.7;">${escapeEmailHtml(
          block
        ).replace(/\n/g, '<br />')}</p>`
    )
    .join('');

  const safePreview = cleanPreview
    ? `<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${escapeEmailHtml(
        cleanPreview
      )}</div>`
    : '';

  const testflightBlock = cleanTfUrl
    ? `<tr>
        <td style="padding:0 32px 28px;">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#220718;border:1px solid rgba(255,175,214,0.22);border-radius:16px;">
            <tr>
              <td style="padding:20px 24px;">
                <p style="margin:0 0 4px;color:#ffafd6;font-size:11px;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;">iOS 18+ Early Access</p>
                <p style="margin:0 0 14px;color:#ffffff;font-size:15px;font-weight:700;line-height:1.4;">Join the Musica TestFlight Beta</p>
                <a href="${escapeEmailHtml(cleanTfUrl)}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:11px 22px;background-color:#d2459a;background-image:linear-gradient(90deg,#d2459a,#ff2d7a);color:#ffffff;text-decoration:none;border-radius:999px;font-size:13px;font-weight:700;">Open in Apple TestFlight &rarr;</a>
              </td>
            </tr>
          </table>
        </td>
      </tr>`
    : '';

  const tfTextLine = cleanTfUrl
    ? `\n\nOpen Musica in Apple TestFlight (iOS 18+):\n${cleanTfUrl}`
    : '';
  const footerText = `\n\n---\nYou received this email because you signed up for Musica updates at ${displayDomain}.\nUnsubscribe anytime: ${unsubscribeUrl}`;
  const text = cleanPreview
    ? `${cleanPreview}\n\n${cleanBody}${tfTextLine}${footerText}`
    : `${cleanBody}${tfTextLine}${footerText}`;

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>${escapeEmailHtml(cleanSubject)}</title>
</head>
<body style="margin:0;padding:36px 16px;background-color:#0d0208;font-family:'Plus Jakarta Sans',-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#ffffff;">
  ${safePreview}
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;margin:0 auto;background-color:#160410;border:1px solid rgba(255,255,255,0.12);border-radius:24px;overflow:hidden;">
    <tr>
      <td style="padding:28px 32px 22px;background-color:#1f0616;border-bottom:1px solid rgba(255,255,255,0.08);">
        <p style="margin:0 0 8px;color:#ffafd6;font-size:12px;font-weight:600;letter-spacing:0.04em;">Musica &middot; Cork, Ireland</p>
        <h1 style="margin:0;color:#ffffff;font-size:24px;line-height:1.25;font-weight:800;">${escapeEmailHtml(
          cleanSubject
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
          You received this email because you signed up for Musica download &amp; newsletter updates (<a href="${escapeEmailHtml(
            siteOrigin
          )}" style="color:#ffafd6;text-decoration:none;">${escapeEmailHtml(displayDomain)}</a>).
        </p>
        <p style="margin:0;">
          Don&rsquo;t want these updates anymore?
          <a href="${escapeEmailHtml(
            unsubscribeUrl
          )}" target="_blank" rel="noopener noreferrer" style="display:inline-block;margin-left:6px;padding:4px 12px;border-radius:999px;border:1px solid rgba(255,255,255,0.2);color:#ffffff;text-decoration:none;font-weight:600;font-size:11px;">Unsubscribe</a>
        </p>
      </td>
    </tr>
  </table>
</body>
</html>`;

  return {
    subject: cleanSubject,
    previewText: cleanPreview,
    text,
    html,
    unsubscribeUrl,
  };
}

