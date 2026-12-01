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
  return res.status(200).json({ ok: true, valid: true });
};
