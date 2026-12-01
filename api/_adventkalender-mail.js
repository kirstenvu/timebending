// Verstuurt de inlogcode van de Adventkalender rechtstreeks vanuit Kirstens
// eigen mailbox (kirsten@meavia.nu bij Vimexx), dus NIET via MailerLite.
// Daardoor geldt de MailerLite-grens van 1 mail per 24 uur niet meer:
// een koper kan zo vaak een code aanvragen als ze wil.
//
// Werkt alleen als deze omgevingsvariabelen in Vercel staan:
//   SMTP_HOST   mailserver van Vimexx (bijv. mail.meavia.nu)
//   SMTP_PORT   465
//   SMTP_USER   kirsten@meavia.nu
//   SMTP_PASS   wachtwoord van die mailbox
// Staan ze er (nog) niet, dan valt alles terug op de oude MailerLite-route.

let nodemailer = null;
try { nodemailer = require('nodemailer'); } catch (e) { nodemailer = null; }

function smtpConfigured() {
  return !!(nodemailer && process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
}

function escapeHtml(s) {
  return String(s || '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function buildHtml(name, code) {
  const hoi = name ? `Hoi ${escapeHtml(name)},` : 'Hoi,';
  return `<!DOCTYPE html><html><body style="margin:0;padding:0;background:#F6F1F9;">
<table width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#F6F1F9;"><tr><td align="center" style="padding:24px 8px;">
<table width="560" cellpadding="0" cellspacing="0" border="0" style="max-width:560px;width:100%;background:#ffffff;border-radius:14px;">
<tr><td align="center" style="padding:36px 40px 10px 40px;"><img src="https://storage.mlcdn.com/account_image/1098350/ZeEowC26JNiJKrC3WLgTKSsQw5NBjHCubli95yod.png" width="100" alt="Timebending" style="display:block;"></td></tr>
<tr><td style="padding:20px 40px 0 40px;font-family:Arial,Helvetica,sans-serif;color:#3d3d3d;font-size:16px;line-height:160%;">
<p style="margin:0 0 16px 0;">${hoi}</p>
<p style="margin:0 0 20px 0;">Hier is je inlogcode voor je Timebending&reg; Adventkalender:</p>
</td></tr>
<tr><td align="center" style="padding:0 40px;"><div style="display:inline-block;font-family:Georgia,'Times New Roman',serif;font-size:36px;letter-spacing:8px;color:#7b2fbe;font-weight:bold;background:#F6F1F9;border-radius:12px;padding:16px 28px;">${code}</div></td></tr>
<tr><td style="padding:22px 40px 0 40px;font-family:Arial,Helvetica,sans-serif;color:#3d3d3d;font-size:16px;line-height:160%;">
<p style="margin:0 0 16px 0;">Vul deze code in op het scherm waar je hem aanvroeg. Hij werkt &eacute;&eacute;n keer, op dit apparaat. Daarna onthoudt de kalender je.</p>
<p style="margin:0;"><a href="https://timebending.vercel.app/adventkalender" style="color:#7b2fbe;">Open de kalender</a></p>
</td></tr>
<tr><td style="padding:26px 40px 36px 40px;font-family:Georgia,'Times New Roman',serif;color:#7b2fbe;font-size:20px;font-style:italic;">Fijn dat je er bent!</td></tr>
</table></td></tr></table></body></html>`;
}

function buildText(name, code) {
  return `${name ? 'Hoi ' + name + ',' : 'Hoi,'}\n\nHier is je inlogcode voor je Timebending® Adventkalender: ${code}\n\nVul deze code in op het scherm waar je hem aanvroeg. Hij werkt één keer, op dit apparaat. Daarna onthoudt de kalender je.\n\nhttps://timebending.vercel.app/adventkalender\n\nFijn dat je er bent!\nKirsten`;
}

async function sendCodeMail(email, name, code) {
  if (!smtpConfigured()) return false;
  const port = Number(process.env.SMTP_PORT) || 465;
  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure: port === 465,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  });
  await transporter.sendMail({
    from: `"Kirsten van Ulden" <${process.env.SMTP_USER}>`,
    to: email,
    subject: 'Jouw inlogcode voor de Adventkalender',
    text: buildText(name, code),
    html: buildHtml(name, code),
  });
  return true;
}

module.exports = { smtpConfigured, sendCodeMail };
