// Dag 22 van de Adventkalender: de brief op je verjaardag.
// Verzegelen: de brief wordt versleuteld en gaat als verzegelde code terug naar de koper, die hem
// in een link in haar eigen agenda zet. Openen: de brief komt pas tevoorschijn als het in Nederland
// echt haar verjaardag is (de klok van de server telt, die van haar telefoon niet).
// Er wordt niets opgeslagen: geen brief, geen datum, geen naam.
// Draait via api/nummer.js met ?bron=brief (Hobby-plan staat max. 12 functies toe).
//
// LET OP: verander de sleutel hieronder niet zolang er nog brieven dicht liggen (tot eind 2027),
// want met een andere sleutel gaan ze nooit meer open.

const crypto = require('crypto');
const zlib = require('zlib');

const MAX = 900;
const MAANDEN = ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december'];

// De eerste letter van de code onthoudt welke sleutel gebruikt is.
const SLEUTELS = { a: 'BRIEF_SLEUTEL', b: 'ADVENTKALENDER_WEBHOOK_SECRET' };
function sleutel(soort) {
  const geheim = process.env[SLEUTELS[soort]];
  return geheim ? crypto.createHash('sha256').update('verjaardagsbrief:' + geheim).digest() : null;
}

function vandaag() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Amsterdam', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
}
const schrikkel = j => (j % 4 === 0 && j % 100 !== 0) || j % 400 === 0;
const iso = (j, m, d) => j + '-' + String(m).padStart(2, '0') + '-' + String(d).padStart(2, '0');
function volgende(dag, maand, nu) {
  let jaar = +nu.slice(0, 4);
  const datum = j => iso(j, maand, dag === 29 && maand === 2 && !schrikkel(j) ? 28 : dag);
  if (datum(jaar) <= nu) jaar++;
  return datum(jaar);
}
const mooi = (s, jaar) => { const [j, m, d] = s.split('-').map(Number); return d + ' ' + MAANDEN[m - 1] + (jaar ? ' ' + j : ''); };

function verzegel(inhoud) {
  const soort = Object.keys(SLEUTELS).find(s => sleutel(s));
  if (!soort) throw new Error('Geen sleutel voor de verjaardagsbrief in Vercel.');
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv('aes-256-gcm', sleutel(soort), iv);
  const dicht = Buffer.concat([c.update(zlib.deflateRawSync(Buffer.from(JSON.stringify(inhoud)))), c.final()]);
  return soort + Buffer.concat([iv, c.getAuthTag(), dicht]).toString('base64url');
}
function ontzegel(code) {
  const k = Object.prototype.hasOwnProperty.call(SLEUTELS, code[0]) && sleutel(code[0]);
  if (!k) return null;
  try {
    const b = Buffer.from(code.slice(1), 'base64url');
    const c = crypto.createDecipheriv('aes-256-gcm', k, b.subarray(0, 12), { authTagLength: 16 });
    c.setAuthTag(b.subarray(12, 28));
    const open = Buffer.concat([c.update(b.subarray(28)), c.final()]);
    return JSON.parse(zlib.inflateRawSync(open, { maxOutputLength: 20000 }).toString());
  } catch (e) { return null; }
}

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  let body = req.body;
  try { if (typeof body === 'string') body = JSON.parse(body); } catch (e) { body = {}; }
  body = body || {};
  const nu = vandaag();

  if (body.code) {
    const brief = ontzegel(String(body.code).slice(0, 8000));
    if (!brief) return res.status(400).json({ error: 'Deze link is niet compleet.' });
    if (nu < brief.op) return res.status(200).json({ dicht: true, dag: mooi(brief.op) });
    return res.status(200).json({ tekst: brief.t, geschreven: mooi(brief.van, true) });
  }

  const tekst = String(body.tekst || '').trim().slice(0, MAX);
  const dag = Number(body.dag), maand = Number(body.maand);
  if (!tekst) return res.status(400).json({ error: 'Schrijf eerst je brief.' });
  if (!Number.isInteger(dag) || !Number.isInteger(maand) || maand < 1 || maand > 12 || dag < 1 || dag > new Date(Date.UTC(2028, maand, 0)).getUTCDate()) {
    return res.status(400).json({ error: 'Kies eerst je verjaardag.' });
  }
  try {
    const op = volgende(dag, maand, nu);
    return res.status(200).json({ code: verzegel({ op, van: nu, t: tekst }), op, dag: mooi(op) });
  } catch (e) {
    console.error('verjaardagsbrief:', e.message);
    return res.status(500).json({ error: 'Het lukt nu even niet.' });
  }
};
