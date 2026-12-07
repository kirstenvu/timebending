// Formulier onder de blog "De mooiste liefde begint bij jezelf" op meavia.nu.
// Een lezer deelt haar nummer. Het nummer en haar verhaal gaan als mail naar
// Kirsten. Het e-mailadres gaat alleen naar MailerLite (groep "Mijn nummer")
// als de lezer daar zelf het vinkje voor aanzet.

let nodemailer = null;
try { nodemailer = require('nodemailer'); } catch (e) { nodemailer = null; }

const GROEP = '206203212805440837'; // MailerLite-groep "Mijn nummer"

function esc(s) {
  return String(s || '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ ok: false, error: 'Method not allowed' });

  let b = req.body;
  try { if (typeof b === 'string') b = JSON.parse(b); } catch (e) { b = {}; }
  b = b || {};
  if (b.website) return res.status(200).json({ ok: true }); // spamval
  const naam = String(b.naam || '').trim().slice(0, 80);
  const email = String(b.email || '').trim().slice(0, 160);
  const nummer = String(b.nummer || '').trim().slice(0, 200);
  const verhaal = String(b.verhaal || '').trim().slice(0, 3000);
  const ja = b.toestemming === true;
  if (!nummer) return res.status(400).json({ ok: false, error: 'Vul eerst je nummer in.' });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ ok: false, error: 'Vul een geldig e-mailadres in.' });

  let gemaild = false, inLijst = false;

  if (nodemailer && process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
    try {
      const port = Number(process.env.SMTP_PORT) || 465;
      const t = nodemailer.createTransport({ host: process.env.SMTP_HOST, port, secure: port === 465, auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } });
      await t.sendMail({
        from: `"meavia.nu" <${process.env.SMTP_USER}>`,
        to: process.env.SMTP_USER,
        replyTo: email,
        subject: 'Nieuw nummer via je blog: ' + nummer.slice(0, 80),
        text: `Nummer: ${nummer}\n\nVerhaal:\n${verhaal || '(geen verhaal)'}\n\nVan: ${naam || '(geen naam)'} <${email}>\nMails van jou ontvangen: ${ja ? 'ja, staat in MailerLite-groep Mijn nummer' : 'nee'}\n\nVerstuurd via de blog De mooiste liefde begint bij jezelf.`,
        html: `<div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.6;color:#333"><p><b>Nummer:</b> ${esc(nummer)}</p><p><b>Verhaal:</b><br>${verhaal ? esc(verhaal).replace(/\n/g, '<br>') : '<i>(geen verhaal)</i>'}</p><p><b>Van:</b> ${esc(naam || '(geen naam)')} &lt;${esc(email)}&gt;</p><p><b>Mails van jou ontvangen:</b> ${ja ? 'ja, staat in MailerLite-groep Mijn nummer' : 'nee'}</p><p style="color:#888;font-size:13px">Verstuurd via de blog De mooiste liefde begint bij jezelf.</p></div>`,
      });
      gemaild = true;
    } catch (e) { console.error('blog-nummer mail fout', e && e.message); }
  }

  if (ja && process.env.MAILERLITE_API_KEY) {
    try {
      const r = await fetch('https://connect.mailerlite.com/api/subscribers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json', Authorization: `Bearer ${process.env.MAILERLITE_API_KEY}` },
        body: JSON.stringify({ email, fields: naam ? { name: naam } : {}, groups: [GROEP] }),
      });
      inLijst = r.ok;
      if (!r.ok) console.error('blog-nummer mailerlite', r.status, await r.text());
    } catch (e) { console.error('blog-nummer mailerlite fout', e && e.message); }
  }

  if (!gemaild && !inLijst) return res.status(503).json({ ok: false, error: 'Versturen lukt nu even niet.' });
  return res.status(200).json({ ok: true });
};
