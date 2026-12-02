// Vercel serverless function: stap 2 van het inloggen bij de Timebending®
// Adventkalender. Checkt de eenmalige inlogcode die api/adventkalender-request-code.js
// per mail heeft verstuurd. Eén keer te gebruiken (dus op één apparaat).
// Na een geslaagde login zet deze functie een "vertrouwd apparaat"-cookie
// (HttpOnly, door de server gezet, 60 dagen). Die blijft ook staan als de
// browser zijn lokale opslag opruimt (Safari doet dat soms), zodat iemand op
// hetzelfde apparaat niet opnieuw hoeft in te loggen.
//
// Vereiste omgevingsvariabele: MAILERLITE_API_KEY (zelfde als de andere functies)

const { makeDeviceCookie } = require('./_adventkalender-device');

function normalizeCode(code) {
  return String(code || '').trim().replace(/[^0-9]/g, '');
}

module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', 'https://timebending.vercel.app');
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ ok: false, error: 'Method not allowed' });

  const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
  const email = String((body && body.email) || '').trim().toLowerCase();
  const code = normalizeCode(body && body.code);

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || code.length !== 6) {
    return res.status(200).json({ ok: true, valid: false });
  }

  const apiKey = process.env.MAILERLITE_API_KEY;
  if (!apiKey) {
    console.error('Adventkalender verify: MAILERLITE_API_KEY ontbreekt.');
    return res.status(500).json({ ok: false, error: 'Niet geconfigureerd' });
  }

  try {
    const lookupRes = await fetch(`https://connect.mailerlite.com/api/subscribers/${encodeURIComponent(email)}`, {
      headers: { Accept: 'application/json', Authorization: `Bearer ${apiKey}` },
    });

    if (lookupRes.status === 404) {
      return res.status(200).json({ ok: true, valid: false });
    }
    if (!lookupRes.ok) {
      console.error('Adventkalender verify: MailerLite lookup mislukt:', lookupRes.status);
      return res.status(200).json({ ok: true, valid: false });
    }

    const subscriber = await lookupRes.json();
    const fields = (subscriber && subscriber.data && subscriber.data.fields) || {};
    // Twee soorten codes: ak_code (eigen mailbox, nieuw) en ak_otp (oude
    // MailerLite-route, voor codes die al verstuurd zijn).
    const directCode = normalizeCode(fields.ak_code);
    const directValid = directCode.length === 6 && directCode === code && Date.now() < (Number(fields.ak_code_expires) || 0);
    const storedOtp = normalizeCode(fields.ak_otp);
    const expires = Number(fields.ak_otp_expires) || 0;
    const notExpired = Date.now() < expires;
    const oldValid = storedOtp.length === 6 && storedOtp === code && notExpired;
    const valid = directValid || oldValid;

    if (valid) {
      const currentCount = Number(fields.ak_devices) || 0;
      // Code meteen leegmaken zodat hij maar één keer te gebruiken is, en het
      // aantal geslaagde logins ophogen (geen apparaatgegevens, alleen een
      // teller) zodat gedeeld gebruik zichtbaar blijft.
      fetch(`https://connect.mailerlite.com/api/subscribers/${encodeURIComponent(email)}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        // ak_otp_expires blijft staan: dat is ook het moment waarop er weer
        // een nieuwe code gemaild kan worden (MailerLite: 1x per 24 uur).
        body: JSON.stringify({ fields: directValid
          ? { ak_code: '', ak_devices: currentCount + 1 }
          : { ak_otp: '', ak_devices: currentCount + 1 } }),
      }).catch(() => {});
    }

    if (valid) {
      const cookie = makeDeviceCookie(email);
      if (cookie) res.setHeader('Set-Cookie', cookie);
    }

    // Voornaam meesturen, zodat de kalender iemand persoonlijk kan aanspreken (bijv. "Galerie Marieke").
    const name = valid ? String(fields.name || '').trim().split(/\s+/)[0].slice(0, 40) : '';
    return res.status(200).json({ ok: true, valid, name });
  } catch (error) {
    console.error('Adventkalender verify error:', error.message);
    return res.status(200).json({ ok: true, valid: false });
  }
};
