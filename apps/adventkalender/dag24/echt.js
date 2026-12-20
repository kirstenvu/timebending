/* Dag 24 in de kalender: haar eigen antwoorden, rechtstreeks uit de luikjes. De kalender (app.js) geeft ze door via parent.__dag24.
   Wat ze niet heeft ingevuld, komt er niet in. Alles blijft op haar telefoon; alleen voor de persoonlijke tekst bij het kompas gaan een paar antwoorden naar api/_adventkalender-kompas.js, en daar wordt niets bewaard. */
const BRON = (() => { try { return parent !== window && parent.__dag24 || null; } catch (e) { return null; } })();
if (!BRON) location.replace('/adventkalender/');
const KAARTEN = { Rust: ['rust', 'Hier vind je alles'], Terugtrekken: ['terug', 'Neem de tijd voor bezinning'], Licht: ['licht', 'Wat mag uit de schaduw?'], Thuis: ['thuis', 'Thuis begint bij jou'], Liefde: ['liefde', 'Heb lief met een open hart'], Verbinding: ['verb', 'Waar vind je verbinding?'], Magie: ['magie', 'Het mag een beetje magisch voelen'], Loslaten: ['los', 'Laat los wat je niet meer dient'], Ritme: ['ritme', 'Niets bloeit het hele jaar'], Blijheid: ['blij', 'Wat maakt je nu blij?'], Vieren: ['vieren', 'Succes zit in de kleine dingen'], Nu: ['nu', 'Het moment is nu'] };
const DRESS = [['Gala', 'gala'], ['Cocktail', 'cocktail'], ['Casual', 'casual'], ['Comfy', 'comfy'], ['Foute kersttrui', 'kersttrui']];
const OMKEER = ['Ik laat iedereen even een poepie ruiken.', 'Wie ben ik om het níét te doen? Wie stel ik teleur als ik het laat liggen?', 'Ik heb wél tijd. Ik deel hem gewoon even anders in.', 'Dan heb ik een goed verhaal voor op verjaardagen.', 'Het is af genoeg. Bijschaven doe ik onderweg.', 'Mooi. Als het niet schuurt, is het niet groot genoeg.'];
const lang = false, EIGEN = {}, VRAGEN = [], HAAR = {};
(() => {
  const S = BRON ? BRON.state : {}, net = t => String(t == null ? '' : t).replace(/\s+/g, ' ').trim(), o = x => x && typeof x === 'object' ? x : {}, rij = a => Array.isArray(a) ? a.map(net).filter(Boolean) : [];
  const min = (Array.isArray(S.minute) ? S.minute : []).map(Number).filter(x => x > 0 && isFinite(x));
  HAAR.minuut = min.length ? Math.max(1, Math.round(min.reduce((a, b) => a + b, 0) / min.length)) : 0; HAAR.vaker = min.length > 1;
  const gem = min.reduce((a, b) => a + b, 0) / (min.length || 1);
  HAAR.klok = !min.length ? null : gem < 50 ? ['De Haastige Klok', 'Jouw minuten lopen voor op de klok.'] : gem <= 70 ? ['De Vriend van de Klok', 'Jij en de klok lopen gelijk op.'] : ['De Rekbare Minuut', 'Jouw minuten rekken op als het mag.'];
  HAAR.perfect = min.filter(x => Math.round(x * 10) === 600).length;
  HAAR.berg = rij(o(S.berg).vlaggen);
  HAAR.kaart = net(S.post5) || net(S.post5klad);
  const kw = Object.values(o(S.kernwaarden)).find(k => k && k.done && Array.isArray(k.woorden) && k.woorden.length) || {};
  HAAR.waarden = rij(kw.woorden).slice(0, 10); HAAR.zin = net(kw.zin); HAAR.geheugen = net(kw.geheugen) || HAAR.waarden[0] || '';
  const k1 = rij(o(S.kompas1).kaart), k3 = rij(o(S.kompas3).kaart), los = rij(S.kaart);
  HAAR.woord = k1[0] || (los.length === 1 ? los[0] : ''); [HAAR.k1, HAAR.k2, HAAR.k3] = k3.length === 3 ? k3 : los.length === 3 ? los : ['', '', ''];
  /* het wiel: per gebied het gemiddelde van haar eerste blik en haar afstemming */
  const w = o(o(S.wiel)[o(S.wiel).laatst]), namen = rij(w.namen), sc = namen.map((n, i) => { const a = w.s1 ? w.s1[i] : null, b = w.s2 ? w.s2[i] : null; return a != null && b != null ? (a + b) / 2 : b != null ? b : a; }), telt = sc.filter(v => v != null);
  HAAR.wiel = telt.length ? sc.map(v => v == null ? 5 : Math.max(1, v)) : []; HAAR.laag = telt.length ? sc.indexOf(Math.min(...telt)) : -1; HAAR.aandacht = HAAR.laag < 0 ? '' : namen[HAAR.laag];
  const b = o(S.beweging); HAAR.stof = STOFFEN.some(x => x.k === b.stof) ? b.stof : ''; HAAR.stofzin = HAAR.stof ? net(b.woorden) : '';
  HAAR.droom = net(S.droomnote) || net(S.droomwoord); HAAR.intentie = net(o(S.intentie).tekst);
  const z = o(S.weerstand), fav = (Array.isArray(z.fav) ? z.fav : []).map(i => OMKEER[i]).filter(Boolean); HAAR.om = net(z.om) || fav[0] || ''; HAAR.stem = net(z.om) ? net(z.stem) : '';
  const f = o(S.sfeer); HAAR.dress = DRESS.some(d => d[0] === f.code) ? f.code : ''; HAAR.beweging = net(f.woorden);
  HAAR.twee = net(o(S.twee).stap); HAAR.stil = net(o(S.zon).tekst); HAAR.jarig = o(S.verjaardag).code ? net(S.verjaardag.dag) : ''; HAAR.stap = net(o(S.stap23).tekst);
  HAAR.fotos = BRON ? BRON.fotos : [];
})();
window.DAG24 = BRON && {
  films: '/adventkalender/media/stof/', plek: 'ak_dag24_plek' + (BRON.proef ? '_' + BRON.proef : ''), geopend: 0, over: [], ronde: !!BRON.ronde, open: BRON.open, klaar: BRON.klaar, print: html => BRON.print(html, PAPIER_CSS), tekst: null,
  heeft: { minuut: !!HAAR.minuut, berg: !!HAAR.berg.length, fotos: !!HAAR.fotos.length, waarden: !!HAAR.waarden.length, kaarten: !!(HAAR.woord || HAAR.k3), wiel: !!HAAR.wiel.length, stof: !!HAAR.stof, droom: !!HAAR.droom, stem: !!HAAR.om, dress: !!HAAR.dress, beweeg: !!HAAR.beweging, twee: !!HAAR.twee, vuur: !!HAAR.stil, kaars: !!HAAR.jarig, stap: !!HAAR.stap, intentie: !!HAAR.intentie }
};
/* uitgepakt = echt gedaan of ingevuld. Alleen openmaken telt niet, behalve bij de les en het liedje: die lees of luister je. */
if (BRON) { const H = DAG24.heeft, S = BRON.state, o = S.opened || {}, d = S.done || {}, in_ = { 1: H.minuut, 2: o[2], 3: H.berg, 4: H.fotos, 5: !!HAAR.kaart, 7: H.waarden, 8: H.kaarten, 9: o[9], 10: H.wiel, 11: H.stof, 12: H.droom, 15: H.intentie, 16: H.stem, 18: H.dress || H.beweeg, 19: H.twee, 21: H.vuur, 22: H.kaars, 23: H.stap }; for (let i = 1; i < 24; i++) if (d[i] || in_[i]) DAG24.geopend++; else DAG24.over.push(i); }
/* luikjes die iets aan het kompas toevoegen en nog leeg zijn, ook als ze wel open gingen. In de volgorde van het kompas. */
if (BRON) { const H = DAG24.heeft; DAG24.mist = [[15, 'Je intentie', H.intentie], [3, 'Jouw berg van 2026', H.berg], [7, 'Jouw kernwaarden', H.waarden], [8, 'Kies een kaart', H.kaarten], [10, 'Wheel of Life', H.wiel], [11, 'Jouw droomanker', H.stof], [12, 'Durf groot te dromen', H.droom], [16, 'Verzacht de weerstand', H.stem], [23, 'Je eerste stap', H.stap], [19, 'Haast je langzaam', H.twee], [18, 'Welke sfeer breng jij mee?', H.beweeg]].filter(x => !x[2]); }
/* De persoonlijke tekst bij het kompas wordt geschreven terwijl zij naar de wrap kijkt, en daarna bewaard op haar telefoon. Lukt het niet, dan staat de vaste tekst er. */
if (BRON) (() => {
  const vraag = { vlaggen: HAAR.berg, waarden: HAAR.waarden.slice(0, 3), droom: HAAR.droom, gevoel: HAAR.stofzin, woord: HAAR.woord || HAAR.k3, om: HAAR.om, aandacht: HAAR.aandacht, stap: HAAR.stap, twee: HAAR.twee, beweging: HAAR.beweging, stil: HAAR.stil };
  if (!Object.values(vraag).some(x => x && x.length)) return;
  const body = JSON.stringify(vraag), KEY = 'ak_dag24_tekst' + (BRON.proef ? '_' + BRON.proef : ''); let h = 5381; for (let i = 0; i < body.length; i++) h = (h * 33 ^ body.charCodeAt(i)) >>> 0;
  try { const oud = JSON.parse(localStorage.getItem(KEY) || 'null'); if (oud && oud.h === h && oud.t) { DAG24.tekst = oud.t; return; } } catch (e) { }
  const haal = keer => fetch('/api/adventkalender-kompas', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body }).then(r => r.ok ? r.json() : Promise.reject()).then(d => { if (!d || !d.delen) throw 0; DAG24.tekst = d.delen; try { localStorage.setItem(KEY, JSON.stringify({ h, t: d.delen })); } catch (e) { } }).catch(() => { if (keer) setTimeout(() => haal(0), 6000); });
  haal(1);
})();
