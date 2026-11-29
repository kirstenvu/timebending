// Vercel serverless function: stap 2 van het inloggen bij de Timebending®
// Adventkalender. Checkt de eenmalige inlogcode die api/adventkalender-request-code.js
// net per mail heeft verstuurd. Geldig voor 10 minuten en maar één keer te
// gebruiken; daarna moet er een nieuwe code aangevraagd worden.
//
// Vereiste omgevingsvariabele: MAILERLITE_API_KEY (zelfde als de andere functies)

function normalizeCode(code) {
  return String(code || '').trim().replace(/[^0-9]/g, '');
}

module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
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
    const storedOtp = normalizeCode(fields.ak_otp);
    const expires = Number(fields.ak_otp_expires) || 0;
    const notExpired = Date.now() < expires;
    const valid = storedOtp.length === 6 && storedOtp === code && notExpired;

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
        body: JSON.stringify({ fields: { ak_otp: '', ak_otp_expires: 0, ak_devices: currentCount + 1 } }),
      }).catch(() => {});
    }

    return res.status(200).json({ ok: true, valid });
  } catch (error) {
    console.error('Adventkalender verify error:', error.message);
    return res.status(200).json({ ok: true, valid: false });
  }
};
