// Vercel serverless function: checkt bij het openen van de Adventkalender of
// dit apparaat al eerder is ingelogd (vertrouwd-apparaat-cookie, gezet door
// api/adventkalender-verify.js). Zo blijft iemand op hetzelfde apparaat
// ingelogd, ook als de browser zijn lokale opslag heeft opgeruimd.
// Het cookie wordt bij elk bezoek verlengd (weer 60 dagen).

const { readDeviceCookie, makeDeviceCookie } = require('./_adventkalender-device');

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'GET' && req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }
  const email = readDeviceCookie(req.headers.cookie);
  if (!email) return res.status(200).json({ ok: true, valid: false });
  const refreshed = makeDeviceCookie(email);
  if (refreshed) res.setHeader('Set-Cookie', refreshed);
  // Alleen als de kalender er om vraagt (?naam=1) de voornaam ophalen. Lukt dat
  // niet snel, dan gewoon zonder naam verder: inloggen mag hier nooit op wachten.
  let name = '';
  const wilNaam = /[?&]naam=1\b/.test(req.url || '');
  const apiKey = process.env.MAILERLITE_API_KEY;
  if (wilNaam && apiKey) {
    try {
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), 2500);
      const r = await fetch(`https://connect.mailerlite.com/api/subscribers/${encodeURIComponent(email)}`, {
        headers: { Accept: 'application/json', Authorization: `Bearer ${apiKey}` },
        signal: ctrl.signal,
      });
      clearTimeout(t);
      if (r.ok) {
        const sub = await r.json();
        const f = (sub && sub.data && sub.data.fields) || {};
        name = String(f.name || '').trim().split(/\s+/)[0].slice(0, 40);
      }
    } catch (e) { /* geen naam, geen probleem */ }
  }
  return res.status(200).json({ ok: true, valid: true, name });
};
