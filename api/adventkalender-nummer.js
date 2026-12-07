// Dag 9 van de Adventkalender: een koper stuurt haar eigen nummer (en eventueel
// haar verhaal erbij) naar Kirsten. Er wordt niets opgeslagen: het gaat als mail
// naar kirsten@meavia.nu, met het e-mailadres van de koper erbij (uit het
// vertrouwd-apparaat-cookie), zodat Kirsten weet wie het stuurde.
// Gebruikt dezelfde SMTP-instellingen als de inlogcode (zie _adventkalender-mail.js).

const { readDeviceCookie } = require('./_adventkalender-device');

let nodemailer = null;
try { nodemailer = require('nodemailer'); } catch (e) { nodemailer = null; }

function esc(s) {
  return String(s || '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ ok: false, error: 'Method not allowed' });
  let body = req.body;
  try { if (typeof body === 'string') body = JSON.parse(body); } catch (e) { body = {}; }
  const nummer = String((body && body.nummer) || '').trim().slice(0, 200);
  const verhaal = String((body && body.verhaal) || '').trim().slice(0, 3000);
  if (!nummer) return res.status(400).json({ ok: false, error: 'Vul eerst je nummer in.' });

  if (!(nodemailer && process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS)) {
    return res.status(503).json({ ok: false, error: 'Versturen lukt nu even niet. Probeer het later nog eens.' });
  }
  const van = readDeviceCookie(req.headers.cookie) || '';
  const port = Number(process.env.SMTP_PORT) || 465;
  try {
    const t = nodemailer.createTransport({
      host: process.env.SMTP_HOST, port, secure: port === 465,
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    });
    await t.sendMail({
      from: `"Timebending Adventkalender" <${process.env.SMTP_USER}>`,
      to: process.env.SMTP_USER,
      replyTo: van || undefined,
      subject: 'Nieuw nummer voor je playlist: ' + nummer.slice(0, 80),
      text: `Nummer: ${nummer}\n\nVerhaal:\n${verhaal || '(geen verhaal)'}\n\nVan: ${van || 'onbekend (voorproef of niet ingelogd)'}\n\nVerstuurd vanuit dag 9 van de Timebending® Adventkalender.`,
      html: `<div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.6;color:#333">
<p><b>Nummer:</b> ${esc(nummer)}</p>
<p><b>Verhaal:</b><br>${verhaal ? esc(verhaal).replace(/\n/g, '<br>') : '<i>(geen verhaal)</i>'}</p>
<p><b>Van:</b> ${van ? esc(van) : 'onbekend (voorproef of niet ingelogd)'}</p>
<p style="color:#888;font-size:13px">Verstuurd vanuit dag 9 van de Timebending&reg; Adventkalender.</p></div>`,
    });
    return res.status(200).json({ ok: true });
  } catch (e) {
    console.error('nummer mail fout', e && e.message);
    return res.status(500).json({ ok: false, error: 'Versturen lukt nu even niet. Probeer het later nog eens.' });
  }
};
