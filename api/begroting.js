// Eén Vercel-functie voor de Begrotingsplanner (Hobby-plan staat max. 12 functies toe).
// /api/begroting-subscribe en /api/begroting-check-subscriber worden in vercel.json
// hierheen doorgestuurd met ?actie=subscribe of ?actie=check.
const subscribe = require('./_begroting-subscribe');
const check = require('./_begroting-check-subscriber');

module.exports = async function handler(req, res) {
  const actie = String((req.query && req.query.actie) || '');
  if (actie === 'check') return check(req, res);
  return subscribe(req, res);
};
