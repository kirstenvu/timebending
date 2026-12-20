// Eén Vercel-functie voor "deel je nummer" (Hobby-plan staat max. 12 functies toe).
// /api/adventkalender-nummer en /api/blog-nummer worden in vercel.json hierheen
// doorgestuurd met ?bron=advent of ?bron=blog. De echte code staat in de
// bestanden met een _ ervoor (die tellen niet als aparte functie).
// Ook dag 15 (voornemen omschrijven tot intentie) loopt hierlangs: /api/adventkalender-voornemen.
// En dag 16 (weerstand omdraaien): /api/adventkalender-weerstand.
// En dag 22 (brief op je verjaardag): /api/adventkalender-brief.
// En dag 24 (persoonlijke tekst bij het kompas): /api/adventkalender-kompas.
const advent = require('./_adventkalender-nummer');
const blog = require('./_blog-nummer');
const voornemen = require('./_adventkalender-voornemen');
const weerstand = require('./_adventkalender-weerstand');
const brief = require('./_adventkalender-brief');
const kompas = require('./_adventkalender-kompas');

module.exports = async function handler(req, res) {
  const bron = String((req.query && req.query.bron) || '');
  if (bron === 'advent') return advent(req, res);
  if (bron === 'voornemen') return voornemen(req, res);
  if (bron === 'weerstand') return weerstand(req, res);
  if (bron === 'brief') return brief(req, res);
  if (bron === 'kompas') return kompas(req, res);
  return blog(req, res);
};
