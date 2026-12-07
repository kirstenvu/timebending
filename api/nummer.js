// Eén Vercel-functie voor "deel je nummer" (Hobby-plan staat max. 12 functies toe).
// /api/adventkalender-nummer en /api/blog-nummer worden in vercel.json hierheen
// doorgestuurd met ?bron=advent of ?bron=blog. De echte code staat in de
// bestanden met een _ ervoor (die tellen niet als aparte functie).
const advent = require('./_adventkalender-nummer');
const blog = require('./_blog-nummer');

module.exports = async function handler(req, res) {
  const bron = String((req.query && req.query.bron) || '');
  if (bron === 'advent') return advent(req, res);
  return blog(req, res);
};
