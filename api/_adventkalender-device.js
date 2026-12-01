// Hulpfuncties voor het "vertrouwd apparaat"-cookie van de Adventkalender.
// Het cookie bevat alleen het e-mailadres plus een handtekening (HMAC), zodat
// niemand het zelf kan namaken. Sleutel: ADVENTKALENDER_WEBHOOK_SECRET (staat
// al in Vercel). Geen apparaatgegevens, geen inhoud van wat iemand invult.

const crypto = require('crypto');

const COOKIE_NAME = 'ak_dev';
const MAX_AGE_S = 60 * 24 * 60 * 60; // 60 dagen

function sign(value) {
  // Sleutel voor de handtekening. Valt terug op de MailerLite-sleutel, die
  // zeker in Vercel staat, zodat het onthouden van het apparaat altijd werkt.
  const secret = process.env.ADVENTKALENDER_WEBHOOK_SECRET || process.env.MAILERLITE_API_KEY;
  if (!secret) return null;
  return crypto.createHmac('sha256', secret).update(value).digest('base64url');
}

function makeDeviceCookie(email) {
  const payload = Buffer.from(String(email).toLowerCase()).toString('base64url');
  const sig = sign(payload);
  if (!sig) return null;
  return `${COOKIE_NAME}=${payload}.${sig}; Max-Age=${MAX_AGE_S}; Path=/; HttpOnly; Secure; SameSite=Lax`;
}

function readDeviceCookie(cookieHeader) {
  const match = String(cookieHeader || '').split(/;\s*/).find(c => c.startsWith(COOKIE_NAME + '='));
  if (!match) return null;
  const [payload, sig] = match.slice(COOKIE_NAME.length + 1).split('.');
  if (!payload || !sig) return null;
  const expected = sign(payload);
  if (!expected) return null;
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  return Buffer.from(payload, 'base64url').toString();
}

module.exports = { makeDeviceCookie, readDeviceCookie, COOKIE_NAME, MAX_AGE_S };
