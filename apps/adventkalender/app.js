(function () {
'use strict';

/* ---------- hulpjes ---------- */
const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
function h(tag, cls, html) { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
function esc(s) { return String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
function nl(n, d) { return Number(n).toFixed(d == null ? 0 : d).replace('.', ','); }
function mmss(s) { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2); }
function sum(a) { return a.reduce((x, y) => x + y, 0); }
const reduce = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);

function spiral(cx, cy, turns, rmax, steps) {
  let d = '';
  for (let i = 0; i <= steps; i++) {
    const t = i / steps, a = t * turns * Math.PI * 2, r = rmax * Math.pow(t, 0.9);
    d += (i ? 'L' : 'M') + (cx + r * Math.cos(a)).toFixed(1) + ' ' + (cy + r * Math.sin(a)).toFixed(1);
  }
  return d;
}
function dateLabel(d) {
  try { return new Date(2026, 11, d).toLocaleDateString('nl-NL', { weekday: 'long', day: 'numeric', month: 'long' }); }
  catch (e) { return d + ' december'; }
}

/* ---------- toestand ---------- */
const fresh = () => ({ opened: {}, done: {}, minute: [], niks: null, cross: null, clock: null, horse: null, nee: null, recipe: null, nog: null, sentence: '', post5: '', cards: {}, brein: null, weer: null, sfeer: null, kernwaarden: {}, berg: null, droomwoorden: null, droomwoord: null, droomnote: '', kompas1: null, kompas3: null, beweging: null, wiel: null, zon: null });
let state = fresh();
/* echte datum: luikjes gaan pas open op hun eigen dag. Voor 1 december (of met ?voorproef) staat de voorproef aan. */
function realDay() {
  let n; try { n = new Date(new Date().toLocaleString('en-US', { timeZone: 'Europe/Amsterdam' })); } catch (e) { n = new Date(); }
  if (n.getFullYear() > 2026) return 24; /* na de kerst blijven alle luikjes open, ook heel 2027 */
  return n.getMonth() === 11 ? Math.min(24, n.getDate()) : 0;
}
const scoreQ = parseFloat(new URLSearchParams(location.search).get('score'));
const gastKaart = new URLSearchParams(location.search).get('gast') === 'kaart' && !/voorproef/.test(location.search);
const guest = (isFinite(scoreQ) && scoreQ >= 0 && scoreQ <= 100 && !/voorproef/.test(location.search)) || gastKaart;
const WAIT_URL = 'https://meavia.nu/wachtlijst-timebending-kaartendek/'; /* hier komt de aanmeldlink voor de wachtlijst van het kaartendek */
const BUY_URL = 'https://timebending.kennis.shop/pay/timebending-adventkalender'; /* hier komt de Kennis.shop-link naar de adventkalender */
const bouwmodus = new URLSearchParams(location.search).get('preview') === 'kirsten-bouwt' || (() => { try { return localStorage.getItem('ak_bouwmodus_v1') === '1'; } catch (e) { return false; } })();
/* Jouw bouwversie: altijd aan op jouw apparaat, ook in december. Klanten zien dit nooit. */
const preview = !guest && bouwmodus;
const notStartedYet = !guest && !preview && realDay() === 0;
let today = gastKaart ? 8 : guest ? 1 : preview ? 24 : realDay();

/* ---------- bewaren op het eigen apparaat ----------
   Alles wat iemand invult blijft in de browser van haar eigen telefoon staan, tot en met 24 december.
   Er gaat niets naar een server. Jouw bouwversie bewaart apart, zodat jouw testen nooit door een klantstand loopt.
   Gasten (gedeelde links) bewaren niets. */
/* het voorbeeld in jouw bouwversie heeft een eigen plek, zodat jouw eigen antwoorden blijven staan */
const VOORBEELD_KEY = { deels: 'ak_stand_voorbeeld_v1', vol: 'ak_stand_voorbeeld_vol_v1' }, vbParam = new URLSearchParams(location.search).get('voorbeeld'), voorbeeld = preview && vbParam ? (vbParam === 'vol' ? 'vol' : 'deels') : '';
const GAL_KEY = voorbeeld ? 'tbk-galerij-voorbeeld-' + voorbeeld : 'tbk-galerij-v1';
const SAVE_KEY = guest ? null : voorbeeld ? VOORBEELD_KEY[voorbeeld] : preview ? 'ak_stand_bouw_v1' : 'ak_stand_v1';
let lastSaved = '';
let nietBewaren = false; /* even uit terwijl het voorbeeld opnieuw gevuld wordt, anders schrijft de oude stand eroverheen */
function bewaar() {
  if (nietBewaren) return;
  if (!SAVE_KEY) return;
  try { const s = JSON.stringify(state); if (s !== lastSaved) { localStorage.setItem(SAVE_KEY, s); lastSaved = s; } } catch (e) { }
}
(function laad() {
  if (!SAVE_KEY) return;
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    const o = JSON.parse(raw || 'null');
    if (o && typeof o === 'object') { state = Object.assign(fresh(), o); lastSaved = raw; }
  } catch (e) { }
})();
setInterval(bewaar, 1500);
addEventListener('pagehide', bewaar);
document.addEventListener('visibilitychange', () => { if (document.hidden) bewaar(); });
function buyGo() { if (BUY_URL) window.open(BUY_URL, '_blank', 'noopener'); else toast('De bestellink komt hier te staan.'); }
let cleanups = [];
let busy = false;
let lastDoor = null;
function onClose(fn) { cleanups.push(fn); }

/* ---------- inhoud ---------- */
const HORSES = [
  { k: 'bont', name: 'De bonte', line: 'Ik ben half wit en half zwart. Jouw dag mag ook twee dingen tegelijk zijn.' },
  { k: 'wit', name: 'De witte', line: 'Ik sta stil en de dag komt vanzelf naar me toe.' },
  { k: 'vos', name: 'De vos', line: 'Haast ruik ik van ver. Alles om je heen draaft mee, dus loop vandaag een stukje stap.' },
  { k: 'zwart', name: 'De zwarte', line: 'Ik sta altijd als laatste in de rij. Daarom neem ik vandaag het eerste luikje.' },
  { k: 'kudde', name: 'De hele kudde', line: 'Een kudde rent nooit vooruit. Eén paard zet een stap en de rest kijkt mee.' }
];
const DROOMWOORDEN = ['Vrijheid', 'Een eigen zaak', 'Wonen waar de zon schijnt', 'Een huis dat echt van jou is', 'Meer tijd met je kinderen', 'Reizen wanneer jij wilt'];
const DROOMVRAGEN = [
  w => 'Welk gevoel geeft <b>' + esc(w) + '</b> jou, in je droom? En waarmee zou je dat gevoel ook al hier in het nu kunnen ervaren?',
  w => 'Stel je voelt al echt <b>' + esc(w) + '</b> — wat voel je dan precies? En wat geeft je dat gevoel nu al, al is het heel klein?',
  w => 'Wat is het gevoel achter <b>' + esc(w) + '</b> voor jou? En waarmee kun je dat gevoel vandaag al een beetje bij jezelf oproepen?',
  w => 'Als <b>' + esc(w) + '</b> er al was, hoe zou dat voelen? En wat kan jou dat gevoel nu al geven, al is het maar een sprankje?'
];
const BINGO = [
  ['Wat gaat de tijd snel', 1482], ['Ik kom er niet aan toe', 2210], ['Nog even en het is kerst', 967],
  ['Het is zó druk', 3105], ['Ik moet nog even…', 812], ['Volgend jaar doe ik het anders', 1530],
  ['Heb jij al alle cadeaus?', 640], ['Ik heb geen tijd', 2788], ['Eerst even dit afmaken', 1377]
];
const MOMENTEN = ['Het avondeten', 'De laatste vergadering', 'Sinterklaasavond', 'De kerstlunch', 'Boodschappen op zaterdag'];
const INGR = {
  Haast: 'Een gehaast gerecht. De mensen om je heen draven vanzelf mee.',
  Spanning: 'Spanning rijst mee. Iedereen voelt het zonder dat iemand iets zegt.',
  Twijfel: 'Een bleke taart. Mensen gaan graag met je mee twijfelen.',
  Humor: 'Luchtig en lekker. Er blijft zelfs taart over.',
  Rust: 'Het brood rijst vanzelf. De mensen schuiven aan.'
};

const DAYS = {
  1: { type: 'minute', title: 'Raad de minuut', stelling: 'Een minuut duurt zo lang als jij hem ervaart.', intro: 'Tik op start en doe je ogen dicht of kijk weg. Tik op de knop zodra jij denkt dat er een minuut voorbij is.',
       why: 'Een minuut voelt kort als je haast hebt en lang als je wacht. Jouw score laat zien welke van de twee jij vandaag was.' },
  2: { type: 'les', title: 'Een cadeau uit Timebending® LIV', intro: 'Een stukje uit het programma Timebending® LIV voor jou.', noHead: true,
       end: 'Neem je droom mee je dag in. Hij hoeft nog nergens aan te voldoen.',
       why: 'Wat je je levendig voorstelt, krijgt aandacht. En waar je aandacht naartoe gaat, daar beweegt je dag naartoe.' },
  3: { type: 'berg', title: 'Jouw berg van 2026', stelling: 'Jouw jaar verdient een feestje.', intro: 'Wat een jaar. Er is zoveel gebeurd, en veel ervan ben je onderweg alweer vergeten. De grote momenten, maar ook de kleine: dat ene gesprek dat goed afliep, iets wat je eindelijk losliet.' },
  4: { type: 'galerij', noAfter: true, title: 'Jouw galerie', intro: 'Een galerie met alleen jouw mooiste foto’s.' },
  5: { type: 'post', title: 'Er komt post voor je op kerstavond', intro: '', noHead: true },
  6: { type: 'contrast', title: 'Contrast', intro: '', noHead: true },
  7: { type: 'kernwaarden', title: 'Jouw kernwaarden', intro: '', noHead: true },
  8: { type: 'kaarten', title: 'Kies een kaart', intro: 'Tik op de kaart die je roept.' },
  9: { type: 'whitney', title: 'De mooiste liefde begint bij jezelf', intro: '', noHead: true },
  10: { type: 'wiel', title: 'Wheel of Life', intro: '', noHead: true },
  11: { type: 'beweging', title: 'Jouw droomanker', intro: '', noHead: true, noAfter: true },
  12: { type: 'rad', title: 'Durf groot te dromen.', noHead: true,
       why: 'Het gevoel achter een droom kun je los van de omstandigheden al oproepen. Wat je vandaag al voelt, bepaalt wat je morgen aantrekt.' },
  13: { type: 'overgave', title: 'Overgave', intro: '', noHead: true },
  14: { type: 'drempel', title: 'Begin met het eind', intro: '', noHead: true,
       why: 'In 1909 beschreef Arnold van Gennep dat elke grote overgang drie fases heeft: afscheid nemen, de drempel en het nieuwe begin. Ruim zeventig jaar later zag William Bridges dat mensen vooral vastlopen als ze het afscheid overslaan. Elke overgang begint met een einde.' },
  15: { type: 'intentie', title: 'Je intentie', intro: '', noHead: true },
  16: { type: 'weerstand', title: 'Verzacht de weerstand', intro: '', noHead: true },
  17: { type: 'uitnodiging', title: 'Je bent uitgenodigd', intro: '', noHead: true },
  18: { type: 'sfeer', title: 'Welke sfeer breng jij mee?', intro: '', noHead: true },
  19: { type: 'doorwerking', title: 'Haast je langzaam', intro: '', noHead: true },
  20: { type: 'context', title: 'Context', intro: '', noHead: true },
  21: { type: 'zonnewende', title: 'Winterzonnewende', intro: '', noHead: true },
  22: { type: 'verjaardag', title: 'Brief op je verjaardag', intro: '', noHead: true },
  23: { type: 'stap', title: 'Je eerste stap', intro: '', noHead: true },
  24: { type: 'finale', title: 'Jouw December in tijd', intro: 'Dit deed de tijd met jou.', noAfter: true },
  /* geparkt: de december-bingo stond eerst op dag 4 */
  98: { loose: true, type: 'bingo', title: 'December-bingo', intro: 'Kruis aan wat je vandaag hoorde of zelf zei.',
       why: 'Zinnen over haast verspreiden zich snel. Wie ze hoort, gaat zelf sneller lopen.' },
};
/* 23 ornamenten in de boom (in leesvolgorde, bewust door elkaar) en luikje 24 als cadeau onder de boom */
const ORDER = [13, 14, 3, 21, 9, 18, 6, 7, 1, 11, 16, 2, 20, 23, 12, 5, 19, 10, 4, 15, 22, 8, 17];
const GOLD = { 6: 1, 13: 1, 20: 1 };
const ROWS = [[188, 1], [238, 2], [294, 3], [352, 4], [412, 4], [470, 4], [524, 5]];
const SHAPES = ['ball', 'drop', 'diamond', 'ball', 'bell'];
const SCHEMES = [['#5B33A6', '#F5EEDF'], ['#F5EEDF', '#24123F'], ['#B3202C', '#F5EEDF'], ['#2f7d5b', '#F5EEDF']];
function starPath(cx, cy, R, r) { let d = ''; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r : R; d += (i ? 'L' : 'M') + (cx + Math.cos(a) * q).toFixed(1) + ' ' + (cy + Math.sin(a) * q).toFixed(1); } return d + 'Z'; }
const SHAPE_PATH = {
  ball: '<circle cx="22" cy="34" r="19"/>',
  drop: '<path d="M22 6C37 24 41 36 38 44c-3 8-10 11-16 11S9 52 6 44C3 36 7 24 22 6z"/>',
  diamond: '<path d="M22 6L40 32 22 56 4 32z"/>',
  bell: '<path d="M22 8c-9 0-13 8-13 18 0 8-3 12-5 16h36c-2-4-5-8-5-16 0-10-4-18-13-18z"/><circle cx="22" cy="48" r="4.5"/>',
  star: '<path d="' + starPath(22, 33, 21, 9.5) + '"/>'
};
const ICON = {
  wiel: '<circle cx="20" cy="20" r="13"/><circle cx="20" cy="20" r="2.5"/><path d="M20 7v10.5M20 22.5V33M7 20h10.5M22.5 20H33M10.8 10.8l7.4 7.4M21.8 21.8l7.4 7.4M29.2 10.8l-7.4 7.4M18.2 21.8l-7.4 7.4"/>',
  beweging: '<path d="M16 6h8M17 6l-1 9M23 6l1 9M16 15h8l7 19c-7 2-15 2-22 0z"/>',
  minute: '<path d="M12 7h16M12 33h16M13 7c0 9 7 8 7 13s-7 4-7 13M27 7c0 9-7 8-7 13s7 4 7 13"/>',
  kaarten: '<rect x="9" y="8" width="15" height="23" rx="2"/><path d="M24 12l7 2-4 19-7-2"/>',
  clock: '<circle cx="20" cy="20" r="13"/><path d="M20 11v9l6 4"/>',
  niksen: '<path d="M26 7a13 13 0 1 0 8 19A11 11 0 0 1 26 7z"/>',
  bingo: '<rect x="7" y="7" width="26" height="26" rx="3"/><path d="M16 7v26M24 7v26M7 16h26M7 24h26"/>',
  kudde: '<path d="M10 33C4 25 4 11 20 6c16 5 16 19 10 27h-5c3-7 3-13-5-15-8 2-8 8-5 15z"/>',
  whitney: '<path d="M14 31h12M20 31V22"/><ellipse cx="20" cy="13" rx="5" ry="7"/><path d="M16 10h8M15.5 14h9"/>',
  contrast: '<circle cx="20" cy="20" r="13"/><path d="M20 7a13 13 0 0 1 0 26z" fill="currentColor" stroke="none"/>',
  context: '<path d="M8 22L21 9h12v12L20 34z"/><circle cx="26" cy="15" r="2.6" fill="currentColor" stroke="none"/>',
  overgave: '<path d="M7 23c5 9 21 9 26 0" fill="none"/><circle cx="20" cy="12" r="5" fill="currentColor" stroke="none"/>',
  card: '<path d="M20 5l4.5 10 11 1-8.4 7.2 2.6 10.8L20 28.2 10.3 34l2.6-10.8L4.5 16l11-1z"/>',
  timer: '<path d="M16 15h8v18h-8z"/><path d="M20 15c-4-4 0-7 0-10 4 3 4 6 0 10"/>',
  rad: '<circle cx="20" cy="20" r="13"/><path d="M20 7v26M7 20h26M11 11l18 18M29 11L11 29"/>',
  recept: '<path d="M9 14h18v10a7 7 0 0 1-7 7h-4a7 7 0 0 1-7-7z"/><path d="M27 17h3a4 4 0 0 1 0 8h-3"/><path d="M14 8c0 2 3 2 3 5M20 8c0 2 3 2 3 5"/>',
  teller: '<circle cx="20" cy="20" r="13"/><circle cx="20" cy="20" r="5"/>',
  berg: '<path d="M4 34L20 6L36 34"/><path d="M21 33L15 27L23 21L17 15L21 9"/><path d="M21 9V3l5 2-5 2"/>',
  weerstand: '<path d="M9 17a12 12 0 0 1 21-5"/><path d="M31 6v6h-6"/><path d="M31 23a12 12 0 0 1-21 5"/><path d="M9 34v-6h6"/>',
  sfeer: '<path d="M20 5c-4 6-7 9.5-7 13a7 7 0 0 0 14 0c0-3.5-3-7-7-13z"/><ellipse cx="20" cy="31" rx="9" ry="2.5"/><ellipse cx="20" cy="31" rx="15" ry="4.5"/>',
  intentie: '<circle cx="20" cy="20" r="13"/><circle cx="20" cy="20" r="8"/><circle cx="20" cy="20" r="3"/><path d="M20 20L34 6M23 20L20 20L20 17M31 9h3M31 9v-3M28 12h3M28 12v-3"/>',
  stap: '<path d="M17 7c-5 0-6 6-4 11 1 3 1 4 1 6h8c0-3 3-6 3-10 0-4-3-7-8-7zM14.500 27c-1 5 1 7 4 7s4-3 3.500-7z" fill="none"/>',
  verjaardag: '<path d="M16 17h8v16h-8zM16 23l8-4M16 29l8-4M20 17v-3M20 5c-3 4-3 8 0 8s3-4 0-8z" fill="none"/>',
  zonnewende: '<path d="M9 16h18v9a7 7 0 0 1-7 7h-4a7 7 0 0 1-7-7zM27 19h3a3.5 3.5 0 0 1 0 7h-3M14 11c-2-2 2-3 0-5M21 11c-2-2 2-3 0-5" fill="none"/>',
  doorwerking: '<path d="M20 20c0-2 3-2 3 .5 0 4-7 4-7-1 0-7 11-7 11 1 0 9-16 9-16-1C11 7 31 6 33 20" fill="none"/>',
  drempel: '<path d="M8 33h24M11 33V9h18v24" fill="none"/><path d="M15 33V14h10v19" fill="none"/><circle cx="23" cy="24" r="1.2" fill="currentColor" stroke="none"/>',
  doe: '<rect x="7" y="17" width="26" height="16" rx="2"/><path d="M5 12h30v5H5zM20 12v21M20 12c-6-7-12 0-6 0M20 12c6-7 12 0 6 0"/>',
  kies: '<path d="M14 13h12l3 6H11zM12 19v13h16V19M20 6v7"/>',
  luister: '<path d="M6 20v0M11 15v10M16 10v20M21 14v12M26 17v6M31 19v2"/>',
  droom: '<path d="M20 6l3.2 8.4 8.8.6-6.8 5.7 2.2 8.7L20 24.6 12.6 29.4l2.2-8.7L8 15l8.8-.6z"/>',
  les: '<path d="M20 6l3.2 8.4 8.8.6-6.8 5.7 2.2 8.7L20 24.6 12.6 29.4l2.2-8.7L8 15l8.8-.6z"/>',
  invul: '<rect x="6" y="10" width="28" height="20" rx="2"/><path d="M6 12l14 11 14-11"/>',
  post: '<rect x="6" y="10" width="28" height="20" rx="2"/><path d="M6 12l14 11 14-11"/>',
  finale: '<path d="M20 5l9 12h-5l8 10H8l8-10h-5zM18 27h4v8h-4z"/>',
  galerij: '<rect x="7" y="7" width="26" height="26" rx="1.5"/><rect x="12" y="12" width="16" height="16"/><path d="M12 26l4.5-5.5 3.5 3.5 3-4 5 6"/>',
  kernwaarden: '<g><rect x="4" y="12" width="14" height="20" rx="2" transform="rotate(-14 11 22)"/><rect x="22" y="12" width="14" height="20" rx="2" transform="rotate(14 29 22)"/><rect x="13" y="8" width="14" height="22" rx="2"/><path d="M20 14l1.6 3.3 3.6.5-2.6 2.5.6 3.6L20 22.2l-3.2 1.7.6-3.6-2.6-2.5 3.6-.5z"/></g>'
};
const TICK = '<path d="M7 1l1.7 4.3 4.6.3-3.5 3 1.1 4.5L7 10.4 3.1 13l1.1-4.5-3.5-3 4.6-.3z"/>';
function flake(cx, cy, r) {
  let d = '';
  for (let k = 0; k < 6; k++) {
    const a = k * Math.PI / 3, c = Math.cos(a), s = Math.sin(a);
    const px = (t, o) => (cx + c * t - s * o).toFixed(1) + ' ' + (cy + s * t + c * o).toFixed(1);
    d += 'M' + cx + ' ' + cy + 'L' + px(r, 0) + 'M' + px(r * 0.55, 0) + 'L' + px(r * 0.8, r * 0.22) + 'M' + px(r * 0.55, 0) + 'L' + px(r * 0.8, -r * 0.22);
  }
  return d;
}
const SP_DOOR = flake(20, 20, 17);

/* ---------- elementen ---------- */
const grid = $('#grid'), sheet = $('#sheet'), world = $('#world'), toastEl = $('#toast');

let toastT = null;
function toast(msg) {
  toastEl.textContent = msg; toastEl.classList.add('show');
  clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove('show'), 3200);
}

/* ---------- kalender ---------- */
function ornPositions() {
  const pos = [];
  ROWS.forEach(([y, c], r) => {
    const hw = 10 + (y - 118) * 0.46, span = hw * 0.8;
    for (let i = 0; i < c; i++) {
      let x = 230 + span * (((i + 0.5) / c) * 2 - 1) + (r % 2 ? 1 : -1) * span / c * 0.3;
      x = Math.max(230 - span - 4, Math.min(230 + span + 4, x));
      pos.push([x, y + (i % 2 ? 8 : -6)]);
    }
  });
  return pos;
}
/* hotspots op de jurk (pixels in de afbeelding van 1080 x 1620): dag -> [x1, y1, x2, y2] */
const BOX = {1:[616,572,685,721],2:[544,942,677,1099],3:[687,831,757,911],4:[363,565,444,721],5:[438,1180,499,1313],6:[218,765,337,906],7:[708,1205,797,1311],8:[274,1025,337,1094],9:[545,622,622,721],10:[790,984,889,1091],11:[440,737,627,913],12:[131,1125,286,1301],13:[795,1175,950,1299],14:[680,664,780,721],15:[341,992,547,1099],16:[745,763,844,906],17:[300,639,368,719],18:[506,1115,707,1315],19:[676,927,792,1096],20:[335,772,437,911],21:[278,1157,430,1311],22:[440,582,544,721],23:[185,915,282,1089],24:[623,744,691,911]};
function buildGrid() {
  grid.innerHTML = '';
  for (let d = 1; d <= 24; d++) {
    const r = BOX[d];
    const b = h('button', 'box'); b.type = 'button'; b.dataset.day = d;
    if (d === 24) b.classList.add('fin');
    b.style.left = (r[0] / 1080 * 100).toFixed(2) + '%'; b.style.top = (r[1] / 1620 * 100).toFixed(2) + '%';
    b.style.width = ((r[2] - r[0]) / 1080 * 100).toFixed(2) + '%'; b.style.height = ((r[3] - r[1]) / 1620 * 100).toFixed(2) + '%';
    b.innerHTML = '<span class="bx"></span><svg class="tick" viewBox="0 0 14 14" aria-hidden="true">' + TICK + '</svg>';
    b.addEventListener('click', () => openDay(d, b));
    grid.appendChild(b);
  }
  refreshDoors();
}
function guestBar() {
  if (!guest || $('.guestbar')) return;
  const g = document.createElement('div'); g.className = 'guestbar';
  g.innerHTML = '<p>' + (gastKaart ? 'Iemand deelde een kaart met je. Dit is luikje 8 van' : 'Je bent uitgedaagd. Dit is luikje 1 van') + ' de Timebending® Adventskalender: 24 luikjes met elk een spel, een weetje en een testje.</p><button type="button" class="btn big">Ik wil de hele kalender · €9,95</button>';
  $('button', g).addEventListener('click', buyGo);
  const cu = $('#catchup'); cu.parentNode.insertBefore(g, cu.nextSibling);
}
function refreshDoors() {
  $$('.box', grid).forEach(b => {
    const d = +b.dataset.day;
    b.classList.toggle('locked', guest ? d !== today : d > today);
    b.classList.toggle('today', d === today && !state.opened[d]);
    b.classList.toggle('open', !!state.opened[d]);
    b.classList.toggle('done', !!state.done[d]);
    b.setAttribute('aria-label', (d === 24 ? 'Het grote cadeau, luikje 24' : 'Cadeau, luikje ' + d) + (d > today ? ', nog dicht' : d === today ? ', vandaag' : '') + (state.done[d] ? ', gedaan' : ''));
  });
  refreshMijn();
  const sp = $('#spire'); if (sp) sp.classList.toggle('lit', today >= 24 || !!state.opened[24]);
  const sg = $('#starglow'); if (sg) sg.setAttribute('opacity', (0.3 + 0.5 * Math.min(1, today / 24)).toFixed(2));
  $('#dayLabel').textContent = 'dag ' + today;
  const dm = $('#demo'); if (dm) dm.hidden = !preview;
  const cu = $('#catchup');
  if (cu) {
    if (notStartedYet) {
      cu.hidden = false;
      cu.textContent = 'Welkom! Je kalender start op 1 december. Kom dan terug voor je eerste cadeau.';
    } else {
      let behind = 0; for (let i = 1; i < Math.min(today, 24); i++) if (!state.opened[i]) behind++;
      cu.hidden = preview || behind < 7;
      cu.textContent = 'Je loopt een weekje achter. Geen stress, de luikjes blijven op je wachten. Open vandaag het luikje van vandaag en laat de rest rustig liggen. Eén luikje per dag is genoeg.';
    }
  }
}

/* ---------- Mijn cadeaus: een lijstje van alle luikjes die al open zijn geweest ---------- */
const KORT = { 2: 'Durf te dromen' };
function refreshMijn() {
  const box = $('#mijn'), list = $('#mijnList'), btn = $('#mijnBtn');
  if (!box || !list || !btn) return;
  const open = [];
  for (let d = 1; d <= 24; d++) if (state.opened[d] && d <= today && DAYS[d]) open.push(d);
  box.hidden = guest || !open.length;
  list.innerHTML = open.map(d => '<button type="button" data-d="' + d + '"><b>' + d + '</b><span>' + esc((KORT[d] || DAYS[d].title).replace(/\.$/, '')) + '</span></button>').join('');
  $$('button', list).forEach(b => b.addEventListener('click', () => {
    const d = +b.dataset.d, door = $('.box[data-day="' + d + '"]', grid);
    if (door) openDay(d, door, true);
  }));
  if (!btn.dataset.ok) {
    btn.dataset.ok = '1';
    btn.addEventListener('click', () => { const o = list.hidden; list.hidden = !o; btn.setAttribute('aria-expanded', String(o)); });
  }
}

function openDay(d, door, direct) {
  if (busy) return;
  if (guest ? d !== today : d > today) {
    door.classList.remove('shake'); void door.offsetWidth; door.classList.add('shake');
    if (guest) { toast('Dit luikje is voor wie de hele kalender heeft.'); const gb = $('.guestbar'); if (gb) { gb.classList.remove('nudge'); void gb.offsetWidth; gb.classList.add('nudge'); } return; }
    toast('Nog even geduld. Luikje ' + d + ' gaat open op ' + dateLabel(d) + '.');
    return;
  }
  busy = true; lastDoor = door;
  state.opened[d] = true; bewaar(); door.classList.add('open'); door.classList.remove('today');
  const dr = door.getBoundingClientRect();
  const ox = dr.left + dr.width / 2, oy = dr.top + dr.height / 2;
  sheet.style.transformOrigin = ox + 'px ' + oy + 'px';
  sheet.style.setProperty('--ox', ox + 'px'); sheet.style.setProperty('--oy', oy + 'px');
  buildSheet(d);
  // vangnet: het luikje gaat altijd open, ook als het uitpakken haperte
  setTimeout(() => { try { showSheet(); } catch (e) { } try { endUnwrap(); } catch (e) { } }, 2600);
  if (reduce || direct) { showSheet(); return; }
  try { unwrap(d, door); } catch (e) { endUnwrap(); showSheet(); }
}

/* het luikje begint altijd bovenaan, en de binnenkant mag nooit los verschuiven:
   anders schuift '← Kalender' uit beeld en kun je er niet meer bij */
function naarBoven() {
  sheet.scrollTop = 0;
  const si = $('.sheet-inner', sheet); if (si) si.scrollTop = 0;
}
sheet.addEventListener('scroll', e => {
  const t = e.target;
  if (t.classList && t.classList.contains('sheet-inner') && t.scrollTop) t.scrollTop = 0;
}, true);

function showSheet() {
  busy = false;
  if (sheet.classList.contains('show')) return;
  sheet.classList.add('show');
  naarBoven();
  world.inert = true; document.body.style.overflow = 'hidden';
  const bk = $('.back', sheet); if (bk) bk.focus({ preventScroll: true });
  busy = false;
}

let unwrapTimers = [];
function endUnwrap() {
  unwrapTimers.splice(0).forEach(clearTimeout);
  const u = $('.unwrap', sheet.parentNode); if (u) u.remove();
  sheet.classList.remove('unwrapping');
}
function unwrap(d, door) {
  const r = BOX[d], bw = r[2] - r[0], bh = r[3] - r[1], SPLIT = 0.36;
  const dr = door.getBoundingClientRect(), W = innerWidth, H = innerHeight;
  const sc = Math.min(W * 0.62 / bw, H * 0.42 / bh, 4.2);
  const s0 = dr.width / bw, k = sc / s0;
  const dx = W / 2 - (dr.left + dr.width / 2), dy = H * 0.42 - (dr.top + dr.height / 2);
  const bg = (y0, hh) => 'background-image:url(/adventkalender/jurk.jpg);background-size:' + (1080 / bw * 100) + '% auto;background-position:' +
    (r[0] / (1080 - bw) * 100) + '% ' + (y0 / (1620 - hh) * 100) + '%';
  const sp = [[-110, -90], [100, -100], [-135, 0], [130, -10], [-70, -140], [65, -145], [0, -160], [-120, -50], [120, -55], [-40, 40], [45, 45]]
    .map((p, i) => '<i style="--x:' + p[0] + 'px;--y:' + p[1] + 'px;animation-delay:' + (0.9 + i * 0.03) + 's"></i>').join('');
  const u = h('div', 'unwrap');
  u.innerHTML = '<div class="glow"></div><div class="gwrap" style="left:' + dr.left + 'px;top:' + dr.top + 'px;width:' + dr.width + 'px;height:' + dr.height + 'px">' +
    '<div class="ginner"><div class="gt" style="' + bg(r[1], bh * SPLIT) + '"></div><div class="gb" style="' + bg(r[1] + bh * SPLIT, bh * (1 - SPLIT)) + '"></div></div></div>' +
    '<div class="sparks" style="top:' + (H * 0.42) + 'px">' + sp + '</div><p class="unwrap-hint">Tik om over te slaan</p>';
  sheet.parentNode.appendChild(u);
  sheet.classList.add('gifted', 'unwrapping');
  const wrap = $('.gwrap', u), inner = $('.ginner', u), gt = $('.gt', u), gb = $('.gb', u), glow = $('.glow', u);
  wrap.animate([{ transform: 'none' }, { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(' + (k * 1.08) + ')', offset: .8 },
    { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(' + k + ')' }], { duration: 550, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'forwards' });
  inner.animate([{ transform: 'rotate(0)' }, { transform: 'rotate(-5deg)', offset: .2 }, { transform: 'rotate(5deg)', offset: .5 },
    { transform: 'rotate(-3deg)', offset: .8 }, { transform: 'rotate(0)' }], { duration: 450, delay: 550, easing: 'ease-in-out' });
  const lift = bh * sc * 0.9;
  gt.animate([{ transform: 'none', opacity: 1 }, { transform: 'translate(-14px,' + (-lift) + 'px) rotate(-22deg)', opacity: 0 }],
    { duration: 500, delay: 950, easing: 'cubic-bezier(.4,0,.8,.6)', fill: 'forwards' });
  gb.animate([{ opacity: 1, transform: 'scale(1)' }, { opacity: 0, transform: 'scale(1.18)' }],
    { duration: 500, delay: 1000, easing: 'ease-out', fill: 'forwards' });
  glow.animate([{ opacity: 0, transform: 'translate(-50%,-50%) scale(.3)' }, { opacity: 1, transform: 'translate(-50%,-50%) scale(1)', offset: .35 }, { opacity: 0, transform: 'translate(-50%,-50%) scale(1.6)' }],
    { duration: 900, delay: 950, fill: 'both' });
  u.addEventListener('click', () => { showSheet(); endUnwrap(); });
  unwrapTimers.push(setTimeout(showSheet, 1100), setTimeout(endUnwrap, 1700));
}

/* Vanuit de finale een cadeau alsnog uitpakken: sluit je het luikje, dan sta je vanzelf weer in de finale */
let ronde24 = false;
function closeSheet(wissel) {
  if (!sheet.classList.contains('show')) return;
  const d24 = $('.box[data-day="24"]', grid);
  if (ronde24 && d24 && wissel !== 'door') { /* meteen door naar de finale, zonder de kalender er even tussen */
    cleanups.splice(0).forEach(f => { try { f(); } catch (e) { } });
    endUnwrap(); sheet.classList.remove('is-result'); refreshDoors(); bewaar(); lastDoor = d24; buildSheet(24); return;
  }
  cleanups.splice(0).forEach(f => { try { f(); } catch (e) { } });
  endUnwrap(); terugKnop(0); schermAan(false);
  sheet.classList.remove('show');
  world.inert = false; document.body.style.overflow = '';
  refreshDoors(); bewaar();
  setTimeout(() => { if (!sheet.classList.contains('show')) { sheet.innerHTML = ''; sheet.scrollTop = 0; } }, 700);
  if (lastDoor) lastDoor.focus({ preventScroll: true });
}

/* Het scherm blijft aan zolang een luikje open is, ook als je je ogen dicht hebt. Na tien minuten zonder aanraking mag de telefoon weer slapen. Dag 24 regelt dit zelf. */
const schermAan = (() => {
  let slot = null, wil = false, bezig = false, rust = 0;
  const los = () => { if (slot) slot.release().catch(() => { }); slot = null; };
  async function vraag() {
    if (!wil || slot || bezig || document.hidden || !navigator.wakeLock) return;
    bezig = true;
    try { const s = await navigator.wakeLock.request('screen'); slot = s; s.addEventListener('release', () => { if (slot === s) slot = null; }); if (!wil) los(); } catch (e) { }
    bezig = false;
  }
  const tik = () => { clearTimeout(rust); rust = setTimeout(los, 600000); vraag(); };
  addEventListener('pointerdown', () => { if (wil) tik(); }, true);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && wil) tik(); });
  return aan => { wil = aan; if (aan) tik(); else { clearTimeout(rust); los(); } };
})();
/* Sluit ze een luikje zonder op de knop te tikken, dan blijft wat ze typte toch bewaard */
function vangOp(ctx, ta, doe) {
  let nieuw = false; ta.addEventListener('input', () => { nieuw = true; });
  ctx.onClose(() => { const v = ta.value.trim(); if (nieuw && v && doe(v) !== false) { bewaar(); } });
}
/* zolang ze vanuit de finale cadeaus uitpakt, blijft de terugknop altijd in beeld */
function terugKnop(d) {
  const oud = $('.r24', sheet.parentNode); if (oud) oud.remove();
  sheet.classList.toggle('met24', !!ronde24 && d !== 24 && d > 0);
  if (!ronde24 || !d || d === 24) return;
  const b = h('button', 'r24'); b.type = 'button'; b.textContent = '← Klaar, ga verder';
  b.addEventListener('click', () => closeSheet()); sheet.parentNode.appendChild(b);
}
function buildSheet(d) {
  terugKnop(d); schermAan(d !== 24);
  const D = DAYS[d];
  sheet.scrollTop = 0;
  sheet.innerHTML =
    '<div class="sheet-inner"><svg class="bigico" viewBox="0 0 40 40" aria-hidden="true">' + ICON[D.type] + '</svg>' +
    '<div class="sheet-top"><button class="back" type="button">← Kalender</button><span class="sdate">' + (D.loose ? 'Voorproef' : 'Dag ' + d + ' · ' + esc(dateLabel(d))) + '</span></div>' +
    (D.noHead ? '' : '<h2 class="sheet-title">' + esc(D.title) + '</h2>') +
    (D.stelling ? '<p class="stelling">' + esc(D.stelling) + '</p>' : '') + (D.noHead ? '' : '<p class="sheet-intro">' + esc(D.intro) + '</p>') +
    '<div class="engine"></div>' +
    (D.noAfter ? '' :
      '<div class="after" hidden><p class="reaction" aria-live="polite"></p>' +
      (D.why ? '<button class="why-btn" type="button" aria-expanded="false">Waarom werkt dit?</button>' +
      '<p class="why" hidden>' + esc(D.why) + '</p>' : '') +
      '<button class="btn done-btn" type="button">Terug naar de kalender</button></div>') +
    '</div>';
  const after = $('.after', sheet), react = $('.reaction', sheet);
  $('.back', sheet).addEventListener('click', closeSheet);
  if (after) {
    const wb = $('.why-btn', sheet), wy = $('.why', sheet);
    if (wb) wb.addEventListener('click', () => { wy.hidden = !wy.hidden; wb.setAttribute('aria-expanded', String(!wy.hidden)); });
    $('.done-btn', sheet).addEventListener('click', closeSheet);
  }
  const ctx = {
    day: d, data: D, state: state, sheet: sheet, onClose: onClose,
    finish(text) {
      state.done[d] = true; bewaar();
      if (after) {
        react.textContent = text || ''; after.hidden = false;
        if (text) { try { after.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'nearest' }); } catch (e) { } }
      }
    }
  };
  ENG[D.type]($('.engine', sheet), ctx);
}

/* ---------- spelletjes ---------- */
const ENG = {};
const CIRC = 2 * Math.PI * 96;
const ringSvg = '<svg class="prog" viewBox="0 0 200 200" aria-hidden="true"><circle class="trk" cx="100" cy="100" r="96"/><circle class="bar" cx="100" cy="100" r="96"/></svg>';

const BOW = '<svg class="bow" viewBox="0 0 120 78" aria-hidden="true"><defs>' +
  '<linearGradient id="bl" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fbeab0"/><stop offset=".45" stop-color="#e3ba5a"/><stop offset="1" stop-color="#9c7127"/></linearGradient>' +
  '<linearGradient id="bi" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b78a33"/><stop offset=".6" stop-color="#d9ae50"/><stop offset="1" stop-color="#f3dc92"/></linearGradient>' +
  '<linearGradient id="bt" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e9c46a"/><stop offset="1" stop-color="#9a6f26"/></linearGradient>' +
  '<linearGradient id="bk" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#a97c2c"/><stop offset=".5" stop-color="#f6e2a0"/><stop offset="1" stop-color="#a97c2c"/></linearGradient></defs>' +
  '<g fill="url(#bt)" stroke="#8f6420" stroke-width=".8" stroke-linejoin="round"><path d="M54 46L38 73L47 69L51 76L63 51Z"/><path d="M66 46L82 73L73 69L69 76L57 51Z"/></g>' +
  '<g id="lp"><path d="M60 40C44 8 9 4 5 27C2 52 38 56 60 40Z" fill="url(#bl)" stroke="#8f6420" stroke-width=".9"/>' +
  '<path d="M58 39C45 20 24 17 17 27C13 40 40 47 58 39Z" fill="url(#bi)" opacity=".85"/>' +
  '<path d="M55 36C43 17 22 12 11 23" fill="none" stroke="#fff7d6" stroke-width="1.3" stroke-linecap="round" opacity=".7"/>' +
  '<path d="M52 41C40 38 24 38 14 33" fill="none" stroke="#8f6420" stroke-width=".7" opacity=".55"/></g>' +
  '<use href="#lp" transform="translate(120 0) scale(-1 1)"/>' +
  '<path d="M52 31Q60 26 68 31Q72 40 68 49Q60 53 52 49Q48 40 52 31Z" fill="url(#bk)" stroke="#8f6420" stroke-width=".9"/>' +
  '<path d="M56 30Q54 40 56 50M64 30Q66 40 64 50" fill="none" stroke="#8f6420" stroke-width=".6" opacity=".6"/></svg>';
const SPRIG = '<svg class="spr" viewBox="0 0 60 84" aria-hidden="true"><defs><linearGradient id="sg" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#b88a2e"/><stop offset="1" stop-color="#f3dc92"/></linearGradient></defs>' +
  '<g fill="url(#sg)" stroke="none"><path d="M8 82C14 56 24 32 52 4" fill="none" stroke="url(#sg)" stroke-width="1.1" stroke-linecap="round"/>' +
  '<g><path d="M0 0C5-2.4 11-2.4 16 0C11 2.4 5 2.4 0 0Z" transform="translate(11 70) rotate(-62) scale(1)"/><path d="M0 0C5-2.4 11-2.4 16 0C11 2.4 5 2.4 0 0Z" transform="translate(11 70) rotate(28) scale(1)"/><path d="M0 0C5-2.4 11-2.4 16 0C11 2.4 5 2.4 0 0Z" transform="translate(15 58) rotate(-58) scale(1)"/><path d="M0 0C5-2.4 11-2.4 16 0C11 2.4 5 2.4 0 0Z" transform="translate(16 58) rotate(34) scale(1)"/><path d="M0 0C5-2.4 11-2.4 16 0C11 2.4 5 2.4 0 0Z" transform="translate(20 46) rotate(-54) scale(0.95)"/><path d="M0 0C5-2.4 11-2.4 16 0C11 2.4 5 2.4 0 0Z" transform="translate(21 46) rotate(38) scale(0.95)"/><path d="M0 0C5-2.4 11-2.4 16 0C11 2.4 5 2.4 0 0Z" transform="translate(27 35) rotate(-52) scale(0.9)"/><path d="M0 0C5-2.4 11-2.4 16 0C11 2.4 5 2.4 0 0Z" transform="translate(28 35) rotate(42) scale(0.9)"/><path d="M0 0C5-2.4 11-2.4 16 0C11 2.4 5 2.4 0 0Z" transform="translate(35 25) rotate(-48) scale(0.8)"/><path d="M0 0C5-2.4 11-2.4 16 0C11 2.4 5 2.4 0 0Z" transform="translate(36 24) rotate(48) scale(0.8)"/><path d="M0 0C5-2.4 11-2.4 16 0C11 2.4 5 2.4 0 0Z" transform="translate(43 15) rotate(-44) scale(0.7)"/><path d="M0 0C5-2.4 11-2.4 16 0C11 2.4 5 2.4 0 0Z" transform="translate(44 14) rotate(52) scale(0.7)"/></g></g></svg>';
function sparkle(host) {
  for (let i = 0; i < 14; i++) {
    const a = Math.random() * Math.PI * 2, r = 70 + Math.random() * 90, p = document.createElement('i'); p.className = 'gs';
    p.style.cssText = '--x:' + Math.cos(a) * r + 'px;--y:' + Math.sin(a) * r * 0.7 + 'px;animation-delay:' + (Math.random() * .25) + 's';
    host.appendChild(p); setTimeout(() => p.remove(), 1600);
  }
}
function shareIt(txt, box) {
  const manual = () => {
    let ta = $('.sharetxt', box);
    if (!ta) { ta = document.createElement('textarea'); ta.className = 'sharetxt'; ta.readOnly = true; box.appendChild(ta); }
    ta.value = txt; ta.focus(); ta.select(); toast('Kopieer dit bericht en stuur het naar iemand.');
  };
  const note = m => { let n = $('.sharenote', box); if (!n) { n = document.createElement('p'); n.className = 'sharenote'; box.appendChild(n); } n.textContent = m; };
  const copy = () => { try { navigator.clipboard.writeText(txt).then(() => { toast('Gekopieerd.'); note('Je bericht is gekopieerd. Open WhatsApp of een ander berichtje, houd je vinger in het typvak en kies Plakken. Dan staat jouw uitdaging erin.'); }, manual); } catch (e) { manual(); } };
  if (navigator.share) navigator.share({ text: txt }).catch(err => { if (!err || err.name !== 'AbortError') copy(); });
  else copy();
}

ENG.minute = (root, ctx) => {
  const chRaw = window.__challengeTest != null ? window.__challengeTest : parseFloat(new URLSearchParams(location.search).get('score'));
  const ch = isFinite(chRaw) && chRaw >= 0 && chRaw <= 100 ? Math.round(chRaw) : null;
  const timers = []; let finished = false, best = null;
  const later = (fn, ms) => { const t = setTimeout(fn, ms); timers.push(t); return t; };
  ctx.onClose(() => { timers.forEach(clearTimeout); window.__challengeTest = null; });
  function confetti(stage, many) {
    const cols = ['#f1e3bd', '#dcc48e', '#c9a45c', '#fff', '#e9d7a8'];
    for (let i = 0; i < (many || 46); i++) {
      const p = document.createElement('i'); p.className = 'cf';
      p.style.cssText = 'left:' + (Math.random() * 100) + '%;background:' + cols[i % cols.length] + ';animation-delay:' + (Math.random() * .5) + 's;animation-duration:' + (1.6 + Math.random() * 1.4) + 's;--dx:' + ((Math.random() - .5) * 120) + 'px';
      stage.appendChild(p); later(() => p.remove(), 3600);
    }
  }
  const EIN_KORT = 'Vanaf jonge leeftijd leer je tijd te zien als iets dat vaststaat: voedertijden, schoolroosters, werktijden en klokken. Maar de klok is een uitvinding van mensen, en tijd is flexibeler dan we denken. Zelfs Einstein liet zien dat tijd niet absoluut is. Dat is precies waar Timebending® vandaan komt.';
  const EIN = 'Vanaf jonge leeftijd leer je tijd te zien als iets dat vaststaat. Als baby krijg je voedertijden en slaapschema\'s, volgens de 3 R\'s: rust, reinheid en regelmaat. Later komen schoolroosters, werktijden en klokken daar bovenop. Die vaste ritmes geven je het gevoel dat tijd jou bestuurt.<br><br>Maar de klok is een uitvinding van mensen. Eind 13e eeuw hingen de eerste mechanische klokken in kerktorens en gemeentehuizen, zodat we op afgesproken tijden samen konden komen. Door de jaren heen zijn we gaan geloven dat tijd een onbuigzame constante is. Toch passen we tijd al eeuwen aan, met zomer- en wintertijd en met het schrikkeljaar. Tijd is flexibel, zolang we het zo afspreken.<br><br>Ook Einstein liet zien dat tijd niet absoluut is. Volgens zijn relativiteitstheorie verstrijkt tijd langzamer voor een object dat zich sneller beweegt. Denk aan de tweelingparadox: als een van twee tweelingen in een raket met bijna de snelheid van het licht reist, veroudert hij minder snel dan zijn tweelingbroer die op aarde blijft. Dat is meetbaar: de satellieten van jouw navigatie moeten hun klokken daarom corrigeren. Hoewel de theorie op kosmische schaal geldt, geeft ze ons een waardevol inzicht: tijd is niet zo vast en onbeweeglijk als je misschien denkt. Dat is precies waar Timebending® vandaan komt.';
  const INS = {
    vroeg: [EIN,
      'Wie het druk heeft in zijn hoofd, schat een minuut korter in. Je aandacht zit bij iets anders en telt de seconden niet mee. Daarom was jouw minuut voorbij voordat de klok het zei.',
      'Zullen we een testje doen? Ga even rustig zitten. Adem diep in, hou het even vast en adem weer uit. Doe dit 3 tot 6 keer. Doe daarna de test nog eens. Is er iets veranderd?'],
    laat: [EIN,
      'Wie op de tijd let, ervaart hem langer. Daarom duurt een minuut wachten langer dan een minuut in een goed gesprek. Jouw minuut rekte op, omdat jouw aandacht op de tijd zat.',
      'Zullen we een testje doen? Zoek vijf blauwe dingen in de kamer en neem er rustig de tijd voor. Doe daarna de test nog eens en laat de tijd los. Is er iets veranderd?'],
    raak: [EIN,
      'Jij hebt een goed gevoel voor tijd. Zonder klok hield jouw lijf de maat. Tijdsbesef kun je voelen en trainen.',
      'Zullen we het moeilijker maken? Doe de test nog eens, maar nu terwijl je iets anders doet, zoals een kopje thee zetten of door de kamer lopen. Houd je de minuut dan ook vast?']
  };
  function render() {
    ctx.sheet.classList.remove('is-result');
    root.innerHTML =
      '<div class="stage"><div class="bulbs top"></div><div class="beams"></div>' +
      '<p class="showtitle"><small>Timebending®</small>Raad de minuut</p>' +
      (ch !== null ? '<p class="badge">Uitdager: <b>' + ch + '</b> punten. Kun jij dat verslaan?</p>' : '') +
      '<div class="board"><p class="bt">Hoe dichtbij kom jij?</p><div class="bigtime">0,0</div></div>' +
      '<button class="buzz go" type="button"><span>START</span></button>' +
      '<p class="hint">Tik op start. Tik daarna weer als jij denkt dat er precies een minuut voorbij is.</p>' +
      '<div class="sharebox"></div><div class="bulbs bot"></div></div>';
    const stage = $('.stage', root), bt = $('.bt', root), big = $('.bigtime', root), buzz = $('.buzz', root), hint = $('.hint', root), sb = $('.sharebox', root);
    let phase = 0, t0 = 0;
    buzz.addEventListener('click', () => {
      if (phase === 0) {
        phase = 1; t0 = performance.now(); stage.classList.add('live');
        buzz.className = 'buzz stop'; buzz.firstChild.textContent = 'NU!';
        bt.textContent = 'De minuut loopt'; big.textContent = '· · ·';
        hint.textContent = 'Tik op NU! zodra jij denkt dat de minuut om is.';
      } else if (phase === 1) {
        phase = 2; const s = (performance.now() - t0) / 1000;
        stage.style.minHeight = stage.offsetHeight + 'px';
        stage.classList.remove('live'); buzz.hidden = true; hint.hidden = true; state.minute.push(s);
        bt.textContent = 'En de tijd is...'; stage.classList.add('drum');
        let n = 0; const roll = setInterval(() => { big.textContent = nl(Math.random() * 99, 1); if (++n > 16) clearInterval(roll); }, 90); timers.push(roll);
        later(() => {
          stage.classList.remove('drum');
          const diff = Math.abs(s - 60), pts = Math.max(0, Math.round(100 - diff * 4));
          best = best === null ? pts : Math.max(best, pts); state.minuteBest = Math.max(state.minuteBest || 0, pts);
          const prev = state.minutePrev || null; state.minutePrev = { pts: pts, diff: diff };
          big.textContent = nl(s, 1); bt.textContent = 'Jouw minuut in seconden';
          const way = s < 60 ? 'te vroeg' : 'te laat';
          const perfect = Math.round(s * 10) === 600;
          let v = perfect ? 'Precies een minuut. Jouw gevoel en de klok tikken als één.'
            : pts >= 95 ? 'Bijna perfect. Jouw gevoel loopt gelijk met de klok.'
            : pts >= 80 ? 'Heel knap. Maar ' + nl(diff, 1) + ' seconden ernaast.'
            : pts >= 50 ? nl(diff, 1) + ' seconden ' + way + '. Dat is aardig dichtbij.'
            : s < 60 ? 'Veel te vroeg. Jouw tijd gaat snel vandaag.'
            : 'Veel te laat. Jouw minuut rekte flink op.';
          let cmp = '';
          if (ch !== null) cmp = pts > ch ? ' Je verslaat de uitdager!' : pts === ch ? ' Gelijkspel met de uitdager.' : ' De uitdager wint. Probeer het nog eens.';
          const I = s < 55 ? INS.vroeg : s > 65 ? INS.laat : INS.raak;
          let prog = '';
          if (prev) {
            const dp = pts - prev.pts;
            const pm = dp >= 10 ? 'Goed bezig! Je zit een stuk dichterbij.' : dp > 0 ? 'Dichterbij dan net. Je tijdsbesef stelt zich bij.' : dp === 0 ? 'Precies even ver als net.' : 'Dit keer iets verder weg. Dat hoort erbij, tijdsbesef schommelt. Probeer het nog eens.';
            prog = '<div class="progress"><p class="pl">Vorige keer <b>' + prev.pts + '</b> punten (' + nl(prev.diff, 1) + ' seconden ernaast)<br>Nu <b>' + pts + '</b> punten (' + nl(diff, 1) + ' seconden ernaast)</p><p class="pm">' + pm + '</p><p class="pt">Je speelt niet alleen voor de punten. Elke ronde stelt je tijdsbesef bij en traint het. Kom dus gerust nog eens terug.</p></div>';
          }
          sb.innerHTML = '<p class="score"><b>' + pts + '</b> punten' + (best > pts ? '<span>beste score: ' + best + '</span>' : '') + '</p><p class="verdict">' + v + cmp + '</p>' + prog +
            '<div class="insight"><p><b>Weetje: hoe wij tijd leerden zien</b><span class="kort">' + EIN_KORT + '</span><span class="lang" hidden>' + I[0] + '</span><button class="lees" type="button" aria-expanded="false">Lees meer</button></p><p><b>Weetje over jouw minuut</b>' + I[1] + '</p><p><b>Tip: een testje</b>' + I[2] + '</p></div>';
          const lees = $('.lees', sb);
          if (lees) lees.addEventListener('click', () => {
            const open = $('.lang', sb).hidden;
            $('.lang', sb).hidden = !open; $('.kort', sb).hidden = open;
            lees.textContent = open ? 'Lees minder' : 'Lees meer'; lees.setAttribute('aria-expanded', String(open));
          });
          const share = document.createElement('button'); share.type = 'button'; share.className = 'btn big'; share.textContent = 'Daag iemand uit';
          const again = document.createElement('button'); again.type = 'button'; again.className = 'btn ghost big'; again.textContent = 'Nog een keer';
          sb.appendChild(share); sb.appendChild(again);
          if (guest) { const o = document.createElement('div'); o.className = 'guestoffer'; o.innerHTML = '<p>Dit was een onderdeel van de Timebending® Adventskalender. Wil je ook de andere cadeaus ontvangen?</p>'; const bb = document.createElement('button'); bb.type = 'button'; bb.className = 'btn big'; bb.textContent = 'Ja, ik wil de andere cadeaus · €9,95'; bb.addEventListener('click', buyGo); o.appendChild(bb); sb.appendChild(o); }
          const url = location.origin + location.pathname + '?score=' + pts;
          const txt = 'Ik haalde ' + pts + ' punten bij Raad de minuut in de Timebending® Adventskalender. Kun jij mij verslaan? ' + url;
          share.addEventListener('click', () => shareIt(txt, sb));
          again.addEventListener('click', render);
          stage.style.minHeight = '';
          stage.classList.add('reveal'); ctx.sheet.classList.add('is-result'); sparkle($('.board', stage));
          if (perfect) {
            const pf = document.createElement('div'); pf.className = 'perfect'; pf.setAttribute('aria-hidden', 'true'); pf.textContent = 'PERFECT!';
            stage.appendChild(pf); later(() => pf.remove(), 4200);
            confetti(stage, 140); later(() => confetti(stage, 90), 900);
          } else if (pts >= 80) confetti(stage);
          if (!finished) { finished = true; ctx.finish(''); }
        }, 1700);
      }
    });
  }
  render();
};

ENG.kaarten = (root, ctx) => {
  const KFOTO=['rust','terug','licht','thuis','liefde','verb','magie','los','ritme','blij','vieren','nu'];
    const CARDS = [
    ['Rust', 'Hier vind je alles'], ['Terugtrekken', 'Neem de tijd voor bezinning'], ['Licht', 'Wat mag uit de schaduw?'],
    ['Thuis', 'Thuis begint bij jou'], ['Liefde', 'Heb lief met een open hart'], ['Verbinding', 'Waar vind je verbinding?'],
    ['Magie', 'Het mag een beetje magisch voelen'], ['Loslaten', 'Laat los wat je niet meer dient'], ['Ritme', 'Niets bloeit het hele jaar'],
    ['Blijheid', 'Wat maakt je nu blij?'], ['Vieren', 'Succes zit in de kleine dingen'], ['Nu', 'Het moment is nu']
  ];
  const N = CARDS.length, STEP = 360 / N;
  const order = CARDS.map((c, i) => i).sort(() => Math.random() - .5);
  let ang = Math.random() * 360, raf = 0, last = 0, picking = false, alive = true, picked = false, modeSet = true, held = false;
  ctx.onClose(() => { alive = false; cancelAnimationFrame(raf); });
  root.innerHTML =
    '<div class="kdeck"><div class="kmode" role="group" aria-label="Aantal kaarten"><button type="button" data-m="1">1 kaart</button><button type="button" data-m="3">3 kaarten</button></div><p class="kmodehint"></p><div class="kstage"><div class="klight"><span>Alles is energie.</span></div><div class="kring"></div></div>' +
        '<div class="kpick" hidden></div></div>';
  const ring = $('.kring', root), stage = $('.kstage', root), hint = { hidden: false }, pick = $('.kpick', root);
  order.forEach((ci, i) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'kcard'; b.setAttribute('aria-label', 'Kaart ' + (i + 1));
    b.style.transform = 'rotateY(' + (i * STEP) + 'deg) translateZ(var(--kr))';
    b.innerHTML = '<span class="kfr"></span><span class="korn"><i></i></span>';
    b.addEventListener('click', () => choose(i, ci));
    ring.appendChild(b);
  });
  function paint() { ring.style.transform = 'rotateX(-6deg) rotateY(' + ang.toFixed(2) + 'deg)'; }
  function loop(t) {
    if (!alive) return;
    if (!last) last = t; const dt = Math.min(.12, (t - last) / 1000); last = t;
    if (!picking && !held && !document.hidden) { ang -= dt * 60; paint(); }
    raf = requestAnimationFrame(loop);
  }
  ring.addEventListener('pointerdown', () => { held = true; });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(ev => ring.addEventListener(ev, () => { setTimeout(() => { held = false; }, 60); }));
  paint();
  if (!reduce) raf = requestAnimationFrame(loop);
  function choose(i, ci) {
    if (picking || picked || $$('.kcard', ring)[i].classList.contains('kdone')) return; picking = true;
    const want = -i * STEP; let d = ((want - ang) % 360 + 540) % 360 - 180;
    const from = ang, t0 = performance.now(), dur = reduce ? 1 : 900;
    $$('.kcard', ring).forEach((c, k) => c.classList.toggle('kchosen', k === i));
    (function mv(now) {
      if (!alive) return;
      const p = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - p, 3);
      ang = from + d * e; paint();
      if (p < 1) requestAnimationFrame(mv); else reveal(ci, i);
    })(t0);
  }
  const deck = root.querySelector('.kdeck');
  const VRAGEN = ['Waar resoneert deze kaart bij mij?', 'Wat komt er direct bij me op?', 'Welke gevoelens ervaar ik?', 'Welke sensaties merk ik op in mijn lichaam?', 'Aan welk thema in mijn leven linkt het?', 'Wat mag ik leren van het feit dat ik deze kaart vandaag ontvang?'];
  const VRAGEN2 = ['Zie je het verband?', 'Wat maakt dat deze kaarten elkaar verbinden?'];
  const STAPPEN = ['verleden', 'heden', 'toekomst'];
  /* kompas: de eerste trekking met 1 kaart en de eerste met 3 kaarten gaan mee naar dag 24 */
  const startLeg = () => !guest && !!state.kompas1 && !state.kompas3;
  let got = [], extra = [], legging = startLeg();
  const faceHtml = (ci, mini) => { const c = CARDS[ci]; return '<div class="kface kbg' + (ci % 6) + '" style="background-image:linear-gradient(180deg,rgba(10,2,16,.05) 30%,rgba(10,2,16,.82) 100%),url(/adventkalender/k/' + KFOTO[ci] + '.jpg)"><i class="kc a"></i><i class="kc b"></i><i class="kc c"></i><i class="kc d"></i><i class="korn2"></i>' + (mini ? '' : '<i class="kshine"></i>') + '<span class="kword">' + esc(c[0]) + '</span>' + (c[1] && !mini ? '<span class="kline">' + esc(c[1]) + '</span>' : '') + '</div>'; };
  const fit = (scope) => { const w = $('.kword', scope), f = $('.kface', scope); let fs = 46; w.style.fontSize = fs + 'px'; while (fs > 16 && w.scrollWidth > f.clientWidth - 36) { fs -= 1; w.style.fontSize = fs + 'px'; } return fs; };
  const mk = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt) e.textContent = txt; return e; };
  const addVragen = (list) => { const v = mk('div', 'kvragen'); list.forEach(q => v.appendChild(mk('p', '', q))); deck.appendChild(v); extra.push(v); };
  function clearAll() {
    ctx.sheet.classList.remove('is-result'); picked = false; picking = false; got = [];
    pick.hidden = true; pick.innerHTML = ''; extra.forEach(e => e.remove()); extra = [];
    stage.classList.remove('kgone'); hint.hidden = false; modeSet = true; legging = startLeg();
    $$('.kcard', ring).forEach(k => { k.classList.remove('kchosen', 'kdone'); });
    modeShow();
  }
  const modeEl = $('.kmode', root);
  function hintHtml() {
    const intent = '<span class="kint">' + (legging ? 'Verleden · heden · toekomst' : 'Jouw woord voor 2027') + '</span>';
    if (guest) return intent;
    if (state.kompas1 && state.kompas3) return 'De kaarten voor je kompas zijn getrokken.<br>Trek opnieuw, met je eigen intentie.';
    if (legging ? state.kompas3 : state.kompas1) return (legging ? 'Je kaarten voor je kompas zijn getrokken.' : 'Je kaart voor je kompas is getrokken.') + '<br>Trek opnieuw, met je eigen intentie.';
    return intent + '<br>' + (legging ? 'Deze kaarten gaan' : 'Deze kaart gaat') + ' mee naar jouw kompas op 24 december.';
  }
  function addNote(slot) {
    const k = state[slot]; const meer = k.kaart.length > 1;
    const w = mk('div', 'knote');
    w.appendChild(mk('p', 'knote-t', meer ? 'Schrijf erbij wat deze woorden in je wakker maken.' : 'Schrijf erbij wat dit woord in je wakker maakt.'));
    const ta = mk('textarea', 'dr-rnote'); ta.value = k.note || '';
    ta.addEventListener('input', () => { k.note = ta.value; bewaar(); });
    w.appendChild(ta);
    const b = mk('button', 'btn big', 'Bewaar bij je kompas'); b.type = 'button';
    b.addEventListener('click', () => { k.note = ta.value; bewaar(); toast('Bewaard bij je kompas.'); });
    w.appendChild(b);
    w.appendChild(mk('p', 'knote-s', 'Kom terug wanneer je wilt en trek opnieuw, met je eigen intentie.'));
    deck.appendChild(w); extra.push(w);
  }
  function modeShow() {
    modeEl.hidden = got.length > 0;
    const mh = $('.kmodehint', root);
    if (mh) { mh.hidden = got.length > 0; mh.innerHTML = hintHtml(); }
    $$('button', modeEl).forEach(b => b.classList.toggle('on', modeSet && (b.dataset.m === '3') === legging));
    const k = $('.kstep', deck); if (k && !legging && !got.length) k.remove();
    if (legging && !got.length) stepTxt();
  }
  $$('button', modeEl).forEach(b => b.addEventListener('click', () => { if (picking || got.length) return; legging = b.dataset.m === '3'; modeSet = true; modeShow(); }));
  modeShow();
  function clearExtra() { extra.forEach(e => e.remove()); extra = []; }
  function buttons(shareTxt) {
    const cta = mk('div', 'kcta');
    cta.appendChild(mk('p', 'kcta-t', 'In 2027 komt het nieuwe Timebending® kaartendek uit.'));
    cta.appendChild(mk('p', 'kcta-s', 'Wil je als eerste op de hoogte zijn en gebruikmaken van de unieke korting van 50%? Zet jezelf op de wachtlijst.'));
    const wb = mk('button', 'btn big', 'Zet me op de wachtlijst'); wb.type = 'button';
    wb.addEventListener('click', () => { if (WAIT_URL) window.open(WAIT_URL, '_blank', 'noopener'); else toast('De link naar de wachtlijst komt hier te staan.'); });
    cta.appendChild(wb); deck.appendChild(cta); extra.push(cta);
    if (guest) {
      const o = mk('div', 'guestoffer'); o.appendChild(mk('p', '', 'Dit was een onderdeel van de Timebending® Adventskalender. Wil je ook de andere cadeaus ontvangen?'));
      const bb = mk('button', 'btn big', 'Ja, ik wil de andere cadeaus · €9,95'); bb.type = 'button'; bb.addEventListener('click', buyGo);
      o.appendChild(bb); deck.appendChild(o); extra.push(o);
    }
    const r2 = mk('div', 'sharebox ksoft');
    const sh = mk('button', 'klink', got.length > 1 ? 'Deel jouw kaarten' : 'Deel jouw kaart'); sh.type = 'button';
    sh.addEventListener('click', () => shareIt(shareTxt, r2));
    const ag = mk('button', 'klink', 'Opnieuw'); ag.type = 'button'; ag.addEventListener('click', clearAll);
    r2.appendChild(sh); r2.appendChild(ag);
    deck.appendChild(r2); extra.push(r2);
  }
  function options(canMore, canLeg) {
    if (!canMore && !canLeg) return;
    const r = mk('div', 'sharebox kopts');
    if (canMore) { const mo = mk('button', 'btn big', 'Nog een kaart'); mo.type = 'button'; mo.addEventListener('click', more); r.appendChild(mo); }
    if (canLeg) { const lg = mk('button', 'btn ghost big', 'Verleden · heden · toekomst'); lg.type = 'button'; lg.addEventListener('click', () => { clearAll(); legging = true; stepTxt(); }); r.appendChild(lg); }
    deck.appendChild(r); extra.push(r);
  }
  function stepTxt() { let t = $('.kstep', deck); if (!t) { t = mk('p', 'kstep'); deck.insertBefore(t, stage); extra.push(t); } t.textContent = legging ? 'Kies je kaart voor ' + STAPPEN[got.length] : 'Kies nog een kaart'; }
  function more() {
    clearExtra(); picked = false; picking = false;
    pick.hidden = false; pick.innerHTML = minis();
    stage.classList.remove('kgone'); hint.hidden = true; ctx.sheet.classList.remove('is-result');
    stepTxt();
    fitMinis();
  }
  function minis() { return '<div class="k3">' + got.map((g, n) => '<div class="kitem"><div class="kmini">' + faceHtml(g, true) + '</div>' + (legging ? '<b>' + STAPPEN[n] + '</b>' : '') + '</div>').join('') + '</div>'; }
  function fitMinis() { const sizes = $$('.kitem', pick).map(it => fit(it)); const m = Math.min.apply(null, sizes); $$('.kitem .kword', pick).forEach(w => { w.style.fontSize = m + 'px'; }); }
  const link = () => location.origin + location.pathname + '?gast=kaart';
  function reveal(ci, i) {
    picked = true; got.push(ci); modeEl.hidden = true;
    const k = $$('.kcard', ring)[i]; if (k) { k.classList.remove('kchosen'); k.classList.add('kdone'); }
    clearExtra();
    stage.classList.add('kgone'); hint.hidden = true;
    pick.hidden = false;
    ctx.sheet.classList.add('is-result');
    if (legging && got.length < 3) { more(); return; }
    const slot = legging ? 'kompas3' : 'kompas1';
    const isKompas = !guest && !state[slot];
    if (isKompas) { state[slot] = { kaart: got.map(g => CARDS[g][0]), note: '', dag: realDay() || 8 }; bewaar(); }
    if (got.length === 1) {
      const c = CARDS[ci];
      pick.innerHTML = faceHtml(ci, false); fit(pick);
      addVragen(VRAGEN);
      if (isKompas) addNote(slot);
      buttons('Ik trok het woord ' + c[0] + ' uit de Timebending® Adventskalender: ' + c[1] + '. ' + link());
    } else {
      pick.innerHTML = minis(); fitMinis();
      addVragen(VRAGEN2);
      if (isKompas) addNote(slot);
      buttons('Mijn kaarten uit de Timebending® Adventskalender: ' + got.map((g, n) => (legging ? STAPPEN[n] + ' ' : '') + CARDS[g][0]).join(', ') + '. ' + link());
    }
    ctx.finish('');
  }
};

ENG.clock = (root, ctx) => {
  let ticks = '';
  for (let i = 0; i < 12; i++) ticks += '<line class="tk" x1="100" y1="10" x2="100" y2="' + (i % 3 ? 18 : 24) + '" transform="rotate(' + (i * 30) + ' 100 100)"/>';
  root.innerHTML =
    '<svg class="clock" viewBox="0 0 200 200" aria-hidden="true"><circle class="cf" cx="100" cy="100" r="94"/>' + ticks +
    '<line class="h1" id="ch" x1="100" y1="100" x2="100" y2="58"/><line class="h2" id="cm" x1="100" y1="100" x2="100" y2="36"/>' +
    '<line class="h3" id="cs" x1="100" y1="114" x2="100" y2="24"/><circle class="hub" cx="100" cy="100" r="5"/></svg>' +
    '<p class="cap" id="cap" aria-live="polite"></p>' +
    '<div class="slide-wrap"><input type="range" id="sp" min="0" max="100" value="46" aria-label="Hoe snel voelt vandaag"><div class="range-lab"><span>traag</span><span>razendsnel</span></div></div>' +
    '<button class="btn big" type="button">Zo voelt vandaag</button>';
  const ch = $('#ch', root), cm = $('#cm', root), cs = $('#cs', root), sp = $('#sp', root), cap = $('#cap', root);
  let speed = 1, virt = Date.now() / 1000, last = performance.now(), raf = 0, alive = true;
  function setSpeed() { speed = 0.2 * Math.pow(40, sp.value / 100); cap.textContent = 'Tempo ' + nl(speed, 1) + ' keer'; }
  setSpeed(); sp.addEventListener('input', setSpeed);
  function loop(now) {
    if (!alive) return;
    virt += (now - last) / 1000 * speed; last = now;
    ch.setAttribute('transform', 'rotate(' + ((virt / 3600 % 12) * 30) + ' 100 100)');
    cm.setAttribute('transform', 'rotate(' + ((virt / 60 % 60) * 6) + ' 100 100)');
    cs.setAttribute('transform', 'rotate(' + ((virt % 60) * 6) + ' 100 100)');
    raf = requestAnimationFrame(loop);
  }
  raf = requestAnimationFrame(loop);
  ctx.onClose(() => { alive = false; cancelAnimationFrame(raf); });
  $('.btn', root).addEventListener('click', () => {
    state.clock = speed;
    ctx.finish(speed < 0.7 ? 'Vandaag kroop de tijd. Een goede dag om ergens niets van te vinden.'
      : speed < 2 ? 'Gewoon tempo. Dat gebeurt maar zelden in december.'
      : speed < 5 ? 'Hoog tempo. De klok heeft moeite je bij te houden.'
      : 'Razendsnel. Vandaag zat jij in de achtbaan en de klok keek vanaf de kant.');
  });
};

ENG.niksen = (root, ctx) => {
  const T = 60;
  root.innerHTML = '<div class="dial">' + ringSvg + '<div class="dialtxt">Klaar?</div></div><p class="whisper" aria-live="polite"></p><button class="btn big" type="button">Start</button>';
  const bar = $('.bar', root), tx = $('.dialtxt', root), wh = $('.whisper', root), btn = $('.btn', root);
  bar.style.strokeDasharray = CIRC; bar.style.strokeDashoffset = CIRC;
  let running = false, t0 = 0, raf = 0, timers = [];
  const LINES = [[10, 'Ergens ligt een to-do-lijst nu te trillen.'], [24, 'Je duim wil scrollen.'], [38, 'Dit is nog altijd niets doen.'], [52, 'Nog even. Dat woord hoort hier niet.']];
  function clear() { running = false; cancelAnimationFrame(raf); timers.forEach(clearTimeout); timers = []; sheet.removeEventListener('pointerdown', onTouch); }
  function onTouch() { stop(); }
  function stop() {
    if (!running) return;
    const s = Math.min(T, (performance.now() - t0) / 1000);
    clear(); state.niks = s; wh.textContent = '';
    tx.innerHTML = nl(s) + '<small>seconden</small>';
    ctx.finish(s >= T ? '60 seconden. Jij wint. Een paard staat hier gewoon zo.'
      : s >= 30 ? nl(s) + ' seconden. Dat is een halve minuut zonder iets. Respect.'
      : s >= 10 ? nl(s) + ' seconden. Je duim had er genoeg van.'
      : nl(s) + ' seconden. Je duim won ruim.');
  }
  function tick(now) {
    if (!running) return;
    const p = Math.min(1, (now - t0) / 1000 / T);
    bar.style.strokeDashoffset = CIRC * (1 - p);
    if (p >= 1) { stop(); return; }
    raf = requestAnimationFrame(tick);
  }
  btn.addEventListener('click', () => {
    running = true; t0 = performance.now(); btn.hidden = true; tx.textContent = 'Niks.'; wh.textContent = 'Raak het scherm niet aan.';
    LINES.forEach(l => timers.push(setTimeout(() => { if (running) wh.textContent = l[1]; }, l[0] * 1000)));
    timers.push(setTimeout(() => sheet.addEventListener('pointerdown', onTouch), 500));
    raf = requestAnimationFrame(tick);
  });
  ctx.onClose(clear);
};

ENG.bingo = (root, ctx) => {
  root.innerHTML = '<div class="bingo"></div><p class="whisper" aria-live="polite">Tik wat je herkent.</p><button class="btn ghost big" type="button" hidden>Ik ben klaar</button>';
  const g = $('.bingo', root), wh = $('.whisper', root), end = $('.btn', root);
  const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
  const on = new Set(); let won = false;
  BINGO.forEach((it, i) => {
    const c = h('button', 'cell', esc(it[0])); c.type = 'button'; c.setAttribute('aria-pressed', 'false');
    c.addEventListener('click', () => {
      const p = c.getAttribute('aria-pressed') === 'true';
      c.setAttribute('aria-pressed', String(!p)); p ? on.delete(i) : on.add(i);
      state.cross = on.size;
      end.hidden = on.size === 0;
      wh.textContent = p ? 'Tik wat je herkent.' : nl(it[1] + 1).replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ' anderen kruisten dit vandaag ook aan (voorbeeldcijfer).';
      if (!won && LINES.some(l => l.every(k => on.has(k)))) { won = true; ctx.finish('Bingo. Dit was gewoon een dinsdag in december.'); }
    });
    g.appendChild(c);
  });
  end.addEventListener('click', () => ctx.finish('Je kruiste ' + on.size + (on.size === 1 ? ' zin' : ' zinnen') + ' aan. Zo klinkt december.'));
};

function shoeSvg(k, i) {
  const id = 'sg' + i;
  const fill = k === 'bont' ? 'url(#' + id + ')' : k === 'wit' ? '#F5EEDF' : k === 'vos' ? '#A8582B' : k === 'zwart' ? '#14101C' : '#D4AF6A';
  const stroke = k === 'zwart' ? '#D4AF6A' : 'rgba(0,0,0,.35)';
  return '<svg viewBox="0 0 100 100" aria-hidden="true"><defs><linearGradient id="' + id + '" x1="0" x2="1" y1="0" y2="0"><stop offset="0.5" stop-color="#F5EEDF"/><stop offset="0.5" stop-color="#14101C"/></linearGradient></defs>' +
    '<path d="M26 90 C6 66 4 20 50 8 C96 20 94 66 74 90 L61 90 C73 66 73 36 50 29 C27 36 27 66 39 90 Z" fill="' + fill + '" stroke="' + stroke + '" stroke-width="2.5" stroke-linejoin="round"/>' +
    '<g fill="#0B0712" opacity=".7"><circle cx="22" cy="64" r="2.6"/><circle cx="20" cy="45" r="2.6"/><circle cx="29" cy="26" r="2.6"/><circle cx="71" cy="26" r="2.6"/><circle cx="80" cy="45" r="2.6"/><circle cx="78" cy="64" r="2.6"/></g></svg>';
}
ENG.kudde = (root, ctx) => {
  root.innerHTML = '<div class="shoes"></div><div class="hcard" aria-live="polite"><p class="hline">Tik op een hoefijzer.</p></div>';
  const row = $('.shoes', root), card = $('.hcard', root);
  HORSES.forEach((hs, i) => {
    const b = h('button', 'shoe', shoeSvg(hs.k, i) + '<span>' + esc(hs.name) + '</span>'); b.type = 'button'; b.setAttribute('aria-pressed', 'false');
    b.addEventListener('click', () => {
      $$('.shoe', row).forEach(x => x.setAttribute('aria-pressed', 'false'));
      b.setAttribute('aria-pressed', 'true'); state.horse = hs.k;
      card.innerHTML = '<p class="hname">' + esc(hs.name) + '</p><p class="hline">“' + esc(hs.line) + '”</p>';
      ctx.finish('Dit advies reist mee in je dag.');
    });
    row.appendChild(b);
  });
};

ENG.card = (root, ctx) => {
  const c = ctx.data.card;
  root.innerHTML =
    '<button class="flip" type="button" aria-label="Draai de kaart om"><span class="flip-in">' +
    '<span class="face front"><svg viewBox="0 0 40 40" aria-hidden="true"><path d="' + SP_DOOR + '" fill="none" stroke="currentColor" stroke-width="1.1" stroke-linecap="round"/></svg><span>Tik om te draaien</span></span>' +
    '<span class="face rev"><span class="cw">' + esc(c.word) + '</span><span class="cs">' + esc(c.sentence) + '</span><span class="cx">Voorbeeldkaart</span></span>' +
    '</span></button><button class="btn ghost big" type="button" hidden>Bewaar in mijn deck</button>';
  const fl = $('.flip', root), keep = $('.btn', root);
  fl.addEventListener('click', () => {
    if (fl.classList.contains('flipped')) return;
    fl.classList.add('flipped'); fl.setAttribute('aria-label', c.word + '. ' + c.sentence); keep.hidden = false;
    ctx.finish('Lees hem één keer langzaam.');
  });
  keep.addEventListener('click', () => {
    const k = !state.cards[ctx.day]; state.cards[ctx.day] = k;
    keep.textContent = k ? 'Bewaard in mijn deck' : 'Bewaar in mijn deck';
    toast(k ? 'Kaart bewaard in je deck.' : 'Kaart weer losgelaten.');
  });
};

ENG.contrast = (root, ctx) => {
  const BLOG_URL = 'https://www.meavia.nu/contrast';
  const PAIRS = [['Verdriet', 'geluk'], ['Somber', 'blij'], ['Druk', 'rust'], ['Saai', 'inspirerend'], ['Makkelijk', 'moeilijk'], ['Snel', 'langzaam']];
  const END = 'Jij maakt het de moeite waard.';
  let alive = true, timers = [], busy = false, finished = false;
  ctx.onClose(() => { alive = false; timers.forEach(clearTimeout); });
  const later = (fn, ms) => { timers.push(setTimeout(() => { if (alive) fn(); }, ms)); };
  root.innerHTML =
    '<button class="cn-card" type="button" aria-label="Contrast. Contrast geeft je leven glans. Tik om de kaart nog een keer te zien.">' +
    '<span class="cn-ph"></span><span class="cn-shade"></span>' +
    '<i class="gc a"></i><i class="gc b"></i><i class="gc c"></i><i class="gc d"></i>' +
    '<span class="cn-txt">' +
    '<span class="cn-line">Contrast geeft je leven glans.</span><span class="cn-rule"></span>' +
    '<span class="cn-slot" aria-live="off"></span><span class="cn-end in">' + esc(END) + '</span></span></button>';
  const more = document.createElement('div');
  more.className = 'cn-more';
  more.innerHTML = '<p>Je herkent licht pas door donker, en rust pas door drukte. Zonder tegenpool verdwijnt het referentiepunt, en daarmee verdwijnt ook het zicht op wat goed is. Dat geldt voor je hele leven, voor verdriet en geluk, somber en blij, druk en rust, saai en inspirerend, makkelijk en moeilijk, snel en langzaam. <a class="cn-more-link" href="' + (BLOG_URL || '#') + '"' + (BLOG_URL ? ' target="_blank" rel="noopener"' : '') + '>meer…</a></p>';
  root.appendChild(more);
  $('.cn-more-link', more).addEventListener('click', e => { if (!BLOG_URL) { e.preventDefault(); toast('De link naar het blog volgt nog'); } });
  const card = $('.cn-card', root), ph = $('.cn-ph', root), slot = $('.cn-slot', root);
  const grey = () => { };
  function showEnd() {
    slot.innerHTML = '';
    busy = false;
    if (!finished) { finished = true; ctx.finish(''); }
  }
  function run() {
    if (busy) return; busy = true;
    timers.forEach(clearTimeout); timers = [];
    slot.innerHTML = '';
    if (reduce) {
      grey(1);
      slot.innerHTML = '<span class="cn-all">' + PAIRS.map(p => esc(p[0]) + ' en ' + esc(p[1])).join('. ') + '.</span>';
      later(showEnd, 50); return;
    }
    ph.style.transition = 'none'; grey(0);
    void ph.offsetWidth; ph.style.transition = '';
    const STEP = 2500;
    PAIRS.forEach((p, i) => {
      later(() => {
        slot.innerHTML = '<span class="cn-pair"><b class="a">' + esc(p[0]) + '</b><i>en</i><b class="b">' + esc(p[1]) + '</b></span>';
        const el = $('.cn-pair', slot);
        requestAnimationFrame(() => el.classList.add('in'));
        later(() => el.classList.add('two'), 650);
        later(() => { grey((i + 1) / PAIRS.length); }, 650);
        later(() => el.classList.add('out'), STEP - 380);
      }, 900 + i * STEP);
    });
    later(showEnd, 900 + PAIRS.length * STEP);
  }
  card.addEventListener('click', () => { if (finished && !busy) run(); });
  grey(0);
  later(run, 400);
};

ENG.whitney = (root, ctx) => {
  const BLOG_URL = 'https://meavia.nu/de-mooiste-liefde-begint-bij-jezelf/';
  const CITAAT = "HIER-JOUW-REGEL";
  const SPOTIFY = 'https://open.spotify.com/embed/track/6yJxCltgtmGxIgKOS6ndnu?utm_source=generator&theme=0';
  const st = ctx.state;
  const eigen = st.nummer9 || null;
  const heeftCitaat = !!CITAAT && CITAAT.indexOf('JOUW-REGEL') < 0;
  root.innerHTML =
    '<div class="wh">' +
    '<figure class="wh-hero"><img src="/adventkalender/media/whitney-borstel.jpg" alt="Een haarborstel als microfoon op een koperen standaard, in het licht van een spotlight" loading="eager"></figure>' +
    '<p class="wh-open">Daar stond ik dan als klein meisje met de borstel als microfoon voor het raam, met de wereld als publiek, mijn liedjes van Whitney te zingen.</p>' +
    '<span class="wh-rule"></span>' +
    '<p>Ik kwam net van de basisschool. In die vakantie gingen mijn ouders uit elkaar en ging ik naar het voortgezet onderwijs. Ik kende daar niemand. Het contact met mijn vader was compleet weg. De ene dag was hij er en de andere niet meer. Nooit meer.</p>' +
    '<p>Er was dus veel aan de hand. Mijn moeder die instortte, mijn vader weg. Ik naar een nieuwe school met mijn bril en beugelbekkie.</p>' +
    '<p>Een paar jaar later, ik was veertien, kwam dit nummer van Whitney.</p>' +
    '<p class="wh-big">Het leerde me dat het de liefde voor jezelf is waar alles om gaat.</p>' +
    '<p>Is die er, dan kun je alles aan, ook als de hele wereld om je heen eng is en instort. Is die er niet, dan kun je alle mooie dingen ook niet ontvangen.</p>' +
    '<p>Whitney is natuurlijk een fantastische zangeres en ik stond daar ook met de droom om haar te zijn. Daar op dat podium. Maar ik hoorde haar liedjes ook echt. En deze was toen zo belangrijk. Ik kan hem nog steeds luidkeels meezingen en krijg er kippenvel van. Als ze eens wist hoe het mij geholpen heeft. <a class="wh-more" href="' + BLOG_URL + '" target="_blank" rel="noopener">meer…</a></p>' +
    '<span class="wh-rule"></span>' +
    (heeftCitaat ? '<blockquote class="wh-quote"><p>' + esc(CITAAT) + '</p><cite>Whitney Houston, Greatest Love of All</cite></blockquote>' : '') +
    '<div class="wh-player"><iframe title="Greatest Love of All, Whitney Houston, op Spotify" src="' + SPOTIFY + '" width="100%" height="152" frameborder="0" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" loading="lazy"></iframe></div>' +
    '<p class="wh-call">Laat Whitney je vandaag herinneren<br>aan de mooiste liefde die er is: die voor jezelf.</p>' +
        '<p class="wh-q2">Ben jij al zover dat je liefde voor jezelf zo groot is dat je hem gewoon luidkeels meezingt?</p>' +
    '<div class="wh-share">' +
    '<p class="wh-sh-t">Heb jij ook zo’n nummer?</p>' +
    '<p>Een nummer dat zoveel impact op je heeft gemaakt? Of gewoon een lekker nummer waar je het goed op doet?</p>' +
    '<p class="wh-gold">De lijst is nu nog klein. Maar elk nummer dat erbij komt, draagt een verhaal.</p>' +
    '<p class="wh-pl"><a href="https://open.spotify.com/playlist/4qVEirEvRrbmYymkDgRsXs" target="_blank" rel="noopener">Luister naar de Timebending® playlist en laat hem groeien <span aria-hidden="true">→</span></a></p>' +
    '<form class="wh-form" novalidate>' +
    '<label class="sr">Nummer en artiest</label><input class="wh-in" name="nummer" maxlength="200" placeholder="Nummer en artiest" value="' + esc(eigen ? eigen.nummer : '') + '">' +
    '<label class="sr">Wat betekent dit nummer voor jou?</label><textarea class="wh-in" name="verhaal" rows="3" maxlength="3000" placeholder="Wat betekent dit nummer voor jou?">' + esc(eigen ? eigen.verhaal : '') + '</textarea>' +
    '<p class="wh-err" role="alert" hidden></p>' +
    '<button class="btn wh-send" type="submit">Stuur mijn nummer naar Kirsten</button>' +
    '</form><p class="wh-ok" aria-live="polite"' + (eigen && eigen.verstuurd ? '' : ' hidden') + '>Dank je wel. Je nummer is onderweg naar Kirsten.</p>' +
    '</div></div>';
  const form = $('.wh-form', root), err = $('.wh-err', root), ok = $('.wh-ok', root), btn = $('.wh-send', root);
  const inN = form.elements.nummer, inV = form.elements.verhaal;
  inN.addEventListener('input', () => { err.hidden = true; });
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const nummer = inN.value.trim(), verhaal = inV.value.trim();
    if (!nummer) { err.textContent = 'Vul eerst je nummer en artiest in.'; err.hidden = false; inN.focus(); return; }
    st.nummer9 = { nummer, verhaal, verstuurd: false }; bewaar();
    btn.disabled = true; btn.textContent = 'Versturen…';
    try {
      const r = await fetch('/api/adventkalender-nummer', { method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'include', body: JSON.stringify({ nummer, verhaal }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || !j.ok) throw new Error(j.error || 'Versturen lukt nu even niet. Probeer het later nog eens.');
      st.nummer9.verstuurd = true; bewaar();
      ok.hidden = false; btn.textContent = 'Verstuurd';
    } catch (x) {
      err.textContent = x.message; err.hidden = false; btn.disabled = false; btn.textContent = 'Stuur mijn nummer naar Kirsten';
    }
  });
  ctx.finish('');
};

ENG.context = (root, ctx) => {
  const BLOG_URL = 'https://www.meavia.nu/context';
  const LINES = ['Je handen om een warme mok.', 'Dezelfde plek, hetzelfde licht.', 'Je hebt nog niets gedaan,', 'en toch ben je er al.'];
  const END = 'Jij kiest het teken, je lijf doet de rest.';
  let alive = true, timers = [], busy = false, finished = false;
  ctx.onClose(() => { alive = false; timers.forEach(clearTimeout); });
  const later = (fn, ms) => { timers.push(setTimeout(() => { if (alive) fn(); }, ms)); };
  root.innerHTML =
    '<button class="cn-card ctx" type="button" aria-label="Een teken is sterker dan motivatie. ' + esc(LINES.join(' ')) + ' ' + esc(END) + '">' +
    '<span class="cn-ph"></span><span class="ctx-dim"></span><span class="ctx-glow"></span><span class="cn-shade"></span>' +
    '<i class="gc a"></i><i class="gc b"></i><i class="gc c"></i><i class="gc d"></i>' +
    '<span class="cn-txt"><span class="cn-line">Een teken is sterker dan motivatie.</span><span class="cn-rule"></span>' +
    '<span class="cn-slot" aria-live="off"></span><span class="cn-end">' + esc(END) + '</span></span></button>';
  const more = document.createElement('div');
  more.className = 'cn-more';
  more.innerHTML = '<p>“Je lijf leert herkennen wat er gevraagd wordt door een vast signaal dat je steeds op dezelfde manier herhaalt. Je lijf schakelt vanzelf.” <a class="cn-more-link" href="' + BLOG_URL + '" target="_blank" rel="noopener">meer…</a></p>';
  root.appendChild(more);
  const card = $('.cn-card', root), slot = $('.cn-slot', root), end = $('.cn-end', root);
  function done() { busy = false; if (!finished) { finished = true; ctx.finish(''); } }
  function run() {
    if (busy) return; busy = true;
    timers.forEach(clearTimeout); timers = []; slot.innerHTML = '';
    if (reduce) { slot.innerHTML = '<span class="cn-all">' + LINES.map(esc).join(' ') + '</span>'; end.classList.add('in'); done(); return; }
    end.classList.remove('in'); card.classList.add('stil');
    const STEP = 3200, T0 = 2300;
    LINES.forEach((l, i) => later(() => {
      slot.innerHTML = '<span class="ov-l">' + esc(l) + '</span>';
      const el = $('.ov-l', slot);
      requestAnimationFrame(() => el.classList.add('in'));
      if (i === LINES.length - 1) { later(() => card.classList.remove('stil'), 500); later(() => end.classList.add('in'), 2400); later(done, 3400); }
      else later(() => el.classList.add('out'), STEP - 700);
    }, T0 + i * STEP));
  }
  card.addEventListener('click', () => { if (finished && !busy) run(); });
  later(run, reduce ? 400 : 3000);
};

ENG.overgave = (root, ctx) => {
  const BLOG_URL = 'https://www.meavia.nu/overgave';
  const LINES = ['Je weet waar je naartoe wilt.', 'Je voelt wat klopt.', 'En je neemt actie.', 'Maar hoe het precies loopt, laat je los.'];
  const END = 'Zonder te duwen of te trekken kan alles ontstaan.';
  let alive = true, timers = [], busy = false, finished = false;
  ctx.onClose(() => { alive = false; timers.forEach(clearTimeout); });
  const later = (fn, ms) => { timers.push(setTimeout(() => { if (alive) fn(); }, ms)); };
  root.innerHTML =
    '<button class="cn-card ovg" type="button" aria-label="Overgave is geen opgeven. ' + esc(LINES.join(' ')) + ' ' + esc(END) + '">' +
    '<span class="cn-ph"></span><span class="cn-shade"></span>' +
    '<i class="gc a"></i><i class="gc b"></i><i class="gc c"></i><i class="gc d"></i>' +
    '<span class="cn-txt">' +
    '<span class="cn-line">Overgave is geen opgeven.</span><span class="cn-rule"></span>' +
    '<span class="cn-slot" aria-live="off"></span><span class="cn-end in">' + esc(END) + '</span></span></button>';
  const more = document.createElement('div');
  more.className = 'cn-more';
  more.innerHTML = '<p>Dat zit zo: overgave is een manier van bewegen waarin je niet alles probeert vast te zetten of te beheersen. Je weet waar je naartoe beweegt. Je voelt wat klopt. En je neemt actie. Maar je laat los hoe het precies loopt. Dat is iets anders dan meteen alles loslaten, stilvallen en lekker achteroverleunen tot er iets gebeurt. Het is stoppen met het willen beheersen van elk detail. <a class="cn-more-link" href="' + BLOG_URL + '" target="_blank" rel="noopener">meer…</a></p>';
  root.appendChild(more);
  const card = $('.cn-card', root), slot = $('.cn-slot', root);
  function done() { slot.innerHTML = ''; busy = false; if (!finished) { finished = true; ctx.finish(''); } }
  function run() {
    if (busy) return; busy = true;
    timers.forEach(clearTimeout); timers = [];
    slot.innerHTML = '';
    if (reduce) { slot.innerHTML = '<span class="cn-all">' + LINES.map(esc).join(' ') + '</span>'; busy = false; if (!finished) { finished = true; ctx.finish(''); } return; }
    const STEP = 3000;
    LINES.forEach((l, i) => later(() => {
      slot.innerHTML = '<span class="ov-l">' + esc(l) + '</span>';
      const el = $('.ov-l', slot);
      requestAnimationFrame(() => el.classList.add('in'));
      later(() => el.classList.add('out'), STEP - 500);
    }, 900 + i * STEP));
    later(done, 900 + LINES.length * STEP);
  }
  /* tikken versnelt niets: pas als de kaart klaar is, speelt hij opnieuw af */
  card.addEventListener('click', () => { if (finished && !busy) run(); });
  later(run, 400);
};

ENG.drempel = (root, ctx) => {
  const SIGNALEN = [
    'Je twijfelt over iets en komt er maar niet uit.',
    'Je voelt dat iets niet meer past, maar je weet nog niet wat dan wel.',
    'Je valt steeds terug in hoe het altijd ging, terwijl je dat eigenlijk niet meer wilt.',
    'Je bent onrustig, zonder dat je precies weet waarom.',
    'Je wilt nu al weten hoe het gaat lopen.',
    'Mensen om je heen zeggen: "Doe nou maar gewoon zoals altijd."',
    'Je hebt iets afgesloten, maar het nieuwe komt nog niet op gang.'
  ];
  const UIT = {
    drempel: ['Je staat op een drempel.', [
      'Je lijf heeft al besloten dat het anders moet, maar weet nog niet hoe. Het oude past niet meer, het nieuwe is er nog niet. Dat heet de liminale fase, van het Latijnse limen: drempel.',
      'Het kan om iets groots gaan: je werk, je relatie, een verhuizing, je kinderen die het huis uitgaan. Of om iets kleiners: een rol die je niet meer wilt, een gewoonte die niet meer werkt, een keuze die je voor je uit blijft schuiven.',
      'Dat onrustige gevoel betekent niet dat er iets mis is. Er is iets in beweging.']],
    stevig: ['Jij staat nu stevig.', [
      'Op dit moment sta je waarschijnlijk niet op zo’n drempel. Maar misschien herken je het van vroeger: die tijd waarin alles op losse schroeven leek te staan. Dat was een drempel.',
      'Wat hieronder staat, is voor de volgende keer. Dan herken je hem eerder, en weet je wat je kunt doen.']]
  };
  const STAPPEN = [
    ['Begin met het eind', [
      'Vaak hangt er nog iets van het oude: een gesprek dat je niet hebt gevoerd, iets wat je nog niet hardop hebt gezegd, een “ja, maar zo deden we het altijd”.',
      'Zolang dat er is, trekt het aan je. Maak het af. Soms is één gesprek, of één keer zeggen “dit was het”, al genoeg.']],
    ['Kijk nieuwsgierig', [
      'Is het oude af, dan komt er ruimte. Wat nog komt, hoeft dan niet meer eng te zijn. Het is gewoon nog opgerold, en je hoeft niet te weten wat erin zit.',
      'Dit is het moment waarop veel mensen terugrennen naar het bekende. Blijf even staan en kijk: wat zou er allemaal in kunnen zitten?']],
    ['Weet waar je heen wilt, niet hoe', [
      'Een route is een plan: vanaf januari elke dinsdag vrij. Een richting is een verlangen: meer rust.',
      'Een route heeft maar één weg. Een richting heeft er duizend.',
      'Een klant van mij liet tijdens een wandeling haar vriendin navigeren. Zelf weet ze altijd de weg, haar vriendin niet. Ze liepen vijf kilometer om. En juist op die omweg zag haar vriendin voor het eerst in haar leven adders, iets wat ze al zo lang wilde zien.',
      'Op de route had ze ze nooit gezien.',
      'Houd je richting. Laat de weg je verrassen.']]
  ];
  const SLOT = 'Bij elke verandering, groot of klein: begin met het eind.';
  let finished = false;
  root.innerHTML =
    '<div class="dr14">' +
    '<img class="dr14-img" src="/adventkalender/media/dag14-kniepertjes.jpg" alt="Platte kniepertjes en nieuwjaarsrolletjes op een ivoren taartplateau met gouden rand, voor een kerstboom met een paarse kerstbal" width="877" height="960">' +
    '<h2 class="dr14-title">Begin met het eind.</h2>' +
    '<p class="dr14-lead">Rond oud en nieuw eten ze in het oosten van het land kniepertjes. Plat voor het jaar dat achter je ligt. Opgerold voor het jaar dat nog komt.</p>' +
    '<p class="dr14-lead">Maar dat moment ertussen ken je niet alleen van oud en nieuw. Het zit in elke verandering. Soms sta je er middenin, zonder dat je het doorhebt.</p>' +
    '<h3 class="dr14-h">Herken je dit?</h3><p class="dr14-sub">Tik aan wat bij je past.</p>' +
    '<div class="dr14-chips">' + SIGNALEN.map((t, i) => '<button class="dr14-chip" type="button" aria-pressed="false" data-i="' + i + '"><i aria-hidden="true"></i><span>' + esc(t) + '</span></button>').join('') + '</div>' +
    '<button class="btn big dr14-go" type="button">Laat zien wat het betekent</button>' +
    '<div class="dr14-uit" aria-live="polite" hidden></div>' +
    '<div class="dr14-stappen" hidden><h3 class="dr14-h">Zo stap je over de drempel</h3>' +
    STAPPEN.map(([t, ps], i) => '<div class="dr14-step"><button type="button" aria-expanded="false"><b>' + (i + 1) + '</b><span>' + esc(t) + '</span><em aria-hidden="true">+</em></button>' +
      '<div class="dr14-body"><div>' + ps.map(p => '<p>' + esc(p) + '</p>').join('') + '</div></div></div>').join('') +
    '<p class="dr14-next">Morgen kies je je richting.</p></div>' +
    '</div>';
  const chips = $('.dr14-chips', root), uit = $('.dr14-uit', root), stap = $('.dr14-stappen', root);
  chips.addEventListener('click', e => {
    const b = e.target.closest('.dr14-chip'); if (!b) return;
    b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed') !== 'true'));
  });
  $('.dr14-go', root).addEventListener('click', () => {
    const n = chips.querySelectorAll('[aria-pressed="true"]').length;
    const [t, ps] = n >= 2 ? UIT.drempel : UIT.stevig;
    uit.innerHTML = '<h3>' + esc(t) + '</h3>' + ps.map(p => '<p>' + esc(p) + '</p>').join('');
    uit.hidden = false; stap.hidden = false;
    uit.classList.remove('in'); void uit.offsetWidth; uit.classList.add('in');
    try { uit.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' }); } catch (e) { }
    if (!finished) { finished = true; ctx.finish(SLOT); }
  });
  stap.addEventListener('click', e => {
    const b = e.target.closest('.dr14-step > button'); if (!b) return;
    const open = b.parentElement.classList.toggle('open');
    b.setAttribute('aria-expanded', String(open));
  });
};

/* ---------- dag 15: je intentie (voornemen of intentie, en een cadeau uit LIV) ---------- */
/* dag 19: de kracht van 2%. Film van haas en schildpad, met de spiraal die elke dag 2% groeit (1,02 tot de macht 365 = 1377 lichtjes) */
ENG.doorwerking = (root, ctx) => {
  let alive = true, raf = 0, finished = false;
  /* de omgedraaide zin van dag 16 komt hier terug: eerst de eigen zin, anders de eerste favoriet */
  const FAV16 = ['Ik laat iedereen even een poepie ruiken.', 'Wie ben ik om het níét te doen?', 'Ik heb wél tijd. Ik deel hem gewoon even anders in.', 'Dan heb ik een goed verhaal voor op verjaardagen.', 'Het is af genoeg. Bijschaven doe ik onderweg.', 'Mooi. Als het niet schuurt, is het niet groot genoeg.'];
  const w16 = state.weerstand && typeof state.weerstand === 'object' ? state.weerstand : {};
  const zin16 = w16.om ? String(w16.om) : (Array.isArray(w16.fav) && FAV16[w16.fav[0]]) || '';
  const stem16 = w16.om && w16.stem ? String(w16.stem).trim() : '';
  const sheet = ctx.sheet, calm = reduce, wait = m => new Promise(r => setTimeout(r, m));
  root.innerHTML =
    '<div class="dw19"><div class="dw19-stage">' +
    '<video src="/adventkalender/media/dag19-film.mp4" poster="/adventkalender/media/dag19-film.jpg" muted playsinline preload="auto" disablepictureinpicture aria-hidden="true" tabindex="-1"></video><canvas aria-hidden="true"></canvas>' +
    '<div class="dw19-top"><h2 class="dw19-gold">Haast je langzaam.</h2><p class="dw19-dt"></p></div>' +
    '<div class="dw19-panel"><p class="dw19-tx" aria-live="polite">Wat als 2% genoeg is om alles in beweging te brengen?</p><button class="btn dw19-go" type="button">Kijk mee</button></div><button class="dw19-meer" type="button" aria-label="Naar de tekst"><svg viewBox="0 0 24 12" aria-hidden="true"><path d="M2 2l10 8 10-8"/></svg></button></div>' +
    '<div class="dw19-na">' +
    '<p class="dw19-lead">Nog voor je een stap zet, heeft iets in jou al besloten hoe het afloopt.</p>' +
    '<p>Eerste kerstdag, twaalf man aan tafel. ‘Ga je dat wel redden?’ appt je zus. Er staat nog geen pan op het vuur, en jij bent al aan het rennen.</p>' +
    '<p>Je geloofssysteem luisterde mee. Dat doet het de hele dag, en het best naar wat jij tegen jezelf fluistert.</p>' +
    '<p class="dw19-lead">Fluister eens iets anders. Het wordt vanzelf gezellig.</p>' +
    '<p>Dezelfde tafel, dezelfde twaalf man. Alleen app jij nu terug: neem jij het toetje mee? Een babystapje. En die avond zit je zelf ook aan tafel.</p>' +
    '<p class="dw19-lead">Dat is 2%. En die werkt door.</p>' +
    '<p>Ook op de dagen dat je denkt dat er niets gebeurt. Tot je je omdraait en ziet wat je hebt gebouwd.</p>' +
    '<section class="dw19-jij"><h3 class="dw19-gold">Wat is jouw eerste 2%?</h3>' +
    (zin16
      ? '<div class="dw19-echo"><p class="dw19-e1">' + (stem16 ? 'Weet je nog, dag 16? Iets in jou fluisterde:' : 'Weet je nog, dag 16? Deze zin koos jij:') + '</p>' +
        (stem16 ? '<p class="dw19-stem">‘' + esc(stem16) + '’</p><p class="dw19-e2">En jij draaide het om.</p>' : '') +
        '<p class="dw19-om">' + esc(zin16) + '</p></div>' +
        '<label for="dw19-a">Stel dat dit al waar is. Wat verschuift er dan in jou?</label>'
      : '<label for="dw19-a">Welke zin zou jij jezelf het liefst horen fluisteren?</label>') +
    '<textarea id="dw19-a" maxlength="300" rows="2"></textarea>' +
    '<label for="dw19-b">' + (zin16 ? 'En welk babystapje dient zich dan vanzelf aan?' : 'Stel dat die al waar is. Welk babystapje dient zich dan vanzelf aan?') + '</label><textarea id="dw19-b" maxlength="300" rows="2"></textarea>' +
    '<button class="btn dw19-zet" type="button" disabled>Laat het doorwerken</button>' +
    '<div class="dw19-licht" hidden><canvas aria-hidden="true"></canvas><p class="dw19-z1" aria-live="polite"></p><p class="dw19-z3"></p><p class="dw19-z2"></p></div></section>' +
    '<p class="dw19-gold dw19-slot">Het begint met die eerste 2%.</p>' +
    '<details class="s18-why dw19-why"><summary>Weetje…</summary><div><p>Stel dat je een vel papier 42 keer dubbel kon vouwen. Hoe dik wordt het dan? Een stapel boeken, zou je zeggen. Het reikt voorbij de maan.</p><p>Ons hoofd trekt groei door als een rechte lijn. Daarom voelt een klein begin zo vaak als te weinig, terwijl het al aan het doorwerken is.</p></div></details>' +
    '<button class="linklike dw19-weer" type="button">Bekijk het nog een keer</button></div></div>';
  const st = $('.dw19-stage', root), vd = $('video', root), cv = $('canvas', root), g = cv.getContext('2d'), tx = $('.dw19-tx', root), go = $('.dw19-go', root), dt = $('.dw19-dt', root), na = $('.dw19-na', root), weer = $('.dw19-weer', root), INTRO = tx.textContent;
  vd.muted = true;
let W,H,Y0,VH,day=0,T=0,kant=-1,loopt=false,klaar=false,eind=0,zin=-1;
let sd=7;const rnd=()=>(sd=(sd*16807)%2147483647)/2147483647;
// 1377 lichtjes, verspreid over de armen van de spiraal, in willekeurige volgorde
const L=[...Array(1377)].map((_,i)=>{const r=i?Math.pow(rnd(),.62):0,sp=(rnd()+rnd()+rnd()-1.5)*(.72-.3*r);return{r,a:i%2*Math.PI+r*6.6+sp,s:i?.45+rnd()*rnd()*1.6:1.7,p:rnd()*6.3,c:rnd()<.2?1:0,b:0}});
const SP=[['255,232,178','244,176,86'],['255,246,255','206,160,240']].map(([a,b])=>{const c=document.createElement('canvas');c.width=c.height=64;const q=c.getContext('2d'),r=q.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'rgba('+a+',1)');r.addColorStop(.12,'rgba('+a+',.95)');r.addColorStop(.3,'rgba('+b+',.34)');r.addColorStop(1,'rgba('+b+',0)');q.fillStyle=r;q.fillRect(0,0,64,64);return c});
const FL=document.createElement('canvas');FL.width=FL.height=128;{const q=FL.getContext('2d');q.globalCompositeOperation='lighter';for(const[w,h]of[[62,1.5],[1.5,62]]){q.save();q.translate(64,64);q.scale(w,h);const r=q.createRadialGradient(0,0,0,0,0,1);r.addColorStop(0,'rgba(255,252,240,1)');r.addColorStop(.3,'rgba(255,236,190,.5)');r.addColorStop(1,'rgba(255,220,150,0)');q.fillStyle=r;q.fillRect(-1,-1,2,2);q.restore()}}

// verloop: [seconde in de film, dag van het jaar]
const DAG=[[0,1],[5.1,35],[9.2,185],[16.36,365]],ZIN=[[0,'Wie vandaag alles geeft,'],[5.1,'heeft morgen niets meer over.'],[7.5,'2% lijkt niets.'],[9.6,'Tot het begint door te werken.'],[12.1,'Het ene tilt het andere op.'],[14.5,'En alles spiraalt omhoog.']];
const tussen=(t,a,b)=>Math.max(0,Math.min(1,(t-a)/(b-a)));
function size(){const D=Math.min(devicePixelRatio||1,2);W=st.clientWidth;H=st.clientHeight;cv.width=W*D;cv.height=H*D;g.setTransform(D,0,0,D,0,0);Y0=H*.05;VH=Math.max(W*976/720,H*.74);vd.style.top=Y0+'px';vd.style.height=VH+'px';vd.style.width=Math.max(W,VH*720/976)+'px'}
function shade(y0,y1,a,b){const f=g.createLinearGradient(0,y0,0,y1);f.addColorStop(0,a);f.addColorStop(1,b);g.fillStyle=f;g.fillRect(0,y0,W,y1-y0)}
function frame(t){
 if(loopt){T=vd.currentTime;let i=0;while(i<DAG.length-2&&T>DAG[i+1][0])i++;day=DAG[i][1]+(DAG[i+1][1]-DAG[i][1])*tussen(T,DAG[i][0],DAG[i+1][0]);if(klaar)day=365;label();
  let z=0;while(z<ZIN.length-1&&T>=ZIN[z+1][0])z++;if(z!==zin){zin=z;say(ZIN[z][1])}}
 g.clearRect(0,0,W,H);g.globalAlpha=1;g.globalCompositeOperation='source-over';
 g.fillStyle='#1b0a2a';g.fillRect(0,0,W,Y0+1);shade(Y0,Y0+H*.15,'#1b0a2a','rgba(27,10,42,0)');
 const b=Math.min(Y0+VH,H*.8);shade(H*.67,b,'rgba(18,5,21,0)','#120515');g.fillStyle='#120515';g.fillRect(0,b-1,W,H);
 // eerste lichtje na de sprong, even weg als de schildpad het beeld vult, en terug als ze omhoogkijkt
 const zicht=loopt?Math.max(tussen(T,3.3,4.2)*(1-tussen(T,4.9,5.5)),tussen(T,9,9.9)):0;
 if(zicht>0){g.globalCompositeOperation='lighter';const n=Math.pow(1.02,day),full=n/1377,R=Math.min(W*.3,H*.165),sx=W*.675,sy=H*.268,u=R/125,rot=calm?0:t/26000;
  if(full>.01){g.globalAlpha=zicht;const f=g.createRadialGradient(sx,sy,0,sx,sy,R*1.35);f.addColorStop(0,'rgba(255,196,120,'+.3*full+')');f.addColorStop(1,'rgba(150,70,170,0)');g.fillStyle=f;g.fillRect(0,0,W,H*.6)}
  const fl=[];for(let i=0;i<1377&&i<n;i++){const l=L[i];if(!l.b)l.b=t;const born=i&&!calm?Math.exp(-(t-l.b)/330):0,a=kant*(l.a-rot),tw=calm?.7:Math.pow(.5+.5*Math.sin(t/620*(.5+l.p/7)+l.p*3),2),s=(i?9.5-3.2*Math.sqrt(full):15)*l.s*u*(1+born),x=sx+Math.cos(a)*l.r*R,y=sy+Math.sin(a)*l.r*R,al=Math.min(1,n-i)*zicht;
   g.globalAlpha=al*Math.min(1,.4+.6*tw+born);g.drawImage(SP[l.c],x-s/2,y-s/2,s,s);
   if(!i||i%5===0||born>.4){const z=i?Math.max(Math.pow(tw,4),born*.7*(1-full)):.6+.35*tw;if(z>.05)fl.push(x,y,(i?15+l.s*14:60)*u*(.5+.5*z),z*al)}}
  for(let j=0;j<fl.length;j+=4){g.globalAlpha=fl[j+3];const s=fl[j+2];g.drawImage(FL,fl[j]-s/2,fl[j+1]-s/2,s,s)}}
 if (alive) raf = requestAnimationFrame(frame)}
const MON='januari februari maart april mei juni juli augustus september oktober november december'.split(' ');
function label(){const d=new Date(2026,11,31+Math.max(1,Math.floor(day+1e-6)));dt.textContent=d.getDate()+' '+MON[d.getMonth()]+' 2027'}
async function say(s){tx.classList.add('out');await wait(280);tx.textContent=s;tx.className='dw19-tx big out';void tx.offsetWidth;tx.classList.remove('out')}
async function play(){if(loopt)return;go.hidden=true;klaar=false;zin=-1;L.forEach(l=>l.b=0);vd.currentTime=0;try{await vd.play()}catch(e){go.hidden=false;return}loopt=true;st.classList.add('run')}
go.onclick=play;
vd.onended=async()=>{klaar=true;await wait(3000);if(!loopt||!alive)return;klaarmee();if(sheet.scrollTop<60)sheet.scrollTo({top:st.offsetTop+st.offsetHeight*.62,behavior:calm?'auto':'smooth'})};
weer.onclick=()=>{sheet.scrollTo({top:0});loopt=klaar=false;day=0;vd.pause();vd.currentTime=0;st.classList.remove('run');tx.className='dw19-tx';tx.textContent=INTRO;go.hidden=false};
size();addEventListener('resize',size);raf=requestAnimationFrame(frame);

  /* jouw eerste 2%: één lichtje wordt de spiraal */
  const ta = $('#dw19-a', root), tb = $('#dw19-b', root), zet = $('.dw19-zet', root), li = $('.dw19-licht', root), lc = $('canvas', li);
  let raf2 = 0;
  function klaarmee() { if (!finished) { finished = true; ctx.finish(''); } }
  const vol = () => { zet.disabled = !(ta.value.trim() && tb.value.trim()); [ta, tb].forEach(e => { e.style.height = 'auto'; e.style.height = e.scrollHeight + 2 + 'px'; }); };
  function spiraal(direct) {
    cancelAnimationFrame(raf2); li.hidden = false;
    $('.dw19-z1', li).textContent = zin16 || ta.value.trim(); $('.dw19-z3', li).textContent = zin16 ? ta.value.trim() : ''; $('.dw19-z2', li).textContent = tb.value.trim();
    const D = Math.min(devicePixelRatio || 1, 2), w = li.clientWidth, hh = 250, q = lc.getContext('2d'), R = 105, t0 = performance.now();
    lc.width = w * D; lc.height = hh * D; q.setTransform(D, 0, 0, D, 0, 0);
    li.classList.remove('aan'); void li.offsetWidth; li.classList.add('aan');
    (function teken(t) {
      const vak = lc.getBoundingClientRect();
      if (!calm && (vak.bottom < 0 || vak.top > innerHeight)) { if (alive) raf2 = requestAnimationFrame(teken); return; }
      const p = direct || calm ? 1 : tussen(t - t0, 900, 6500), n = Math.pow(1377, p), rot = calm ? 0 : t / 26000;
      q.globalCompositeOperation = 'source-over'; q.globalAlpha = 1; q.clearRect(0, 0, w, hh); q.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 1377 && i < n; i++) {
        const l = L[i], hoek = kant * (l.a - rot), tw = calm ? .7 : Math.pow(.5 + .5 * Math.sin(t / 620 * (.5 + l.p / 7) + l.p * 3), 2), s = (i ? 6.6 : 22) * l.s;
        const x = w / 2 + Math.cos(hoek) * l.r * R, y = hh / 2 + Math.sin(hoek) * l.r * R, al = Math.min(1, n - i);
        q.globalAlpha = al * (.4 + .6 * tw); q.drawImage(SP[l.c], x - s / 2, y - s / 2, s, s);
        if (!i || i % 6 === 0) { const z = i ? 14 + l.s * 13 : 70; q.globalAlpha = al * (i ? Math.pow(tw, 4) : .7 + .3 * tw); q.drawImage(FL, x - z / 2, y - z / 2, z, z); }
      }
      if (alive && !calm) raf2 = requestAnimationFrame(teken);
    })(t0);
  }
  const oud = state.twee && typeof state.twee === 'object' ? state.twee : null;
  if (oud) { ta.value = (zin16 ? oud.verschuift : oud.zin) || ''; tb.value = oud.stap || ''; vol(); if (ta.value && tb.value) spiraal(true); }
  /* de tekst staat er meteen; klaar is wie de film of de tekst heeft uitgekeken */
  $('.dw19-meer', root).addEventListener('click', () => sheet.scrollTo({ top: st.offsetTop + st.offsetHeight - 40, behavior: calm ? 'auto' : 'smooth' }));
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { io.disconnect(); klaarmee(); } });
    const echo = $('.dw19-echo', root);
    if (echo && !calm) {
      echo.classList.add('wacht');
      const eo = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { eo.disconnect(); echo.classList.add('aan'); } }, { threshold: .45 });
      eo.observe(echo); ctx.onClose(() => eo.disconnect());
    }
    io.observe($('.dw19-slot', root)); ctx.onClose(() => io.disconnect());
  } else klaarmee();
  ta.addEventListener('input', vol); tb.addEventListener('input', vol);
  const nu19 = () => ({ zin: zin16 || ta.value.trim(), verschuift: zin16 ? ta.value.trim() : '', stap: tb.value.trim() });
  [ta, tb].forEach(x => vangOp(ctx, x, () => { const n = nu19(); if (state.twee && state.twee.stap === n.stap && state.twee.zin === n.zin && state.twee.verschuift === n.verschuift) return false; state.twee = n; }));
  zet.addEventListener('click', () => {
    state.twee = nu19(); bewaar();
    ta.blur(); tb.blur(); spiraal(false);
    li.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'center' });
  });
  ctx.onClose(()=>{alive=false;cancelAnimationFrame(raf2);loopt=false;cancelAnimationFrame(raf);removeEventListener('resize',size);vd.pause();vd.removeAttribute('src');try{vd.load()}catch(e){}});
};

/* ---------- dag 21: winterzonnewende. Langzaam roeren in de chocomelk bij het haardvuur ---------- */
const ZW21_FS=`precision highp float;uniform sampler2D f;uniform float t,sp,wa,ro,wo;uniform vec2 sc,of;varying vec2 p;
float pm(float x){return mod((x*34.+1.)*x,289.);}float h(vec2 v){v=mod(floor(v+.5),289.);return fract(pm(pm(v.x)+v.y)/41.);}
float n(vec2 v){vec2 i=floor(v),u=fract(v);u=u*u*(3.-2.*u);return mix(mix(h(i),h(i+vec2(1,0)),u.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),u.x),u.y);}
float fb(vec2 v){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*n(v);v=v*2.03+7.1;a*=.5;}return s;}
vec3 vlam(vec2 u,float k,float m){ // beeld schuift omhoog en krult
 float hoog=clamp((.515-u.y)/.16,0.,1.);
 vec2 w=vec2(n(vec2(u.x*26.,u.y*20.+t*2.6))-.5+.5*(n(vec2(u.x*60.,u.y*44.+t*4.6))-.5),n(vec2(u.x*22.+9.,u.y*18.+t*2.2))-.5);
 vec2 d=vec2(w.x*.034,w.y*.022+(k-.5)*.034)*(.12+.88*hoog)*m;
 return texture2D(f,u+d).rgb;}
void main(){vec2 u=p*sc+of;vec3 c=texture2D(f,u).rgb;
 float m=smoothstep(.27,.34,u.x)*(1.-smoothstep(.72,.79,u.x))*smoothstep(.27,.33,u.y)*(1.-smoothstep(.495,.53,u.y));
 float fl=.5*n(vec2(t*2.1,3.))+.3*n(vec2(t*5.3,8.))+.2*n(vec2(t*9.,1.));
 if(m>0.){float a=fract(t*.85),b=fract(t*.85+.5),g=abs(a*2.-1.);
  vec3 v=mix(vlam(u,a,m),vlam(u,b,m),g);c=mix(c,v*(.9+.32*fl),m);}
 float gl=smoothstep(.2,.31,u.y)*(1.-m);
 c*=1.+gl*(fl-.5)*.3*vec3(1.15,.95,.75);
 float af=length((u-vec2(.52,.46))*vec2(1.,1.5));
 c+=vec3(.16,.062,.014)*fl*exp(-af*af*14.)*.6;
 for(int i=0;i<9;i++){float j=float(i),q=fract(t*(.1+.05*h(vec2(j,2.)))+h(vec2(j,5.)));
  vec2 e=vec2(.42+.22*h(vec2(j,floor(t*(.1+.05*h(vec2(j,2.)))+h(vec2(j,5.)))))+.02*sin(q*9.+j),.47-q*.17);
  float r=length((u-e)*vec2(.563,1.));c+=vec3(1.,.5,.14)*smoothstep(.0022,.0004,r)*(1.-q)*smoothstep(0.,.1,q);}
 float y=(.645-u.y)/.23; // damp
 if(y>0.&&y<1.){float zw=(fb(vec2(u.y*7.+t*.32,t*.1))-.47)*.3*y;
  float x=(u.x-.505-zw)/(.15+.04*y);
  float d=fb(vec2(x*2.4+fb(vec2(x*2.,u.y*8.+t*.3))*1.7,u.y*9.+t*.42));
  float s=smoothstep(.42,.78,d)*exp(-x*x*2.2)*smoothstep(0.,.16,y)*pow(1.-y,.95);
  c+=vec3(1.,.84,.72)*s*wa;}
 vec2 k=(u-vec2(.507,.648))/vec2(.213,.0385); // lichtspiraal in de chocomelk
 k+=wo*.55*vec2(fb(k*3.+t*1.3)-.5,fb(k*3.+9.-t*1.1)-.5)*smoothstep(1.,.5,length(k));
 float rr=length(k);
 if(sp>0.&&rr<1.){float an=atan(k.y,k.x)+6.6*rr-ro+.25*(fb(k*2.6+t*.05)-.5);
  float arm=pow(.5+.5*cos(2.*an),3.2-1.4*rr)*(1.-smoothstep(sp*1.05-.28,sp*1.05,rr))*(1.-smoothstep(.78,.98,rr));
  float korr=n(k*vec2(34.,22.)+vec2(t*.2,-t*.14)),gl2=pow(n(k*vec2(58.,36.)-t*.22),6.)*(.5+.5*sin(t*2.3+korr*40.));
  float kern=exp(-rr*rr*26.)*smoothstep(0.,.25,sp);
  c+=(vec3(1.,.68,.3)*arm*(.2+.42*korr)+vec3(1.,.9,.66)*arm*gl2*3.4+vec3(1.,.82,.5)*kern*.8)*smoothstep(0.,.12,sp);}
 c+=vec3(.2,.1,.03)*sp*exp(-dot((u-vec2(.507,.6))*vec2(2.6,5.),(u-vec2(.507,.6))*vec2(2.6,5.))*2.);
 gl_FragColor=vec4(c,1.);}`;
ENG.zonnewende = (root, ctx) => {
  let alive = true, raf = 0, finished = false;
  const stop = [], rust = reduce;
  const tijden = new Set(), later = (fn, ms) => { const k = window.setTimeout(() => { tijden.delete(k); if (alive) fn(); }, ms); tijden.add(k); return k; };
  function klaarmee() { if (!finished) { finished = true; ctx.finish(''); } }
  root.classList.add('zw21');
  root.innerHTML =
    '<div class="zw21-kaart"><img data-i="foto" alt="Een paarse beker warme chocomel bij een brandende open haard" src="/adventkalender/media/dag21-chocomelk.jpg"><canvas data-i="vuur" aria-hidden="true"></canvas>' +
    '<div class="sch"></div><div class="lijst"><i style="left:7px;top:7px"></i><i style="right:7px;top:7px"></i><i style="left:7px;bottom:7px"></i><i style="right:7px;bottom:7px"></i></div>' +
    '<h2 data-i="titel">Winterzonnewende</h2>' +
    '<p data-i="regel" aria-live="polite"></p>' +
    '<p data-i="mijn"></p>' +
    '<i data-i="vinger" hidden></i>' +
    '<div data-i="start"><p class="groot">De langste nacht van het jaar.</p><p>Deze plek bij het vuur is van jou.</p><button class="btn" data-i="zit" type="button">Ik zit er klaar voor</button></div>' +
    '<form data-i="f" hidden><label for="zw21-kwam">Wat komt er boven?</label><div class="rij"><input id="zw21-kwam" data-i="kwam" maxlength="70" autocomplete="off" enterkeyhint="done"><button class="btn" data-i="zet" disabled>Ja, dit</button></div></form>' +
    '</div>' +
    '<button data-i="geluid" type="button" hidden>Geluid uit</button>' +
    '<button data-i="pijl" type="button" aria-label="Lees verder"><svg viewBox="0 0 24 12" aria-hidden="true"><path d="M2 2l10 8 10-8"/></svg></button>' +
    '<section data-i="na">' +
    '<h3>Weet je wat hier gebeurt?</h3>' +
    '<p>Terwijl je roert, heeft je hand iets kleins te doen. Een rondje, en nog een. Precies genoeg om je hoofd even met rust te laten.</p>' +
    '<p>En dan begint er iets bijzonders. Er komt iets boven wat je niet hebt bedacht. Een flard van vroeger. Een glimp van straks. Losse dingen, die elkaar hier ineens vinden.</p>' +
    '<p class="goud">In de stilte begint alles wat jij straks gaat leven.</p>' +
    '<p>Bij mij gebeurt het in mijn sluimertijd, ’s ochtends, als ik al wakker ben en nog even blijf liggen. Ik vond dat vroeger maar lummelen. Nu is het de waardevolste tijd van mijn dag, want daar ontstaat bij mij alles.</p>' +
    '<p>De zon staat twee keer per jaar stil, midden in de zomer en midden in de winter. Jij kunt het elke dag. Dat is Timebending®.</p>' +
    '<div data-i="nog"><p>Nog niet geroerd? Je chocomelk is nog warm.</p><button class="btn" data-i="alsnog" type="button">Ga zitten</button></div>' +
    '<p class="goud slot">Vanaf vannacht wordt het lichter.</p>' +
    '<details class="s18-why zw21-why"><summary>Weetje…</summary><div><p>Je kent het vast: je zoekt je suf naar een antwoord, en onder de douche is het er ineens. Onderzoekers Ut Na Sio en Thomas Ormerod legden 117 onderzoeken naast elkaar en zagen het vaak terug. Leg iets even weg, geef je handen iets kleins te doen, en je brein werkt rustig voor je door. Vaak kom je er dan verder mee dan wanneer je blijft zoeken.</p></div></details>' +
    '</section>';
  const el = i => $('[data-i="' + i + '"]', root), kaart = $('.zw21-kaart', root), foto = el('foto'), cv = el('vuur');
  if (state.zon && state.zon.tekst) el('nog').hidden = true;
  function start(){
   const g=cv.getContext('webgl',{alpha:false,antialias:false});if(!g)return;
   const mk=(k,s)=>{const o=g.createShader(k);g.shaderSource(o,s);g.compileShader(o);if(!g.getShaderParameter(o,g.COMPILE_STATUS))throw g.getShaderInfoLog(o);return o};
   const pr=g.createProgram();g.attachShader(pr,mk(g.VERTEX_SHADER,'attribute vec2 a;varying vec2 p;void main(){p=vec2(a.x*.5+.5,.5-a.y*.5);gl_Position=vec4(a,0,1);}'));g.attachShader(pr,mk(g.FRAGMENT_SHADER,ZW21_FS));g.linkProgram(pr);g.useProgram(pr);
   g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer());g.bufferData(g.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),g.STATIC_DRAW);g.enableVertexAttribArray(0);g.bindAttribLocation(pr,0,'a');const la=g.getAttribLocation(pr,'a');g.enableVertexAttribArray(la);g.vertexAttribPointer(la,2,g.FLOAT,false,0,0);
   g.bindTexture(g.TEXTURE_2D,g.createTexture());g.texImage2D(g.TEXTURE_2D,0,g.RGB,g.RGB,g.UNSIGNED_BYTE,foto);
   for(const[k,v]of[[g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE],[g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE],[g.TEXTURE_MIN_FILTER,g.LINEAR],[g.TEXTURE_MAG_FILTER,g.LINEAR]])g.texParameteri(g.TEXTURE_2D,k,v);
   const U=k=>g.getUniformLocation(pr,k),ut=U('t'),us=U('sc'),uo=U('of'),usp=U('sp'),uwa=U('wa'),uro=U('ro'),uwo=U('wo');
   const maat=()=>{const D=Math.min(devicePixelRatio||1,2);cv.width=cv.clientWidth*D;cv.height=cv.clientHeight*D;g.viewport(0,0,cv.width,cv.height);const r=(cv.width/cv.height)/(foto.naturalWidth/foto.naturalHeight),x=Math.min(1,r),y=Math.min(1,1/r);g.uniform2f(us,x,y);g.uniform2f(uo,(1-x)/2,(1-y)/2);Object.assign(maten,{x,y})};
   maat();const mo=new ResizeObserver(maat);mo.observe(cv);stop.push(()=>{mo.disconnect();const x=g.getExtension('WEBGL_lose_context');x&&x.loseContext()});
   const teken=s=>{g.uniform1f(ut,s);g.uniform1f(usp,beeld.sp);g.uniform1f(uwa,beeld.wa);g.uniform1f(uro,beeld.ro);g.uniform1f(uwo,beeld.wo);g.drawArrays(g.TRIANGLES,0,3)};
   const lus=ms=>{if(!alive)return;raf=requestAnimationFrame(lus);const q=cv.getBoundingClientRect();if(q.bottom<0||q.top>innerHeight){vorig=ms;return}stap(ms);teken(ms/1000%600+3)};
   cv.classList.add('aan');if(rust){const z=()=>{stap(performance.now());teken(4)};z();const iv=setInterval(z,1000);stop.push(()=>clearInterval(iv))}else raf=requestAnimationFrame(lus);
  }
  // roeren: alleen langzaam roeren laat het licht komen
  const beeld={sp:0,wa:.85,ro:0,wo:0},maten={x:1,y:1};
  const RONDES=7,REGELS=[[.1,'Precies zo.'],[.3,'Alles waar je van droomt, zit hierin.'],[.66,'Voel je dat het begint te stromen?']];
  let fase='dicht',vorig=0,snel=0,draai=0,hoek=null,geroerd=false,p=0,ri=0,na=0,licht=null,tz=0;
  const zeg=(x,duur=6500)=>{const e=el('regel');clearTimeout(tz);const toon=()=>{e.textContent=x;e.classList.add('aan');if(duur)tz=later(()=>e.classList.remove('aan'),duur)};if(e.classList.contains('aan')){e.classList.remove('aan');tz=later(toon,1600)}else toon()};
  // midden van de beker op het scherm
  const midden=()=>{const q=kaart.getBoundingClientRect();return{x:((.507-(1-maten.x)/2)/maten.x)*q.width,y:((.648-(1-maten.y)/2)/maten.y)*q.height,rx:.213/maten.x*q.width,ry:.0385/maten.y*q.height,q}};
  const hoekVan=e=>{const m=midden(),x=e.clientX-m.q.left-m.x,y=e.clientY-m.q.top-m.y;return Math.hypot(x,y)<7?null:Math.atan2(y/m.ry*m.rx*.62,x)};
  function beweeg(d){if(fase!=='roeren'&&fase!=='vanzelf')return;geroerd=true;draai+=d}
  kaart.addEventListener('pointerdown',e=>{if(fase!=='roeren'&&fase!=='vanzelf'||e.target.closest('button'))return;try{kaart.setPointerCapture(e.pointerId)}catch(_){}hoek=hoekVan(e);el('vinger').classList.add('weg')});
  kaart.addEventListener('pointermove',e=>{if(hoek===null)return;const h=hoekVan(e);if(h===null)return;let d=h-hoek;d=Math.atan2(Math.sin(d),Math.cos(d));hoek=h;beweeg(d)});
  for(const n of['pointerup','pointercancel'])kaart.addEventListener(n,()=>{hoek=null});
  const toets=e=>{if(e.target.closest('input'))return;if(fase==='roeren'&&(e.key==='ArrowRight'||e.key==='ArrowLeft')){e.preventDefault();el('vinger').classList.add('weg');beweeg(e.key==='ArrowRight'?.12:-.12)}};addEventListener('keydown',toets);stop.push(()=>removeEventListener('keydown',toets));
  el('pijl').onclick=()=>el('na').scrollIntoView({behavior:rust?'auto':'smooth'});
  el('alsnog').onclick=()=>{if(fase==='dicht')el('zit').click();else kaart.scrollIntoView({behavior:rust?'auto':'smooth',block:'center'})};
  const passend=()=>{const q=document.createElement('div');q.style.cssText='position:absolute;visibility:hidden;font-size:100px;line-height:1;white-space:nowrap';q.textContent='X';document.body.appendChild(q);const z=q.offsetHeight/100;q.remove();root.style.setProperty('--z',Math.max(1,z));
   const t=el('titel');t.style.fontSize='';const g=document.createRange();g.selectNodeContents(t);const b=g.getBoundingClientRect().width,m=kaart.clientWidth*.8;if(b>m)t.style.fontSize=parseFloat(getComputedStyle(t).fontSize)/Math.max(1,z)*m/b+'px'};
  passend();document.fonts&&document.fonts.ready.then(()=>alive&&passend());addEventListener('resize',passend);stop.push(()=>removeEventListener('resize',passend));
  function stap(ms){const dt=Math.min(.1,Math.max(.001,(ms-vorig)/1000));vorig=ms;if(fase==='dicht')return;
   const v=draai/dt;draai=0;snel+=(v-snel)*Math.min(1,dt*(hoek===null?.9:7));const a=Math.abs(snel);
   const wild=Math.max(0,Math.min(1,(a-4.6)/4));beeld.wo+=(wild-beeld.wo)*Math.min(1,dt*(wild>beeld.wo?5:.8));
   if(fase==='roeren'){
    beeld.ro+=snel*dt*.55;
    if(wild>.25){p=Math.max(0,p-dt*.05);if(!stap.z||ms-stap.z>7000){stap.z=ms;zeg('Zachter.',2600)}}
    else if(a>.25)p=Math.min(1,p+Math.min(a,2.6)*dt/(Math.PI*2*RONDES));
    if(ri<REGELS.length&&p>=REGELS[ri][0])zeg(REGELS[ri++][1]);
    if(p>=1){fase='vanzelf';el('nog').hidden=true;na=0;zeg('Nu gaat het vanzelf.',7000)}
   }else{const r=snel<0?-.5:.5;beeld.ro+=(Math.abs(snel)>.5?snel*.55:r)*dt;na+=dt;
    if(na>12&&fase==='vanzelf'){fase='vraag';kaart.classList.remove('roer');const f=el('f');f.hidden=false;f.classList.add('weg');f.offsetWidth;f.classList.remove('weg')}}
   beeld.sp+=(Math.pow(p,.75)-beeld.sp)*Math.min(1,dt*1.6);beeld.wa=.85-.35*p;
   if(!geroerd&&fase==='roeren'){const m=midden(),h=ms/1000*1.25,w=el('vinger');w.style.left=m.x+Math.cos(h)*m.rx*.62+'px';w.style.top=m.y+Math.sin(h)*m.ry*.62+'px'}}
  // opname van een klein knisperend vuur (campfire uit Moodist, vrij te gebruiken: CC0 of Pixabay-licentie)
  let au=null;
  function vuur(){try{const A=window.AudioContext||window.webkitAudioContext;au=new A();const v=au.createGain();v.gain.value=0;v.connect(au.destination);
   fetch('/adventkalender/media/dag21-haardvuur.mp3').then(x=>x.arrayBuffer()).then(by=>alive&&au.decodeAudioData(by,bf=>{if(!alive)return;const sr=bf.sampleRate,x=Math.floor(sr*1.5),st=Math.floor(sr*.1),n=bf.length-st*2-x,o=au.createBuffer(bf.numberOfChannels,n,sr);
    for(let c=0;c<bf.numberOfChannels;c++){const d=bf.getChannelData(c),e=o.getChannelData(c);for(let i=0;i<n;i++){const k=i<x?i/x:1;e[i]=d[st+i]*Math.sqrt(k)+(i<x?d[st+n+i]*Math.sqrt(1-k):0)}}
    const q=au.createBufferSource();q.buffer=o;q.loop=true;q.connect(v);q.start();v.gain.linearRampToValueAtTime(.9,au.currentTime+4);el('geluid').hidden=false},()=>{})).catch(()=>{})}catch(e){au=null}}
  let stilte=false;
  el('geluid').onclick=()=>{const aan=!stilte;stilte=aan;aan?au.suspend():au.resume();el('geluid').textContent=aan?'Geluid aan':'Geluid uit'};
  const wakker=()=>{try{navigator.wakeLock&&navigator.wakeLock.request('screen').then(x=>{if(alive)licht=x;else x.release()}).catch(()=>{})}catch(e){}};
  const zicht=()=>{if(fase==='dicht')return;if(document.hidden){au&&au.suspend()}else{wakker();au&&!stilte&&au.resume()}};document.addEventListener('visibilitychange',zicht);stop.push(()=>document.removeEventListener('visibilitychange',zicht));
  el('zit').onclick=()=>{el('start').classList.add('weg');el('titel').classList.add('weg');kaart.classList.add('stil');later(()=>{el('start').hidden=true},1700);fase='roeren';kaart.classList.add('roer');later(()=>{if(!geroerd)el('vinger').hidden=false;zeg('Roer eens. Heel langzaam.',9000)},1900);vuur();wakker();kaart.scrollIntoView({behavior:rust?'auto':'smooth',block:'center'})};
  el('kwam').oninput=()=>{el('zet').disabled=!el('kwam').value.trim()};
  if(state.zon&&state.zon.tekst){el('kwam').value=state.zon.tekst;el('zet').disabled=false}
  vangOp(ctx,el('kwam'),v=>{if(state.zon&&state.zon.tekst===v)return false;state.zon={tekst:v}});
  el('f').addEventListener('submit',e=>{e.preventDefault();const v=el('kwam').value.trim();if(!v)return;el('kwam').blur();el('f').classList.add('weg');kaart.classList.add('stil');el('mijn').textContent=v;state.zon={tekst:v};bewaar();klaarmee();
   later(()=>{el('f').hidden=true;el('mijn').classList.add('op')},1200);
   const slot=(x,ms)=>later(()=>{const s=el('start');s.classList.add('weg');later(()=>{s.innerHTML='<p class="groot" style="animation:none"></p>';s.firstChild.textContent=x;s.hidden=false;s.offsetWidth;s.classList.remove('weg')},1700)},ms);
   slot('Hoe langzamer jij gaat, hoe meer er ontstaat.',6500);});
  const go=()=>{if(!alive)return;try{start()}catch(e){cv.remove();console.error(e)}};
  foto.complete&&foto.naturalWidth?go():foto.onload=go;
  /* klaar is wie de tekst heeft uitgelezen of heeft opgeschreven wat er bovenkwam */
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { io.disconnect(); klaarmee(); } });
    io.observe($('.slot', root)); stop.push(() => io.disconnect());
  } else klaarmee();
  ctx.onClose(() => {
    alive = false; cancelAnimationFrame(raf); tijden.forEach(clearTimeout);
    stop.forEach(f => { try { f(); } catch (e) { } });
    if (licht) licht.release().catch(() => { });
    if (au) au.close().catch(() => { });
  });
};

/* ---------- dag 22: brief op je verjaardag. Kaarsje aan, brief schrijven, wens doen en blazen ----------
   De brief gaat een keer naar api/adventkalender-brief om verzegeld te worden. Daarna staat op dit apparaat
   alleen nog de verzegelde code, die pas op haar verjaardag opengaat (brief.html). */
const VJ_MND = ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december'];
ENG.verjaardag = (root, ctx) => {
  let alive = true, nu = '', veeg = 0, px = null, mic = null, au = null, bezig = false;
  const tijden = [], later = (f, ms) => tijden.push(setTimeout(() => { if (alive) f(); }, ms));
  const V = state.verjaardag = state.verjaardag || { klad: '' };
  /* op Android blijft een agendabestand steken als download, daarom opent de knop daar meteen Google Agenda */
  const android = /Android/i.test(navigator.userAgent);
  /* Apple toont de link al in een eigen veld, dan hoeft hij niet ook nog in de omschrijving */
  const apple = /iPhone|iPad|Macintosh/i.test(navigator.userAgent);
  root.classList.add('vj22');
  root.innerHTML =
    '<div class="kaart"><canvas aria-hidden="true"></canvas><div class="lijst"></div>' +
    '<div class="laag open weg"><h2 class="groot goud" style="margin:0">Op je verjaardag feliciteert iedereen je.</h2><p class="groot sub">Behalve degene die er elke dag bij was.</p>' +
      '<div class="onder"><p>Vandaag heb je de kans om jezelf een brief te schrijven. Verras jezelf, steun jezelf, wijs jezelf de weg.</p>' +
      '<label for="vj-dag">Wanneer ben je jarig?</label><div class="datum"><select id="vj-dag" aria-label="Dag"><option value="">Dag</option>' + Array.from({ length: 31 }, (_, i) => '<option>' + (i + 1) + '</option>').join('') + '</select>' +
      '<select id="vj-maand" aria-label="Maand"><option value="">Maand</option>' + VJ_MND.map((m, i) => '<option value="' + (i + 1) + '">' + m + '</option>').join('') + '</select></div>' +
      '<button class="btn steek" type="button" disabled>Steek het kaarsje aan</button></div></div>' +
    '<div class="laag brief weg"><div class="kop"><p class="groot"></p><p>Vertel jezelf hoe het nu met je is, en wat je jezelf gunt in je nieuwe levensjaar.</p></div><div class="papier"><p>Lieve jarige ik,</p><textarea maxlength="900" aria-label="Jouw brief" placeholder="…"></textarea></div><div class="begin">' + ['Vandaag', 'Ik ben trots dat', 'Ik gun je'].map(t => '<button type="button" data-t="' + t + '">' + t + '…</button>').join('') + '</div><p class="hulp" aria-live="polite"></p><button class="btn dicht" type="button" disabled>Vouw hem dicht</button></div>' +
    '<div class="laag wens weg"><p class="groot goud">Doe een wens en blaas.</p><button class="vlam" type="button" aria-label="Blaas het kaarsje uit"></button>' +
      '<div class="onder"><button class="btn blaas" type="button">Ik ga blazen</button><small aria-live="polite"></small></div></div>' +
    '<div class="rook" aria-hidden="true"></div>' +
    '<div class="laag tot weg"><p class="groot xl goud"></p><div class="onder"><p>Je agenda is de postbode. Die bezorgt je brief op de dag zelf.</p>' + (android ? '<a class="btn google" target="_blank" rel="noopener">Bezorg mijn brief</a><button class="lnk agenda" type="button">Ik gebruik een andere agenda</button>'
        : '<button class="btn agenda" type="button">Bezorg mijn brief</button><a class="lnk google" target="_blank" rel="noopener">Ik gebruik Google Agenda</a>') + '<p class="zeg" role="status"></p></div></div>' +
    '</div>' +
    '<details class="s18-why"><summary>Weetje…</summary><div><p>Ting Zhang, onderzoeker aan Harvard, liet 135 studenten een tijdcapsule maken. Drie maanden later waren ze veel nieuwsgieriger naar hun eigen woorden dan ze hadden voorspeld. Vooral het gewone bleek een cadeau. Wat vandaag niets bijzonders lijkt, is op je verjaardag goud waard.</p></div></details>';
  const q = s => $(s, root), dag = q('#vj-dag'), maand = q('#vj-maand'), ta = q('textarea'), rook = q('.rook'), vlam = q('.vlam'), klein = q('.wens small');
  const k = Kaars(q('canvas'), { y: V.code ? .56 : .37 });
  const PLEK = { open: [.37, 0], brief: [.27, 1], wens: [.56, 1], tot: [.56, 0] };
  function naar(x) {
    nu = x; veeg = 0;
    ['open', 'brief', 'wens', 'tot'].forEach(l => q('.laag.' + l).classList.toggle('weg', l !== x));
    k.doelY = PLEK[x][0]; k.aan = PLEK[x][1];
    if (x === 'brief') {
      q('.hulp').textContent = '';
      q('.brief .groot').textContent = 'Op ' + dag.value + ' ' + VJ_MND[maand.value - 1] + ' ben je deze dag allang vergeten.';
      k.doelY = (q('.papier').offsetTop - 14) / q('.kaart').clientHeight; /* het kaarsje staat net achter het papier */
    }
    if (x === 'tot') { q('.tot .groot').textContent = 'Tot ' + V.dag + '.'; q('.google').href = googleLink(); }
  }
  const kan = () => {
    if (dag.value && maand.value) { const mx = new Date(2028, +maand.value, 0).getDate(); if (+dag.value > mx) dag.value = mx; }
    q('.steek').disabled = !(dag.value && maand.value);
  };
  dag.onchange = maand.onchange = kan;
  q('.steek').onclick = () => naar('brief');
  ta.value = V.klad || ''; q('.dicht').disabled = !ta.value.trim();
  ta.oninput = () => { V.klad = ta.value; q('.dicht').disabled = bezig || !ta.value.trim(); };

  /* een beginnetje zet de eerste woorden op papier, zij schrijft verder */
  $$('.begin button', root).forEach(b => {
    b.onclick = () => {
      if (bezig) return;
      const v = ta.value.trimEnd(); ta.value = (v ? v + '\n' : '') + b.dataset.t + ' '; ta.oninput();
      ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); ta.scrollTop = ta.scrollHeight;
    };
  });

  /* dichtvouwen: de brief wordt verzegeld, het klad verdwijnt */
  q('.dicht').onclick = () => {
    if (bezig || !ta.value.trim()) return;
    bezig = true; q('.dicht').disabled = true; ta.readOnly = true; ta.blur();
    fetch('/api/adventkalender-brief', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ tekst: ta.value, dag: +dag.value, maand: +maand.value }) })
      .then(r => r.ok ? r.json() : Promise.reject(r.status))
      .then(d => {
        V.code = d.code; V.op = d.op; V.dag = d.dag; V.klad = ''; bewaar();
        if (!alive) return;
        klein.textContent = 'Of veeg het vlammetje uit met je vinger.';
        q('.blaas').hidden = !(navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
        if (q('.blaas').hidden) klein.textContent = 'Veeg het vlammetje uit met je vinger.';
        naar('wens');
      })
      .catch(() => { if (alive) q('.hulp').textContent = 'Het lukt even niet. Je brief staat er nog, probeer het zo nog eens.'; })
      .finally(() => { bezig = false; ta.readOnly = false; if (alive) q('.dicht').disabled = !ta.value.trim(); });
  };

  /* uitblazen */
  function stil() { if (mic) mic.getTracks().forEach(t => t.stop()); mic = null; if (au) au.close().catch(() => { }); au = null; k.bij = plaats; }
  function uit() {
    if (nu !== 'wens') return;
    stil(); k.rook = 0; q('.tot').classList.add('na'); naar('tot'); ctx.finish('');
    const w = ta.value.trim().split(/\s+/).filter(Boolean), n = Math.min(14, w.length), hh = q('.kaart').clientHeight;
    ta.value = '';
    if (reduce) return;
    for (let i = 0; i < n; i++) {
      const s = document.createElement('span'); s.textContent = w[Math.floor(i * w.length / n)].slice(0, 18);
      s.style.cssText = 'left:50%;top:' + hh * .47 + 'px;animation-delay:' + (.35 + i * .24) + 's;--x:' + (Math.sin(i * 2.4) * 88).toFixed() + 'px;--r:' + (Math.sin(i * 5) * 14).toFixed() + 'deg';
      rook.appendChild(s);
    }
    later(() => { rook.textContent = ''; }, 11000);
  }
  function plaats(dt) { vlam.style.top = k.y * 100 + '%'; veeg *= Math.exp(-dt * 1.4); }
  k.bij = plaats;
  vlam.onpointerdown = e => { px = e.clientX; };
  vlam.onpointermove = e => { if (px === null) { px = e.clientX; return; } const d = e.clientX - px; px = e.clientX; k.kick += d * .011; veeg += Math.abs(d); if (veeg > 110) uit(); };
  vlam.onpointerleave = () => { px = null; };
  vlam.onclick = () => { k.kick += 1; later(uit, 260); };
  q('.blaas').onclick = () => {
    const b = q('.blaas'); b.disabled = true;
    const A = window.AudioContext || window.webkitAudioContext;
    try { au = new A(); } catch (e) { au = null; }
    navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }).then(s => {
      if (!alive || nu !== 'wens' || !au) { s.getTracks().forEach(t => t.stop()); if (!au) throw 0; return; }
      mic = s; au.resume();
      const an = au.createAnalyser(); an.fftSize = 1024; au.createMediaStreamSource(s).connect(an);
      const buf = new Uint8Array(1024); let ruis = .01, adem = 0, tel = 0;
      b.hidden = true; klein.textContent = 'Blaas maar, vlak bij je telefoon.';
      /* blazen is een harde, aanhoudende ruis: ruim boven wat er in de kamer te horen is */
      k.bij = dt => {
        plaats(dt); an.getByteTimeDomainData(buf);
        let som = 0; for (let i = 0; i < 1024; i++) { const v = (buf[i] - 128) / 128; som += v * v; }
        const hard = Math.sqrt(som / 1024); tel += dt;
        if (tel < .5) { ruis = Math.max(ruis, Math.min(hard, .04)); return; }
        if (hard > Math.max(.07, ruis * 3)) { adem += dt; k.kick += dt * 14 * Math.min(1, hard * 4); } else adem = Math.max(0, adem - dt * 1.5);
        if (adem > .38) uit();
      };
    }).catch(() => { stil(); if (alive && nu === 'wens') { b.hidden = true; klein.textContent = 'Veeg het vlammetje uit met je vinger.'; } });
  };

  /* naar haar agenda: alleen een zin en de verzegelde link, geen woord uit de brief */
  const KOP = 'Er is iemand die je wil feliciteren', link = () => location.origin + '/adventkalender/brief.html#' + V.code;
  const d8 = () => V.op.replace(/-/g, '');
  function googleLink() {
    return 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent(KOP) + '&dates=' + d8() + 'T080000/' + d8() + 'T081500&ctz=Europe/Amsterdam&details=' + encodeURIComponent('<a href="' + link() + '">Steek het kaarsje aan</a>');
  }
  const klaar = () => { q('.zeg').textContent = 'Nog even opslaan in je agenda, dan komt je brief op ' + V.dag + ' vanzelf naar je toe.'; };
  q('.google').onclick = klaar;
  q('.agenda').onclick = () => {
    const ic = s => s.replace(/\\/g, '\\\\').replace(/,/g, '\\,').replace(/;/g, '\\;').replace(/\n/g, '\\n');
    /* agenda-regels mogen niet langer zijn dan 75 tekens en lopen dan door op de volgende regel */
    const vouw = r => r.length <= 73 ? r : r.slice(0, 73) + r.slice(73).replace(/.{1,72}/g, '\r\n $&');
    const stamp = new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z';
    const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Meavia//Timebending adventkalender//NL', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'BEGIN:VEVENT',
      'UID:tb22-' + Date.now() + '-' + Math.random().toString(36).slice(2) + '@meavia.nu', 'DTSTAMP:' + stamp, 'DTSTART:' + d8() + 'T080000', 'DTEND:' + d8() + 'T081500',
      'SUMMARY:' + ic(KOP), 'DESCRIPTION:' + ic(apple ? 'Steek het kaarsje aan.' : 'Steek het kaarsje aan:\n' + link()), 'URL:' + link(),
      'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + ic(KOP), 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'];
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([L.map(vouw).join('\r\n') + '\r\n'], { type: 'text/calendar;charset=utf-8' }));
    a.download = 'iemand-wil-je-feliciteren.ics';
    document.body.appendChild(a); a.click(); a.remove(); klaar();
  };
  /* alleen in Kirstens bouwversie: nog een keer vanaf het begin kunnen kijken */
  if (preview && !voorbeeld) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'lnk'; b.textContent = 'Bouwversie: begin opnieuw';
    b.onclick = () => { delete V.code; delete V.op; delete V.dag; V.klad = ''; bewaar(); q('.tot').classList.remove('na'); q('.zeg').textContent = ''; naar('open'); };
    q('.s18-why').after(b);
  }
  naar(V.code ? 'tot' : 'open');
  ctx.onClose(() => { alive = false; tijden.forEach(clearTimeout); stil(); k.stop(); });
};

/* ---------- dag 23: je eerste stap. Verse sneeuw, een spoor achter je en je eigen voet in januari ---------- */
const ST23_FS = `precision highp float;varying vec2 p;uniform float t,yaw,pit,hg,dep,lic,n,asp;
float h1(vec2 q){q=fract(q*vec2(123.34,345.45));q+=dot(q,q+34.345);return fract(q.x*q.y);}
float ns(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 q){return ns(q)*.55+ns(q*2.1+7.)*.28+ns(q*4.3+3.)*.12+ns(q*9.)*.05;}
/* afdruk van een laars: afstand tot de rand, binnen negatief. Teen wijst naar +z */
float el2(vec2 q,vec2 r){float k=length(q/r);return (k-1.)*min(r.x,r.y)*mix(1.,1.25,step(1.,k));}
float sole(vec2 q,float s){q.x*=s;q.x-=.010*smoothstep(-.05,.12,q.y);
 float a=el2(q-vec2(.002,.062),vec2(.054-.010*smoothstep(.06,.14,q.y),.088)),b=el2(q-vec2(-.006,-.098),vec2(.040,.050)),c=max(abs(q.x+.004)-.029,abs(q.y+.04)-.055);
 float k=.022,h=max(k-abs(a-b),0.)/k;float d=min(a,b)-h*h*k*.25;h=max(k-abs(d-c),0.)/k;return min(d,c)-h*h*k*.25;}
/* profiel onder de laars: ribbels op bal en hak */
float ril(vec2 q){float v=q.y+abs(q.x)*.45;return smoothstep(.25,.75,abs(fract(v*34.)-.5)*2.)*(1.-smoothstep(.02,.0,abs(q.y+.042)-.014));}
float pad(float z){return sin(z*.42)*.55*smoothstep(0.,-5.,z)+sin(z*.17)*.9*smoothstep(-3.,-12.,z);}
/* x = hoogte, y = gouden licht */
vec2 veld(vec2 g){float h=fb(g*.55)*.34+fb(g*2.3)*.035,L=0.;
 if(g.y<0.){float k=floor(-g.y/.6);for(float j=-1.;j<2.;j++){float i=k+j;if(i<0.||i>=n)continue;
   float z=-.45-i*.6,s=mod(i,2.)<.5?1.:-1.;vec2 q=g-vec2(pad(z)+s*.13,z);float a=(pad(z+.3)-pad(z-.3))/.6;q=vec2(q.x-a*q.y,q.y+a*q.x);
   q/=1.25;float d=sole(q,s),m=smoothstep(.004,-.012,d);h-=.075*smoothstep(.010,-.018,d)-.012*ril(q)*m;h+=.016*exp(-pow((d-.02)/.014,2.));L+=m*(.50+.42*ril(q))+.34*exp(-max(d,0.)*13.);}}
 else if(dep>0.){vec2 q=g-vec2(.02,1.5);q/=1.9;float d=sole(q,1.)+(1.-dep)*.02;float m=smoothstep(.003,-.010,d);h-=dep*(.13*smoothstep(.010,-.016,d)-.022*ril(q)*m);h+=dep*.030*exp(-pow((d-.018)/.013,2.))*(.7+.6*ns(g*30.));L+=lic*(m*(.42+.50*ril(q))+.46*exp(-max(d,0.)*9.));}
 return vec2(h,L);}
float spar(vec2 c,float w,float H,float R){float y=c.y/H;if(y<-.1||y>1.)return 0.;float l=fract(y*(6.+3.*R)+abs(c.x)/w*.55);float r=w*pow(1.-max(y,0.),.85)*(.74+.26*(1.-l))*(.86+.28*ns(vec2(y*34.+R*50.,sign(c.x)*3.)));return smoothstep(r+.0035,r-.0035,abs(c.x));}
void main(){vec2 u=vec2((p.x-.5)*asp,.5-p.y)*1.25;float cp=cos(pit),sp=sin(pit),cy=cos(yaw),sy=sin(yaw);
 vec3 r=normalize(vec3(u,1.));r=vec3(r.x,r.y*cp+r.z*sp,r.z*cp-r.y*sp);r=vec3(r.x*cy+r.z*sy,r.y,r.z*cy-r.x*sy);
 float az=atan(r.x,r.z),el=r.y/length(r.xz),vo=.5+.5*cos(az);vo*=vo;
 /* lucht: achter je de nacht, voor je het eerste licht */
 vec3 top=vec3(.045,.022,.105),mid=mix(vec3(.13,.075,.24),vec3(.36,.16,.36),vo),hor=mix(vec3(.23,.15,.37),vec3(.98,.60,.42),vo*exp(-az*az*1.4)*.85+.0);
 vec3 c=mix(hor,mid,smoothstep(0.,.26,el));c=mix(c,top,smoothstep(.16,.8,el));
 vec2 sq=vec2(az*38.,el*42.),si=floor(sq);float sh=h1(si);vec2 so=vec2(h1(si+3.),h1(si+9.))*.6+.2;
 c+=vec3(1.,.93,.8)*smoothstep(.085,.0,length(fract(sq)-so))*step(.86,sh)*(.45+.55*sin(t*1.3+sh*90.))*smoothstep(.1,.4,el)*(1.1-.7*vo);
 vec3 fog=mix(hor,mid,.35);
 for(float k=0.;k<4.;k++){float N=120.-k*26.,a=az/6.28318*N+k*.37,m=0.,lt=0.;
  for(float o=-1.;o<2.;o++){float id=floor(a)+o,ww=mod(id,N),R=h1(vec2(ww,k+2.)),R2=h1(vec2(ww,k+12.));if(k>2.&&R2<.62)continue;
   float H=(.035+.055*R*R)*(.8+k*.5);vec2 q=vec2((a-id-.5+(R2-.5)*.7)/N*6.28318,el+.010);float g=spar(q,H*.27,H,R);
   if(g>m){m=g;lt=smoothstep(.55,.0,fract(q.y/H*(6.+3.*R)+abs(q.x)/(H*.27)*.55))*step(.35,ns(q*260.));}}
  vec3 tc=mix(fog,vec3(.075,.045,.135),.30+.17*k);tc+=mix(vec3(.26,.24,.44),vec3(.62,.36,.40),vo)*lt*.42;
  tc=mix(tc,fog*1.05,smoothstep(.030+.01*k,-.004,el)*.75);c=mix(c,tc,m);}
 c=mix(c,fog*1.12+.02,exp(-pow(max(el,0.)/.016,1.5))*.8);
 if(el<-.004){float di=hg/-r.y;vec2 g=r.xz*di;float e=.0045+di*.0022;vec2 v=veld(g);float hx=veld(g+vec2(e,0)).x,hz=veld(g+vec2(0,e)).x;
  vec3 nn=normalize(vec3(-(hx-v.x)/e,1.,-(hz-v.x)/e));
  vec3 zon=normalize(vec3(.25,.34,1.)),maan=normalize(vec3(-.75,.62,-.35));
  float a=max(dot(nn,zon),0.),b=max(dot(nn,maan),0.);
  vec3 s=vec3(.155,.125,.27)+vec3(.95,.66,.60)*a*.72*(.30+.70*vo)+vec3(.50,.52,.82)*b*.66;
  s*=.95+.09*fb(g*21.);
  vec2 kq=g*62.,ki=floor(kq);float kh=h1(ki);float gl=step(.965,kh)*smoothstep(.42,.1,length(fract(kq)-.5))*pow(.5+.5*sin(kh*700.+t*1.1+dot(r.xz,vec2(60.))),6.);
  s+=vec3(1.,.92,.84)*gl*1.1*smoothstep(7.,1.,di);
  s*=1.-.62*clamp(v.y,0.,1.);s+=vec3(1.,.63,.22)*v.y*(.98+.07*sin(t*1.7+g.y*3.))*(1.-.25*smoothstep(2.,12.,di));
  s=mix(s,fog*1.08+vec3(.02),1.-exp(-di*di*.0042));c=mix(c,s,smoothstep(-.003,-.02,el));}
 /* vlokken */
 for(float k=0.;k<3.;k++){float z=6.+k*5.;vec2 q=vec2(p.x*asp,p.y)*z;q.x+=yaw*z*.5+sin(t*.25+k*2.+p.y*3.)*.35;q.y-=t*(.42-.07*k);vec2 i=floor(q);float f=h1(i+k*17.);
  vec2 o=vec2(f,h1(i+31.))*.7+.15;c+=vec3(.95,.9,1.)*step(.72,f)*smoothstep(.05+.02*k,.0,length(fract(q)-o))*(.42-.09*k);}
 c+=(h1(p*vec2(917.,533.)+fract(t))-.5)*.014;gl_FragColor=vec4(pow(c,vec3(.9)),1.);}`;
ENG.stap = (root, ctx) => {
  let alive = true, raf = 0, au = null, duw = false, auto = false, bewaard = false, stand = '', korrel = 0, ziet = true;
  const rust = reduce, tijden = [], later = (f, ms) => tijden.push(setTimeout(() => { if (alive) f(); }, ms));
  const S = state.stap23 && state.stap23.tekst && !state.stap23.klad ? state.stap23 : null; /* klad: wel getypt, nog niet gezet */
  /* het babystapje van dag 19 komt hier terug */
  const oud19 = state.twee && state.twee.stap ? String(state.twee.stap).trim() : '';
  const gelopen = Math.max(3, Object.keys(state.opened || {}).filter(d => +d < 23 && state.opened[d]).length);
  root.classList.add('st23');
  root.innerHTML =
    '<div class="kaart"><canvas aria-hidden="true"></canvas><div class="sch"></div><div class="lijst"></div>' +
    '<button class="sneeuw" type="button" aria-label="Zet je stap in de sneeuw" hidden></button>' +
    '<div class="laag open weg"><h2 class="goud">Je eerste stap</h2><div class="onder"><p class="groot">Januari is nog helemaal van jou.</p><p>Er heeft nog niemand gelopen.</p><button class="btn om" type="button">Kijk eens achterom</button></div></div>' +
    '<div class="laag achter weg"><p class="groot boven">Dit heb jij allemaal al gelopen.</p><div class="onder"><button class="btn vooruit" type="button">En nu vooruit</button></div></div>' +
    '<form class="laag vraag weg"><label class="groot" for="st23-t">Waar wil jij in januari als eerste je voet neerzetten?</label>' +
      (oud19 ? '<p class="echo">Dit babystapje kwam op dag 19 bij je op. Is het deze, of ligt er inmiddels een andere voor je voeten?</p>' : '') +
      '<textarea id="st23-t" maxlength="140" rows="2"></textarea><button class="btn" disabled>Deze stap</button></form>' +
    '<div class="laag zet weg"><p class="groot boven">Zet je duim in de sneeuw en houd hem even vast.</p></div>' +
    '<div class="laag klaar weg" aria-live="polite"><p class="mijn boven"></p><div class="onder"><p class="groot">Als januari begint, ben jij er al geweest.</p></div></div>' +
    '</div>' +
    '<button class="linklike anders" type="button" hidden>Toch een andere stap</button>' +
    '<section><h3>Omdraaien is soms de snelste weg vooruit.</h3>' +
    '<p>Onderweg voel je alleen de stap die je zet. Pas als je je omdraait, ligt er een spoor. En dat spoor is van jou, ook de stappen die je zelf te klein vond om mee te tellen.</p>' +
    '<p>Met januari gaat het net zo. Van hieraf lijkt het een wit veld dat op een plan ligt te wachten. Maar sneeuw vraagt je niet waar je over een halfjaar loopt. Sneeuw vraagt om één voet.</p>' +
    '<p class="goud">Soms is de stap al het plan.</p>' +
    '<p>Ik verbouw mijn bus tot een praktijk op wielen. Op een dag stond ik isolatie te knippen, met een schaar, en ineens was ik terug in mijn atelier. Dezelfde precisie, hetzelfde plezier van iets maken. Dat stond in geen enkel plan. Het lag te wachten in die ene stap.</p>' +
    '<p>Dat is Timebending®. Je zet vandaag een voet in een maand die nog moet beginnen, en vanaf dat moment loopt hij met je mee.</p>' +
    '<div class="nog"><button class="btn" type="button">Zet je eerste stap</button></div>' +
    '<details class="s18-why"><summary>Weetje…</summary><div><p>Onderzoekers Joseph Nunes en Xavier Drèze deelden bij een wasstraat 300 spaarkaarten uit. Op de ene helft pasten acht stempels. Op de andere helft tien, maar daar stonden er al twee op. Precies evenveel te gaan dus. Van de eerste kaarten werd 19% vol gespaard, van de tweede 34%. Wie ziet dat hij al onderweg is, loopt makkelijker door.</p></div></details></section>';
  const q = s => $(s, root), kaart = q('.kaart'), cv = q('canvas'), snw = q('.sneeuw'), ta = q('textarea'), ok = q('.vraag .btn'), anders = q('.anders'), nog = q('.nog');
  /* camera: draai, kijkhoek, hoogte. v = waar hij heen gaat */
  const cam = { yaw: 0, pit: -.2, hg: 1.5, dep: 0, lic: 0 };
  let reis = null;
  function ga(doel, ms) { const van = Object.assign({}, cam); if (rust) { Object.assign(cam, doel); reis = null; } else reis = { van: van, doel: doel, t0: performance.now(), ms: ms }; }
  function laag(x) {
    stand = x;
    ['open', 'achter', 'vraag', 'zet', 'klaar'].forEach(l => { const e = q('.laag.' + l), weg = l !== x; e.classList.toggle('weg', weg); e.inert = weg; });
    snw.hidden = x !== 'zet'; anders.hidden = x !== 'klaar'; nog.hidden = x === 'klaar';
  }
  const VOORUIT = { pit: -.2, hg: 1.5 }, NEER = { pit: -.62, hg: 1.12 };
  function vraag() { laag(''); ga(Object.assign({ yaw: cam.yaw > 1 ? 6.28318 : 0 }, VOORUIT), 3400); later(() => { cam.yaw = 0; laag('vraag'); }, rust ? 0 : 3300); }
  function klaar(direct) {
    q('.mijn').textContent = state.stap23.tekst; laag('klaar');
    if (direct) { Object.assign(cam, NEER, { dep: 1, lic: 1 }); ctx.finish(''); } else ctx.finish('');
  }
  q('.om').onclick = () => { laag(''); ga({ yaw: 3.14159, pit: -.3, hg: 1.75 }, 3800); later(() => laag('achter'), rust ? 0 : 3300); };
  q('.vooruit').onclick = vraag;
  const kan = () => { ok.disabled = !ta.value.trim(); };
  ta.value = state.stap23 && state.stap23.tekst || oud19.slice(0, 140); kan(); ta.oninput = kan;
  vangOp(ctx, ta, v => { if (state.stap23 && state.stap23.tekst === v) return false; state.stap23 = { tekst: v, dag: ctx.day, klad: true }; });
  q('.vraag').onsubmit = e => { e.preventDefault(); if (!ta.value.trim()) return; ta.blur(); cam.dep = cam.lic = 0; bewaard = false; laag(''); ga(Object.assign({}, NEER), 1900); later(() => laag('zet'), rust ? 0 : 1500); };
  anders.onclick = () => { ga({ lic: 0, dep: 0, pit: VOORUIT.pit, hg: VOORUIT.hg, yaw: 0 }, 1600); laag(''); later(() => laag('vraag'), rust ? 0 : 1400); };
  q('.nog .btn').onclick = () => ctx.sheet.scrollTo({ top: 0, behavior: rust ? 'auto' : 'smooth' });

  /* sneeuw die kraakt: losse korrels ruis, alleen terwijl de voet zakt */
  function kraak() {
    if (!au) return;
    const len = .03 + Math.random() * .05, b = au.createBuffer(1, au.sampleRate * len | 0, au.sampleRate), x = b.getChannelData(0);
    for (let i = 0; i < x.length; i++) x[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / x.length, 2.4);
    const s = au.createBufferSource(), f = au.createBiquadFilter(), g = au.createGain();
    s.buffer = b; f.type = 'bandpass'; f.frequency.value = 900 + Math.random() * 2200; f.Q.value = 1.1; g.gain.value = .1 + Math.random() * .16;
    s.connect(f); f.connect(g); g.connect(au.destination); s.start();
  }
  const druk = () => { if (stand !== 'zet') return; duw = true; const A = window.AudioContext || window.webkitAudioContext; if (!au && A) { try { au = new A(); } catch (e) { } } if (au) au.resume(); };
  const los = () => { duw = false; };
  snw.onpointerdown = e => { try { snw.setPointerCapture(e.pointerId); } catch (x) { } druk(); };
  snw.onpointerup = snw.onpointercancel = los; snw.oncontextmenu = e => e.preventDefault();
  snw.onclick = e => { if (e.detail === 0) { druk(); duw = false; auto = true; } };

  /* tekenen */
  let gl = null, U = {}, vorige = 0;
  function begin() {
    gl = cv.getContext('webgl', { alpha: false, antialias: false }); if (!gl) return;
    const mk = (k, s) => { const o = gl.createShader(k); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
    const pr = gl.createProgram();
    gl.attachShader(pr, mk(gl.VERTEX_SHADER, 'attribute vec2 a;varying vec2 p;void main(){p=vec2(a.x*.5+.5,.5-a.y*.5);gl_Position=vec4(a,0,1);}'));
    gl.attachShader(pr, mk(gl.FRAGMENT_SHADER, ST23_FS)); gl.linkProgram(pr); gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    ['t', 'yaw', 'pit', 'hg', 'dep', 'lic', 'n', 'asp'].forEach(k => { U[k] = gl.getUniformLocation(pr, k); });
  }
  function maat() {
    const w = kaart.clientWidth, hh = kaart.clientHeight; if (!w || !gl) return;
    const D = Math.min(devicePixelRatio || 1, Math.sqrt(520000 / (w * hh))), W = Math.round(w * D), H = Math.round(hh * D);
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; gl.viewport(0, 0, W, H); gl.uniform1f(U.asp, w / hh); }
  }
  function beeld(now) {
    if (!alive) return; raf = requestAnimationFrame(beeld);
    const dt = Math.min(.05, (now - vorige) / 1000 || 0); vorige = now;
    if (reis) {
      const x = Math.max(0, Math.min(1, (now - reis.t0) / reis.ms)), e = x * x * x * (x * (x * 6 - 15) + 10);
      Object.keys(reis.doel).forEach(k => { cam[k] = reis.van[k] + (reis.doel[k] - reis.van[k]) * e; });
      if (x === 1) reis = null;
    }
    if (stand === 'zet' && (duw || auto) && cam.dep < 1) {
      cam.dep = Math.min(1, cam.dep + dt / 1.7); korrel -= dt; if (korrel <= 0) { kraak(); korrel = .025 + Math.random() * .06; }
      if (cam.dep === 1 && !bewaard) { bewaard = true; auto = duw = false; state.stap23 = { tekst: ta.value.trim(), dag: ctx.day }; bewaar(); later(() => klaar(false), rust ? 0 : 900); }
    }
    if (cam.dep === 1 && cam.lic < 1 && !reis) cam.lic = Math.min(1, cam.lic + dt / 2.2);
    if (!gl || !ziet) return;
    maat(); if (!cv.width) return;
    gl.uniform1f(U.t, rust ? 4 : now / 1000 % 1000); gl.uniform1f(U.n, gelopen);
    ['yaw', 'pit', 'hg', 'dep', 'lic'].forEach(k => gl.uniform1f(U[k], cam[k]));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  try { begin(); } catch (e) { gl = null; }
  let io = null;
  if ('IntersectionObserver' in window) { io = new IntersectionObserver(es => { ziet = es[es.length - 1].isIntersecting; }); io.observe(kaart); }
  if (S) klaar(true); else later(() => laag('open'), rust ? 0 : 500);
  if (!S) laag('');
  raf = requestAnimationFrame(beeld);
  ctx.onClose(() => { alive = false; cancelAnimationFrame(raf); tijden.forEach(clearTimeout); if (io) io.disconnect(); if (au) au.close().catch(() => { }); const x = gl && gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); });
};

ENG.intentie = (root, ctx) => {
  const K = [
    ['Vanaf januari elke dag om zes uur sporten.', 'v', 'Een route.', 'Eén gemiste ochtend en je voelt je al mislukt.'],
    ['Ik wil me sterk voelen in mijn lijf.', 'i', 'Een richting.', 'Daar lopen duizend wegen naartoe. Wandelen telt ook.'],
    ['Minder op mijn telefoon.', 'v', 'Een minder.', 'Daar loopt het vaak op vast. Je brein hoort vooral: telefoon.'],
    ['Meer aanwezig zijn bij de mensen van wie ik hou.', 'i', 'Een richting.', 'Elk gesprek waarin je echt luistert, telt mee.'],
    ['Nooit meer ja zeggen als ik nee bedoel.', 'v', 'Een verbod.', 'Nooit meer houdt niemand vol. Eén keer ja en het voelt als falen.'],
    ['Kiezen voor wat me energie geeft.', 'i', 'Een richting.', 'Je mag elke dag opnieuw kiezen. Ook morgen weer.']
  ];
  const WAAROM = [
    'Denk nu even níet aan een chocoladereep.',
    'Gelukt? Grote kans dat hij er nu juist ligt, in je hoofd.',
    'Zo werkt een voornemen om te stoppen ook. Je bent de hele dag bezig met waar je vanaf wilt.',
    'Zweedse onderzoekers volgden ruim duizend mensen een jaar lang met hun goede voornemen. Wie iets nieuws ging doen, hield het beter vol dan wie ergens mee stopte.',
    'Wil je minder snoepen? Denk dan aan wat je wél wilt. Pak vaker een mandarijn.'
  ];
  const oud = state.intentie && state.intentie.tekst ? state.intentie : null;
  let n = 0, goed = 0, tm = 0, finished = false, alive = true;
  const res = [];
  ctx.onClose(() => { alive = false; clearTimeout(tm); });
  root.innerHTML =
    '<div class="in15">' +
    '<h2 class="in15-title">Je intentie</h2>' +
    '<p class="in15-stel">Een voornemen vertelt je wat je moet. Een intentie vertelt je hoe je wilt leven.</p>' +
    '<p class="in15-intro">Eind december maakt bijna iedereen goede voornemens. Vandaag kijk je of het er wel een is.</p>' +
    '<section class="in15-game"><p class="in15-gt">Voornemen of intentie?</p><p class="in15-ct"></p><div class="in15-dots"></div><div class="in15-stage"></div></section>' +
    '<section class="in15-liv' + (oud ? '' : ' locked') + '">' +
    '<div class="in15-div"><i></i><b>✦</b><i></i></div>' +
    '<p class="in15-lab">Een cadeau uit Timebending® LIV</p>' +
    '<h3 class="in15-h">Zet je intentie scherp</h3>' +
    '<p class="in15-t">Schrijf je eigen voornemen op, zo gewoon als je het zelf zou zeggen. Je krijgt het terug als intentie, geschreven alsof het al waar is.</p>' +
    '<label class="in15-q" for="in15-wens">Welk voornemen ligt er bij jou al klaar?</label>' +
    '<textarea class="in15-ta" id="in15-wens" maxlength="300" placeholder="Bijvoorbeeld: minder snoepen, of vaker nee zeggen."></textarea>' +
    '<button class="btn big in15-go" type="button" disabled>Schrijf mijn intentie</button>' +
    '<p class="in15-err" aria-live="polite"></p><div class="in15-out" aria-live="polite"></div></section>' +
    '<div class="in15-why"><button class="why-btn" type="button" aria-expanded="false">Waarom werkt dit?</button>' +
    '<div class="in15-wy" hidden>' + WAAROM.map(p => '<p>' + esc(p) + '</p>').join('') + '</div></div>' +
    '</div>';
  const stage = $('.in15-stage', root), ct = $('.in15-ct', root), dots = $('.in15-dots', root), liv = $('.in15-liv', root);
  const ta = $('.in15-ta', root), go = $('.in15-go', root), out = $('.in15-out', root), err = $('.in15-err', root);
  const tekenDots = () => { dots.innerHTML = K.map((_, i) => '<i class="' + (res[i] === true ? 'ok' : res[i] === false ? 'no' : i === n ? 'on' : '') + '"></i>').join(''); };
  function toon() {
    if (!alive) return;
    tekenDots();
    if (n >= K.length) { einde(); return; }
    ct.textContent = 'Kaartje ' + (n + 1) + ' van ' + K.length;
    stage.innerHTML = '<div class="in15-card">' + esc(K[n][0]) + '</div><div class="in15-pick"><button type="button" data-a="v">Voornemen</button><button type="button" data-a="i">Intentie</button></div><p class="in15-re"></p>';
  }
  function einde() {
    ct.textContent = 'Je score';
    const z = goed === K.length ? 'Jij voelt het verschil feilloos.' : goed >= 4 ? 'Jij voelt het verschil al.' : 'Het verschil is fijner dan je denkt. Daarom is het de moeite waard.';
    stage.innerHTML = '<div class="in15-score"><b>' + goed + ' van ' + K.length + '</b><p>' + esc(z) + '</p></div>';
    liv.classList.remove('locked');
    if (!finished) { finished = true; ctx.finish(''); }
  }
  stage.addEventListener('click', e => {
    const b = e.target.closest('[data-a]'); if (!b || b.disabled) return;
    const k = K[n], ok = b.dataset.a === k[1];
    res[n] = ok; if (ok) goed++;
    stage.querySelectorAll('[data-a]').forEach(x => { x.disabled = true; });
    $('.in15-re', stage).innerHTML = '<b>' + (ok ? 'Goed gezien. ' : 'Net niet. ') + (k[1] === 'v' ? 'Dit is een voornemen.' : 'Dit is een intentie.') + '</b>' + esc(k[2] + ' ' + k[3]);
    n++; tekenDots();
    const bar = h('div', 'in15-tbar', '<i></i>'); stage.appendChild(bar);
    requestAnimationFrame(() => requestAnimationFrame(() => bar.classList.add('run')));
    clearTimeout(tm); tm = setTimeout(toon, 7000);
  });
  function toonUitkomst(voornemen, tekst) {
    out.innerHTML = '<div class="in15-res"><p class="in15-lab">Jouw intentie</p><p class="in15-own">' + esc(tekst) + '</p><p class="in15-was">Je voornemen was: <i>' + esc(voornemen) + '</i></p></div>';
  }
  ta.addEventListener('input', () => { go.disabled = !ta.value.trim(); err.textContent = ''; });
  go.addEventListener('click', async () => {
    const v = ta.value.trim(); if (!v) return;
    go.disabled = true; err.textContent = ''; const label = go.textContent; go.textContent = 'Je intentie wordt geschreven…';
    try {
      const r = await fetch('/api/adventkalender-voornemen', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ voornemen: v }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || !j.intentie) throw new Error(j.error || 'mislukt');
      if (!alive) return;
      state.intentie = { voornemen: v, tekst: String(j.intentie), dag: ctx.day }; bewaar();
      toonUitkomst(v, state.intentie.tekst);
      try { out.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'nearest' }); } catch (e) { }
    } catch (e) {
      if (alive) err.textContent = 'Het schrijven lukt nu even niet. Probeer het straks nog eens.';
    }
    if (alive) { go.textContent = label; go.disabled = !ta.value.trim(); }
  });
  const wb = $('.in15-why .why-btn', root), wy = $('.in15-wy', root);
  wb.addEventListener('click', () => { wy.hidden = !wy.hidden; wb.setAttribute('aria-expanded', String(!wy.hidden)); });
  if (oud) { ta.value = oud.voornemen || ''; go.disabled = !ta.value.trim(); toonUitkomst(oud.voornemen || '', oud.tekst); }
  else if (state.intentieklad) { ta.value = state.intentieklad; go.disabled = false; }
  vangOp(ctx, ta, v => { if (state.intentie && state.intentie.voornemen === v) return false; state.intentieklad = v; });
  toon();
};

/* ---------- dag 16: verzacht de weerstand (draai je weerstand om) ---------- */
ENG.weerstand = (root, ctx) => {
  const K = [
    ['Wat zouden anderen wel niet denken?', 'Ik laat iedereen even een poepie ruiken.'],
    ['Wie ben ik om dat te doen?', 'Wie ben ik om het níét te doen? Wie stel ik teleur als ik het laat liggen?'],
    ['Ik heb geen tijd.', 'Ik heb wél tijd. Ik deel hem gewoon even anders in.'],
    ['Straks mislukt het.', 'Dan heb ik een goed verhaal voor op verjaardagen.'],
    ['Het moet wel goed worden.', 'Het is af genoeg. Bijschaven doe ik onderweg.'],
    ['Het is te groot.', 'Mooi. Als het niet schuurt, is het niet groot genoeg.']
  ];
  const WAAROM = [
    'Een gedachte omdraaien heet in de psychologie herwaarderen. Uit onderzoek blijkt dat het negatieve gevoel afneemt als je een vervelende situatie anders bekijkt, en dat kost weinig, in tegenstelling tot je gevoel wegdrukken.',
    'Ook benoemen helpt al: in hersenscans reageerde het alarmcentrum van het brein minder wanneer mensen hun gevoel een naam gaven.'
  ];
  const it = state.intentie && state.intentie.tekst ? String(state.intentie.tekst) : '';
  if (!state.weerstand || typeof state.weerstand !== 'object') state.weerstand = { fav: [], stem: '', om: '', stap: '' };
  const ws = state.weerstand;
  if (!Array.isArray(ws.fav)) ws.fav = [];
  const flipped = new Set();
  let finished = false, alive = true;
  ctx.onClose(() => { alive = false; });
  root.innerHTML =
    '<div class="ws16">' +
    '<h2 class="in15-title">Verzacht de weerstand</h2>' +
    '<p class="in15-stel">Weerstand is een gedachte. En een gedachte kun je omdraaien.</p>' +
    (it
      ? '<div class="ws16-gist"><p class="in15-lab">Jouw intentie van gisteren</p><p class="ws16-it">“' + esc(it) + '”</p></div><p class="in15-intro">Mooi. En nu komt het stemmetje dat zegt: ja, maar…</p>'
      : '<p class="in15-intro">Er is altijd een stemmetje dat zegt: ja, maar…</p>') +
    '<section class="in15-game"><p class="in15-gt">Draai je weerstand om</p><p class="ws16-gs">Tik op een kaartje.</p>' +
    '<div class="ws16-cards">' + K.map((k, i) =>
      '<div><button class="ws16-card" type="button" data-i="' + i + '" aria-label="Draai kaartje om"><span class="ws16-in">' +
      '<span class="ws16-face ws16-front">“' + esc(k[0]) + '”<small>Tik om om te draaien</small></span>' +
      '<span class="ws16-face ws16-rev">' + esc(k[1]) + '</span></span></button>' +
      '<button class="ws16-mine" type="button" data-m="' + i + '" aria-pressed="' + (ws.fav.includes(i) ? 'true' : 'false') + '">Die is van mij</button></div>').join('') + '</div>' +
    '<div class="ws16-favs" hidden><p class="in15-lab">Jouw favorieten</p><ul></ul></div><p class="ws16-hint"></p></section>' +
    '<section class="in15-liv">' +
    '<div class="in15-div"><i></i><b>✦</b><i></i></div>' +
    '<p class="in15-lab">Jouw stemmetje</p>' +
    '<h3 class="in15-h">Draai je eigen weerstand om</h3>' +
    '<p class="in15-t">Wat zegt jouw stemmetje over je intentie? Schrijf het op zoals het in je hoofd klinkt.</p>' +
    '<label class="in15-q" for="ws16-stem">Ja, maar…</label>' +
    '<textarea class="in15-ta" id="ws16-stem" maxlength="300" placeholder="Bijvoorbeeld: dan vinden ze me vast egoïstisch."></textarea>' +
    '<button class="btn big ws16-go" type="button" disabled>Draai het om</button>' +
    '<p class="in15-err" aria-live="polite"></p><div class="ws16-out" aria-live="polite"></div></section>' +
    '<div class="in15-why"><button class="why-btn" type="button" aria-expanded="false">Waarom werkt dit?</button>' +
    '<div class="in15-wy" hidden>' + WAAROM.map(p => '<p>' + esc(p) + '</p>').join('') + '</div></div>' +
    '<p class="ws16-slot">Je hoeft niet door je weerstand heen te duwen. Je mag hem omdraaien.</p>' +
    '</div>';
  const cards = $('.ws16-cards', root), favs = $('.ws16-favs', root), hint = $('.ws16-hint', root);
  const ta = $('#ws16-stem', root), go = $('.ws16-go', root), out = $('.ws16-out', root), err = $('.in15-err', root);
  function teken() {
    const alles = flipped.size === K.length;
    const fav = ws.fav.filter(i => K[i]).sort((a, b) => a - b);
    favs.hidden = !(alles && fav.length);
    $('ul', favs).innerHTML = fav.map(i => '<li>' + esc(K[i][1]) + '</li>').join('');
    const rest = K.length - flipped.size;
    hint.textContent = rest ? 'Nog ' + rest + (rest === 1 ? ' kaartje' : ' kaartjes') + ' om te draaien.'
      : (fav.length ? 'Deze zinnen zijn van jou.' : 'Alles omgedraaid. Tik op “Die is van mij” bij de zinnen die je wilt houden.');
    if (alles && !finished) { finished = true; ctx.finish(''); }
  }
  cards.addEventListener('click', e => {
    const c = e.target.closest('.ws16-card');
    if (c) {
      if (c.classList.contains('turn')) return;
      const i = +c.dataset.i; flipped.add(i);
      c.parentNode.querySelector('.ws16-mine').classList.add('show'); teken();
      if (reduce) { c.classList.toggle('flip'); return; }
      c.classList.add('turn');
      setTimeout(() => { c.classList.toggle('flip'); c.classList.remove('turn'); }, 170);
      return;
    }
    const m = e.target.closest('.ws16-mine');
    if (m) {
      const i = +m.dataset.m, on = m.getAttribute('aria-pressed') !== 'true';
      m.setAttribute('aria-pressed', String(on));
      ws.fav = ws.fav.filter(x => x !== i); if (on) ws.fav.push(i);
      bewaar(); teken();
    }
  });
  function toonUitkomst(stem, om, stap) {
    out.innerHTML = '<div class="in15-res"><p class="in15-lab">Omgedraaid</p><p class="in15-own">' + esc(om) + '</p><p class="in15-was">Je stemmetje zei: <i>' + esc(stem) + '</i></p>' +
      (stap ? '<p class="ws16-stap"><b>Je babystapje:</b> ' + esc(stap) + '</p>' : '') + '</div>';
  }
  ta.addEventListener('input', () => { go.disabled = !ta.value.trim(); err.textContent = ''; });
  go.addEventListener('click', async () => {
    const v = ta.value.trim(); if (!v) return;
    go.disabled = true; err.textContent = ''; const label = go.textContent; go.textContent = 'Je stemmetje wordt omgedraaid…';
    try {
      const r = await fetch('/api/adventkalender-weerstand', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ stem: v, intentie: it }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || !j.omgedraaid) throw new Error(j.error || 'mislukt');
      if (!alive) return;
      ws.stem = v; ws.om = String(j.omgedraaid); ws.stap = String(j.babystap || ''); bewaar();
      toonUitkomst(ws.stem, ws.om, ws.stap);
      try { out.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'nearest' }); } catch (e) { }
    } catch (e) {
      if (alive) err.textContent = 'Omdraaien lukt nu even niet. Probeer het straks nog eens.';
    }
    if (alive) { go.textContent = label; go.disabled = !ta.value.trim(); }
  });
  const wb = $('.in15-why .why-btn', root), wy = $('.in15-wy', root);
  wb.addEventListener('click', () => { wy.hidden = !wy.hidden; wb.setAttribute('aria-expanded', String(!wy.hidden)); });
  if (ws.om) { ta.value = ws.stem || ''; go.disabled = !ta.value.trim(); toonUitkomst(ws.stem || '', ws.om, ws.stap); }
  else if (ws.klad) { ta.value = ws.klad; go.disabled = false; }
  vangOp(ctx, ta, v => { if (ws.om && ws.stem === v) return false; ws.klad = v; });
  teken();
};

/* ---------- dag 17: je bent uitgenodigd (geheime afspraken met jezelf in je echte agenda) ---------- */
ENG.uitnodiging = (root, ctx) => {
  const DAYS17 = [
    { id: '24', d: '20261224', top: 'dec', n: '24', s: 'Kerstavond', avond: true },
    { id: '25', d: '20261225', top: 'dec', n: '25', s: 'Eerste kerstdag' },
    { id: '26', d: '20261226', top: 'dec', n: '26', s: 'Tweede kerstdag' },
    { id: '31', d: '20261231', top: 'dec', n: '31', s: 'Oudjaar', avond: true },
    { id: '1', d: '20270101', top: 'jan', n: '1', s: 'Nieuwjaar' }
  ];
  const ICON = {
    mensen: '<svg viewBox="0 0 44 44" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"><circle cx="15" cy="15" r="5"/><circle cx="29" cy="15" r="5"/><circle cx="22" cy="11" r="4"/><path d="M6 34c1-7 5-10 9-10s7 2 8 5M38 34c-1-7-5-10-9-10s-7 2-8 5"/></svg>',
    regelen: '<svg viewBox="0 0 44 44" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"><path d="M8 22h24v6a8 8 0 0 1-8 8h-8a8 8 0 0 1-8-8z"/><path d="M32 24h6M16 16c0-3 3-3 3-6M22 16c0-3 3-3 3-6"/></svg>',
    zitten: '<svg viewBox="0 0 44 44" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"><circle cx="22" cy="24" r="11"/><circle cx="22" cy="24" r="6"/><path d="M5 12v24M5 12c0 4 2 6 2 6M5 12c0 4-2 6-2 6M39 12v24M39 12c-2 2-2 8 0 10"/></svg>'
  };
  const MOODS = {
    mensen: { t: 'Als het vol wordt met mensen', s: 'Praten, knuffelen, gezellig doen. Je batterij loopt leeg.', kort: 'als het druk wordt met mensen',
      avond: [['19:40', 'als iedereen binnen is'], ['22:10', 'als de gesprekken rondjes gaan draaien']], dag: [['14:10', 'na de eerste koffie met visite'], ['17:40', 'vlak voor de tweede ronde']] },
    regelen: { t: 'Als jij alles regelt', s: 'Jij houdt alle ballen hoog. Niemand ziet het, jij voelt het.', kort: 'tussen het regelen door',
      avond: [['17:15', 'voordat de gasten komen'], ['21:30', 'als de afwas begint']], dag: [['11:45', 'voordat het koken begint'], ['19:15', 'na het hoofdgerecht']] },
    zitten: { t: 'Als je lang aan tafel zit', s: 'Gang na gang. Je lijf wil bewegen, jij blijft zitten.', kort: 'tussen de gangen door',
      avond: [['20:30', 'tussen hoofdgerecht en toetje'], ['22:45', 'als de koffie komt']], dag: [['15:10', 'na de lunch'], ['19:50', 'tussen hoofdgerecht en toetje']] }
  };
  const MI = p => '<svg viewBox="0 0 34 34" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round">' + p + '</svg>';
  const MASKS = [
    ['Oven checken', MI('<rect x="5" y="6" width="24" height="23" rx="2"/><rect x="9" y="13" width="16" height="12" rx="1"/><circle cx="10" cy="9.5" r="1"/><circle cx="14" cy="9.5" r="1"/>')],
    ['Iets uit de auto pakken', MI('<path d="M5 22l3-8h18l3 8v4H5z"/><circle cx="10" cy="26" r="2.5"/><circle cx="24" cy="26" r="2.5"/><path d="M11 14l2-4h8l2 4"/>')],
    ['Hond uitlaten', MI('<path d="M9 13c0-3 2-5 5-5l3 3h5l3-2v6c0 6-4 10-9 10s-7-4-7-8"/><path d="M12 18h.01M19 18h.01"/><path d="M27 9c3 0 4 3 4 6"/>')],
    ['Kliko buiten zetten', MI('<path d="M8 10h18l-2 18H10z"/><path d="M6 10h22M13 6h8"/><circle cx="11" cy="29" r="1.5"/>')],
    ['Telefoon aan de lader', MI('<rect x="10" y="4" width="14" height="26" rx="3"/><path d="M17 12l-3 5h6l-3 5"/>')],
    ['Even bij de paarden kijken', MI('<path d="M10 30V18c0-6 4-11 10-12l2 3 4 2-1 4-4-1-3 4v12"/><path d="M20 10h.01"/>')]
  ];
  const ECHT = [
    'Ga naar buiten. Kijk omhoog. Adem drie keer uit alsof je een kaarsje uitblaast. Je hoeft niets.',
    'Zoek een plek waar niemand praat. Zet je voeten plat op de grond en tel tien keer uitademen.',
    'Drink een glas water. Langzaam. Alsof het het lekkerste is van de hele dag.',
    'Leg een hand op je buik. Vraag jezelf: wat heb ik nu nodig? Doe daar het kleinste stukje van.',
    'Laat je schouders zakken. En nog wat verder. Blijf zo staan tot je zin hebt om terug te gaan.',
    'Kijk naar vijf dingen om je heen die je mooi vindt. Alleen maar kijken.'
  ];
  if (!state.uitnodiging || typeof state.uitnodiging !== 'object') state.uitnodiging = { days: [], mood: null, masks: [], tijden: {}, sent: false };
  const U = state.uitnodiging;
  ['days', 'masks'].forEach(k => { if (!Array.isArray(U[k])) U[k] = []; });
  if (!U.tijden || typeof U.tijden !== 'object') U.tijden = {};
  const st = { days: new Set(U.days), mood: U.mood, masks: new Set(U.masks) };
  let alive = true; const timers = [];
  ctx.onClose(() => { alive = false; timers.forEach(clearTimeout); });
  const wait = ms => new Promise(r => timers.push(setTimeout(r, ms)));
  const A = (el, kf, o) => el.animate(kf, Object.assign({ fill: 'forwards', easing: 'cubic-bezier(.4,0,.2,1)' }, o)).finished;
  const opened = !!state.done[ctx.day];

  root.innerHTML =
    '<div class="u17">' +
    '<section class="u17-hero"' + (opened ? ' hidden' : '') + '>' +
      '<p class="u17-post">Er is post</p><p class="u17-postsub">en hij is voor jou.</p>' +
      '<button class="u17-env" type="button" aria-label="Open de envelop">' +
        '<span class="u17-glow"></span>' +
        '<img class="u17-back" src="' + PK + 'back.webp" alt="">' +
        '<span class="u17-mini"><span>Je bent uitgenodigd</span></span>' +
        '<img class="u17-pocket" src="' + PK + 'pocket.webp" alt="">' +
        '<img class="u17-closed" src="' + PK + 'closed.webp" alt="Verzegelde envelop">' +
        '<span class="u17-seal"><img src="' + PK + 'seal.webp" alt=""></span>' +
        '<span class="u17-flash"></span><span class="u17-fx"></span>' +
      '</button>' +
      '<p class="u17-tap">Tik op het zegel</p>' +
    '</section>' +
    '<article class="u17-inv' + (opened ? ' show' : '') + '" aria-live="polite">' +
      '<svg class="u17-orn" viewBox="0 0 120 18" fill="none" stroke="currentColor" stroke-width="1"><path d="M2 9h44M74 9h44"/><path d="M60 2l7 7-7 7-7-7z"/><circle cx="50" cy="9" r="1.6" fill="currentColor"/><circle cx="70" cy="9" r="1.6" fill="currentColor"/></svg>' +
      '<h2 class="u17-h1">Je bent uitgenodigd</h2>' +
      '<p class="u17-to">voor iets wat je met kerst bijna nooit krijgt</p>' +
      '<dl>' +
        '<div><dt>Wat</dt><dd>Zeven minuten waarin niemand iets van je wil</dd></div>' +
        '<div><dt>Wanneer</dt><dd class="u17-ddw">Midden in de feestdagen, precies als je het nodig hebt</dd></div>' +
        '<div><dt>Waar</dt><dd>Buiten, in een lege kamer, of gewoon op de wc</dd></div>' +
        '<div><dt>Dekmantel</dt><dd class="u17-ddm">Die kies je zo zelf</dd></div>' +
        '<div><dt>Dresscode</dt><dd>Wat je nu aan hebt. Sloffen mogen</dd></div>' +
      '</dl>' +
      '<p class="u17-rsvp">Je hoeft niets mee te nemen. Alleen jezelf.</p>' +
      '<p class="u17-sig">Tot dan</p>' +
    '</article>' +
    '<div class="u17-rest"' + (opened ? '' : ' hidden') + '>' +
    '<section class="u17-why">' +
      '<span class="u17-eye">Waarom je deze krijgt</span>' +
      '<h3 class="u17-h2">De feestdagen zijn voor samen. Deze is voor jou.</h3>' +
      '<p>In de keuken. Aan tafel. Bij de cadeaus, de schoonfamilie, de afwas. Je bent er voor iedereen, vier dagen lang.</p>' +
      '<p>En dan zit je op tweede kerstdag ineens op de bank en ben je op. Niet omdat het niet gezellig was. Omdat er geen enkel moment was om bij te tanken.</p>' +
      '<div class="u17-clocks" aria-hidden="true">' +
        '<figure class="u17-fast"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="44" fill="#1a0b2e" stroke="#D4AF6A" stroke-width="2"/><line class="u17-hand" x1="50" y1="50" x2="50" y2="16" stroke="#F5EEDF" stroke-width="3" stroke-linecap="round"/><circle cx="50" cy="50" r="3" fill="#EBCF92"/></svg><figcaption>Vier uur aan tafel</figcaption></figure>' +
        '<figure class="u17-slow"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="44" fill="#1a0b2e" stroke="#D4AF6A" stroke-width="2"/><line class="u17-hand" x1="50" y1="50" x2="50" y2="16" stroke="#F5EEDF" stroke-width="3" stroke-linecap="round"/><circle cx="50" cy="50" r="3" fill="#EBCF92"/></svg><figcaption>Zeven minuten voor jezelf</figcaption></figure>' +
      '</div>' +
      '<p class="u17-bigq">Tijd is niet alleen hoeveel. Het is ook hoe het voelt.</p>' +
      '<p>Vier uur aan tafel kunnen voorbij vliegen zonder dat je er echt bij was. Zeven minuten voor jezelf, buiten of op een stille plek, kunnen voelen als een hele middag. Dat is Timebending: niet méér tijd, wel tijd die van jou is.</p>' +
      '<p>Daarom dit cadeau. Kleine geheime deurtjes in je feestdagen. Ze staan in je echte agenda, met een onschuldige naam. Niemand vraagt waar je heen gaat. Jij weet het wel.</p>' +
      '<button class="u17-studyb" type="button" aria-expanded="false">Wat zegt onderzoek?</button>' +
      '<div class="u17-study" hidden>Onderzoekers zetten 22 studies naast elkaar over pauzes van tien minuten of korter. Zulke minipauzes gaven mensen meer energie en maakten ze minder moe. Het werkt vooral als je de pauze ook echt neemt. Met kerst schiet dat er meestal bij in, en daarom staat hij nu al in je agenda.</div>' +
    '</section>' +
    '<section class="u17-make">' +
      '<span class="u17-eye">Jouw geheime deurtjes</span>' +
      '<h3 class="u17-h2">Vul je uitnodiging in</h3>' +
      '<p class="u17-lead">Drie keer tikken, en je uitnodiging vult zich vanzelf.</p>' +
      '<p class="u17-q">Welke dagen zit het huis vol?</p>' +
      '<div class="u17-sheets">' + DAYS17.map((d, i) => '<button class="u17-sheet" type="button" style="--r:' + [-3, 2, -1, 3, -2][i] + 'deg" data-d="' + d.id + '" aria-pressed="' + st.days.has(d.id) + '" aria-label="' + d.s + '"><b>' + d.top + '</b><span>' + d.n + '</span><small>' + d.s + '</small></button>').join('') + '</div>' +
      '<p class="u17-q">Wanneer heb jij een deurtje nodig?</p>' +
      '<div class="u17-moods">' + Object.entries(MOODS).map(([k, m]) => '<button class="u17-mood" type="button" data-k="' + k + '" aria-pressed="' + (st.mood === k) + '">' + ICON[k] + '<div><b>' + m.t + '</b><span>' + m.s + '</span></div></button>').join('') + '</div>' +
      '<p class="u17-q">Kies je dekmantel</p>' +
      '<div class="u17-masks">' + MASKS.map(([t, ic], i) => '<button class="u17-mask" type="button" data-m="' + i + '" aria-pressed="' + st.masks.has(i) + '">' + ic + esc(t) + '</button>').join('') + '</div>' +
      '<div class="u17-preview">' +
        '<div class="u17-ticket"><p class="u17-tl">Jouw uitnodiging</p><p class="u17-tw">Kies je dagen</p><p class="u17-tm">en je dekmantel</p></div>' +
        '<button class="btn big u17-send" type="button" disabled>Stuur de uitnodiging naar jezelf</button>' +
        '<p class="u17-note">Kies eerst een dag, een moment en een dekmantel.</p>' +
        '<details class="u17-list" hidden><summary class="u17-sum">Bekijk je afspraken</summary><div class="u17-rows"></div></details>' +
      '</div>' +
      '<div class="u17-sent' + (U.sent ? ' show' : '') + '">' +
        '<div class="u17-sentenv" aria-hidden="true"><img src="' + PK + 'closed.webp" alt=""><img class="u17-ss" src="' + PK + 'seal.webp" alt=""></div>' +
        '<p>Verstuurd. Niemand weet het.</p><small>Op de dag zelf trilt je telefoon. Dan weet je hoe laat het is.</small>' +
      '</div>' +
    '</section>' +
    '<p class="u17-slot">Je hoeft niet te verdwijnen om even bij jezelf te zijn. Zeven minuten is genoeg.</p>' +
    '</div></div>';

  const q = s => $(s, root), inv = q('.u17-inv'), rest = q('.u17-rest'), hero = q('.u17-hero');

  /* de envelop */
  const env = q('.u17-env');
  let busy = false;
  env.addEventListener('click', async () => {
    if (busy || opened) return; busy = true;
    const e = s => $(s, env), seal = e('.u17-seal');
    q('.u17-tap').style.visibility = 'hidden';
    seal.style.animation = 'none';
    if (!reduce) {
      await A(seal, [{ transform: 'translate(-50%,-50%) scale(1)' }, { transform: 'translate(-50%,-50%) scale(1.14)' }], { duration: 320 });
      A(seal, [{ transform: 'translate(-50%,-50%) scale(1.14)', opacity: 1 }, { transform: 'translate(-50%,-50%) scale(1.25)', opacity: 0 }], { duration: 600 });
      for (let i = 0; i < 26; i++) {
        const d = h('i'), a = Math.random() * 6.28, r = 50 + Math.random() * 110, z = 2 + Math.random() * 4;
        d.style.cssText = 'width:' + z + 'px;height:' + z + 'px;background:' + (i % 3 ? '#d9b56f' : '#fff4dc');
        e('.u17-fx').appendChild(d);
        A(d, [{ transform: 'translate(0,0)', opacity: 1 }, { transform: 'translate(' + Math.cos(a) * r + 'px,' + (Math.sin(a) * r - 30) + 'px) scale(.2)', opacity: 0 }], { duration: 1100 + Math.random() * 700, easing: 'cubic-bezier(.1,.6,.3,1)' }).then(() => d.remove());
      }
      await wait(380);
      A(e('.u17-flash'), [{ opacity: 0, transform: 'scale(.3)' }, { opacity: 1, transform: 'scale(1)', offset: .45 }, { opacity: 0, transform: 'scale(1.3)' }], { duration: 1200 });
      await wait(420);
      A(e('.u17-closed'), [{ opacity: 1 }, { opacity: 0 }], { duration: 450 });
      [e('.u17-back'), e('.u17-pocket')].forEach(el => A(el, [{ opacity: 0 }, { opacity: 1 }], { duration: 450 }));
      await wait(500);
      e('.u17-mini').style.opacity = 1;
      await A(e('.u17-mini'), [{ transform: 'translateY(0)' }, { transform: 'translateY(-78%) rotate(-1.5deg)' }], { duration: 1300, easing: 'cubic-bezier(.2,.8,.2,1)' });
      await wait(500);
      await A(hero, [{ opacity: 1 }, { opacity: 0 }], { duration: 450 });
    }
    if (!alive) return;
    hero.hidden = true; inv.classList.add('show'); rest.hidden = false;
    try { inv.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' }); } catch (e) { }
    ctx.finish('');
  });

  const sb = q('.u17-studyb'), sx = q('.u17-study');
  sb.addEventListener('click', () => { sx.hidden = !sx.hidden; sb.setAttribute('aria-expanded', String(!sx.hidden)); });

  /* invullen */
  const flash = el => { el.classList.add('hl'); timers.push(setTimeout(() => el.classList.remove('hl'), 700)); };
  const namen = l => l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' en ' + l[l.length - 1];
  let appts = [];
  function bouw() {
    const mk = [...st.masks].sort((a, b) => a - b); let n = 0; appts = [];
    DAYS17.filter(d => st.days.has(d.id)).forEach(d => MOODS[st.mood][d.avond ? 'avond' : 'dag'].forEach(([t, w], j) => {
      const key = d.id + '-' + j;
      appts.push({ d, key, t: U.tijden[key] || t, w, mask: MASKS[mk[n % mk.length]][0], echt: ECHT[n % ECHT.length] }); n++;
    }));
    q('.u17-sum').textContent = 'Bekijk je ' + appts.length + ' afspraken en schuif de tijden';
    q('.u17-rows').innerHTML = appts.map((a, i) => '<div class="u17-row"><div><b>' + esc(a.mask) + '</b><small>' + a.d.s + ' · ' + a.w + '</small></div><input type="time" value="' + a.t + '" data-i="' + i + '" aria-label="Tijd"></div>').join('');
  }
  function update(what) {
    const days = DAYS17.filter(d => st.days.has(d.id)).map(d => d.s.toLowerCase());
    const m = st.mood ? MOODS[st.mood].kort : 'precies als je het nodig hebt';
    const ddw = q('.u17-ddw'), ddm = q('.u17-ddm');
    ddw.textContent = days.length ? namen(days).replace(/^./, c => c.toUpperCase()) + ', ' + m : 'Midden in de feestdagen, ' + m;
    const mk = [...st.masks].sort((a, b) => a - b).map(i => '“' + MASKS[i][0] + '”');
    ddm.textContent = mk.length ? namen(mk) : 'Die kies je zo zelf';
    q('.u17-tw').textContent = days.length || st.mood ? ddw.textContent : 'Kies je dagen';
    q('.u17-tm').textContent = mk.length ? 'vermomd als ' + namen(mk) : 'en je dekmantel';
    if (what) {
      flash(what === 'mask' ? ddm : ddw);
      const tk = q('.u17-ticket'); tk.classList.remove('pop'); void tk.offsetWidth; tk.classList.add('pop');
    }
    const ok = !!(st.days.size && st.mood && st.masks.size);
    q('.u17-send').disabled = !ok; q('.u17-note').hidden = ok; q('.u17-list').hidden = !ok;
    if (ok) bouw();
    U.days = [...st.days]; U.mood = st.mood; U.masks = [...st.masks]; bewaar();
  }
  q('.u17-sheets').addEventListener('click', e => { const b = e.target.closest('.u17-sheet'); if (!b) return; const id = b.dataset.d; st.days.has(id) ? st.days.delete(id) : st.days.add(id); b.setAttribute('aria-pressed', String(st.days.has(id))); update('when'); });
  q('.u17-moods').addEventListener('click', e => { const b = e.target.closest('.u17-mood'); if (!b) return; st.mood = b.dataset.k; $$('.u17-mood', root).forEach(o => o.setAttribute('aria-pressed', String(o === b))); update('when'); });
  q('.u17-masks').addEventListener('click', e => { const b = e.target.closest('.u17-mask'); if (!b) return; const i = +b.dataset.m; st.masks.has(i) ? st.masks.delete(i) : st.masks.add(i); b.setAttribute('aria-pressed', String(st.masks.has(i))); update('mask'); });
  q('.u17-rows').addEventListener('input', e => { const i = e.target.dataset.i; if (i == null || !appts[i]) return; appts[i].t = e.target.value; U.tijden[appts[i].key] = e.target.value; bewaar(); });

  /* naar je agenda */
  const ic = s => s.replace(/\\/g, '\\\\').replace(/,/g, '\\,').replace(/;/g, '\;').replace(/\n/g, '\\n');
  q('.u17-send').addEventListener('click', () => {
    if (!appts.length) return;
    const stamp = new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z';
    const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Meavia//Timebending adventkalender//NL', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'BEGIN:VTIMEZONE', 'TZID:Europe/Amsterdam', 'BEGIN:STANDARD', 'DTSTART:19701025T030000', 'RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU', 'TZOFFSETFROM:+0200', 'TZOFFSETTO:+0100', 'TZNAME:CET', 'END:STANDARD', 'BEGIN:DAYLIGHT', 'DTSTART:19700329T020000', 'RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU', 'TZOFFSETFROM:+0100', 'TZOFFSETTO:+0200', 'TZNAME:CEST', 'END:DAYLIGHT', 'END:VTIMEZONE'];
    appts.forEach((a, i) => {
      const [hh, mm] = (a.t || '12:00').split(':'); let em = +mm + 7, eh = +hh; if (em >= 60) { em -= 60; eh++; }
      L.push('BEGIN:VEVENT', 'UID:tb17-' + a.key + '-' + Date.now() + '-' + i + '@meavia.nu', 'DTSTAMP:' + stamp,
        'DTSTART;TZID=Europe/Amsterdam:' + a.d.d + 'T' + hh + mm + '00',
        'DTEND;TZID=Europe/Amsterdam:' + a.d.d + 'T' + String(eh).padStart(2, '0') + String(em).padStart(2, '0') + '00',
        'SUMMARY:' + ic(a.mask),
        'DESCRIPTION:' + ic('Je bent uitgenodigd. Zeven minuten waarin niemand iets van je wil.\n\n' + a.echt + '\n\nDaarna mag je weer terug.\n\nUit de Timebending® adventkalender'),
        'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + ic(a.mask), 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT');
    });
    L.push('END:VCALENDAR');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([L.join('\r\n')], { type: 'text/calendar;charset=utf-8' }));
    a.download = 'geheime-afspraken.ics';
    document.body.appendChild(a); a.click(); a.remove();
    U.sent = true; bewaar();
    const s = q('.u17-sent'); s.classList.remove('show'); void s.offsetWidth; s.classList.add('show');
    try { s.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' }); } catch (e) { }
  });

  update();
};

/* ---------- dag 18: welke sfeer breng jij mee? (jouw recept, het rimpeleffect) ---------- */
ENG.sfeer = (root, ctx) => {
  const M18 = '/adventkalender/media/dag18/';
  const S = ['Gala', 'Cocktail', 'Casual', 'Comfy', 'Foute kersttrui'];
  const KL = ['gala', 'cocktail', 'casual', 'comfy', 'kersttrui'], RT = [-4, 3, -2, 4, -6];
  if (!state.sfeer || typeof state.sfeer !== 'object') state.sfeer = { code: null, woorden: '', dag: ctx.day };
  const SF = state.sfeer;
  let alive = true; const timers = [], obs = [];
  ctx.onClose(() => { alive = false; timers.forEach(clearTimeout); obs.forEach(o => o.disconnect()); });
  const sc = ctx.sheet;
  const terug = $('.after', sc); if (terug) terug.hidden = false; /* onderaan altijd een weg terug naar de kalender */

  root.innerHTML =
    '<div class="s18">' +
    '<div class="s18-hero"><img src="' + M18 + 'jurk-kerst.jpg" alt="Een vrouw in een paarse pailletjurk doet een gouden armband om, met kerstlichtjes op de achtergrond" loading="eager"></div>' +
    '<h2 class="s18-t">Welke sfeer breng jij mee?</h2>' +
    '<p class="s18-hint' + (SF.code ? ' gone' : '') + '">Tik op jouw dresscode</p>' +
    '<div class="s18-pick' + (SF.code ? ' has' : '') + '" role="group" aria-label="Kies je dresscode">' +
      S.map((t, i) => '<button type="button" class="s18-tg' + (i === 4 ? ' fun' : '') + '" style="--r:' + RT[i] + 'deg" aria-pressed="' + (SF.code === t) + '" data-i="' + i + '"><span class="in"><span class="f fr">' + t + '</span><span class="f bk"><img src="' + M18 + 'k-' + KL[i] + '.webp" alt="' + t + '"></span></span></button>').join('') +
    '</div>' +
    '<button class="s18-cue" type="button"><span>Er zit meer achter</span><i aria-hidden="true"></i></button>' +
    '<section class="s18-rec">' +
      '<span class="s18-eye">Jouw recept</span>' +
      '<h3>De kracht van je recept</h3>' +
      '<p class="s18-lead">Een feestje laat ik zelden voorbijgaan. En een gala? Daar kom ik pas echt tot leven.</p>' +
      '<p>Kerst is voor mij het mooiste podium van het jaar. Ook als we gewoon thuis vieren, kleed ik me alsof de avond iets bijzonders verdient. Want dat doet hij.</p>' +
      '<p>Lange tijd was ik daarin de enige. Dat hield me nooit tegen. Inmiddels doet iedereen vol overgave mee.</p>' +
      '<p>En op tweede kerstdag? Dan mag de foute kersttrui aan. Ook dat is feest.</p>' +
      '<p class="s18-sig"><img src="' + M18 + 'handtekening-goud.png" alt="Kirsten"></p>' +
      '<span class="s18-rule"></span>' +
      '<p class="s18-big s18-gold">Wat jij erin stopt, komt eruit. Bij jou begint het. De rest beweegt vanzelf mee.</p>' +
      '<p class="s18-maat">Wat een ander doet, ligt buiten jouw handen. Wat jij erin stopt, ligt er middenin. Bevalt een uitkomst je niet? Kijk dan eerst naar je eigen ingrediënten. <em>Daar zit je invloed</em>, met kerst en op elke andere dag van het jaar.</p>' +
      '<p class="s18-maat">En wat je van een ander leert, is confectie. Een mooi begin, dat pas echt gaat zitten als jij het inneemt <em>op jouw maat</em>.</p>' +
    '</section>' +
    '<section class="s18-y27">' +
      '<span class="s18-eye">Jouw recept voor 2027</span>' +
      '<h3>Wat mag er in 2027 in beweging komen?</h3>' +
      '<p><span class="s18-lead">Met kerst zie je het al: één keuze van jou, en de hele avond kleurt mee.</span>Mensen reageren op wat je uitstraalt. Op wat je draagt, en net zo goed op hoe je binnenloopt of hoe je ergens zit. Dat werkt het hele jaar door, thuis en in je werk.</p>' +
      '<p>Schrijf op wat er bij je opkomt. Groot of klein, het mag allebei.</p>' +
      '<label for="s18-w">In 2027 mag in beweging komen…</label>' +
      '<textarea id="s18-w" maxlength="200"></textarea>' +
      '<button class="s18-btn" type="button" disabled>Laat je druppel vallen</button>' +
      '<div class="s18-card" aria-live="polite"><p class="k">In 2027 mag in beweging komen</p><p class="w"></p></div>' +
    '</section>' +
    '<details class="s18-why"><summary>Weetje…</summary><div>' +
      '<p>Sigal Barsade liet in 2002 zien dat de stemming van één persoon zich als een olievlek door een hele groep verspreidt. Ze gaf het een mooie naam: het rimpeleffect.</p>' +
      '<p>En die rimpeling reikt ver. James Fowler en Nicholas Christakis volgden twintig jaar lang ruim 4700 mensen. Wie gelukkiger werd, maakte niet alleen de eigen vrienden blijer. Het effect was te meten tot bij de vrienden van de vrienden van je vrienden.</p>' +
    '</div></details>' +
    '<div class="s18-pond" aria-hidden="true"><img src="' + M18 + 'rimpeling.jpg" alt=""><span class="tint"></span><canvas></canvas></div>' +
    '<p class="s18-slot s18-gold">Wees die druppel in het water en laat de rimpeling doorwerken.</p>' +
    '</div>';

  const q = s => $(s, root), pick = q('.s18-pick');

  /* vonkjes (vast in beeld, want het luikje scrolt zelf) */
  function sparks(el) {
    if (reduce || !alive) return;
    const r = el.getBoundingClientRect();
    for (let k = 0; k < 18; k++) {
      const d = document.createElement('i'); d.className = 's18-spark';
      d.style.left = (r.left + r.width / 2) + 'px'; d.style.top = (r.top + r.height / 2) + 'px';
      sc.appendChild(d);
      const a = Math.random() * 6.28, R = 40 + Math.random() * 70;
      d.animate([{ transform: 'translate(0,0)', opacity: 1 }, { transform: 'translate(' + Math.cos(a) * R + 'px,' + Math.sin(a) * R + 'px) scale(.2)', opacity: 0 }], { duration: 800 + Math.random() * 500, easing: 'cubic-bezier(.1,.6,.3,1)' }).onfinish = () => d.remove();
    }
  }

  /* de dresscode kiezen: het label draait om en toont het kledingstuk */
  pick.addEventListener('click', e => {
    const b = e.target.closest('.s18-tg'); if (!b) return;
    const i = +b.dataset.i;
    $$('.s18-tg', pick).forEach(o => o.setAttribute('aria-pressed', String(o === b)));
    pick.classList.add('has'); q('.s18-hint').classList.add('gone');
    sparks(b);
    SF.code = S[i]; SF.dag = ctx.day; bewaar();
    ctx.finish('');
  });

  /* labels passend maken, ook bij grote tekst op de telefoon */
  function fitTags() {
    $$('.s18-tg .fr', pick).forEach(f => {
      f.style.fontSize = ''; let fs = parseFloat(getComputedStyle(f).fontSize), n = 0;
      const max = f.clientWidth - 12, txt = f.textContent, t = document.createElement('span');
      t.style.cssText = 'position:absolute;visibility:hidden;white-space:nowrap;font:inherit'; f.appendChild(t);
      const word = () => Math.max(...txt.split(' ').map(w => { t.textContent = w; return t.offsetWidth; }));
      while (word() > max && n++ < 30) { fs -= .5; f.style.fontSize = fs + 'px'; }
      t.remove();
    });
  }
  fitTags(); timers.push(setTimeout(fitTags, 400));
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (alive) fitTags(); });

  q('.s18-cue').addEventListener('click', () => { try { q('.s18-rec').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' }); } catch (e) { } });

  /* jouw woorden voor 2027: stil bewaard voor het kompas op 24 december */
  const ta = q('#s18-w'), btn = q('.s18-btn'), card = q('.s18-card');
  const toonKaart = v => { $('.w', card).textContent = v; card.classList.remove('on'); void card.offsetWidth; card.classList.add('on'); };
  if (SF.woorden) { ta.value = SF.woorden; btn.disabled = false; toonKaart(SF.woorden); }
  ta.addEventListener('input', () => { btn.disabled = !ta.value.trim(); });
  vangOp(ctx, ta, v => { if (SF.woorden === v) return false; SF.woorden = v; SF.dag = ctx.day; });
  btn.addEventListener('click', () => {
    const v = ta.value.trim(); if (!v) return;
    SF.woorden = v; SF.dag = ctx.day; bewaar();
    toonKaart(v); sparks(card);
    if (!state.done[ctx.day]) ctx.finish('');
  });

  /* weetje: tekst opent onder de knop, de knop blijft staan */
  const wd = q('.s18-why'), sm = $('summary', wd); let y0 = 0;
  const mark = () => { y0 = sm.getBoundingClientRect().top; };
  sm.addEventListener('pointerdown', mark); sm.addEventListener('click', mark);
  wd.addEventListener('toggle', () => {
    if (!wd.open) return;
    requestAnimationFrame(() => {
      const d = sm.getBoundingClientRect().top - y0; if (Math.abs(d) > 2) sc.scrollTop += d;
      const t = sm.getBoundingClientRect().top; if (t < 0 || t > innerHeight * .6) sm.scrollIntoView({ block: 'start' });
    });
  });

  /* tekst komt rustig in beeld */
  if ('IntersectionObserver' in window && !reduce) {
    const rvs = $$('.s18-rec p,.s18-rec h3,.s18-rule,.s18-y27 > p', root);
    rvs.forEach(e => e.classList.add('rv'));
    const ro = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('vis'); ro.unobserve(e.target); } }), { threshold: .15 });
    rvs.forEach(e => ro.observe(e)); obs.push(ro);
  }

  /* de druppel valt in het water zodra de vijver in beeld komt */
  const pond = q('.s18-pond'), cv = $('canvas', pond);
  function ripple() {
    pond.classList.add('open');
    if (reduce) return;
    timers.push(setTimeout(() => {
      if (!alive) return;
      const W = pond.getBoundingClientRect().width, H = W * 563 / 1000, dpr = devicePixelRatio || 1;
      cv.width = W * dpr; cv.height = H * dpr;
      const c = cv.getContext('2d'); c.scale(dpr, dpr);
      const cx = W * .498, cy = H * .52; let t0 = null;
      function f(ts) {
        if (!alive) return;
        if (!t0) t0 = ts; const t = (ts - t0) / 1000; c.clearRect(0, 0, W, H);
        if (t < .7) { const y = -10 + (cy + 10) * (t / .7) ** 2; c.fillStyle = '#EBCF92'; c.beginPath(); c.ellipse(cx, y, 4, 6, 0, 0, 7); c.fill(); }
        else {
          const k = t - .7;
          for (let n = 0; n < 4; n++) {
            const rr = (k - n * .35) * 90; if (rr <= 0) continue;
            const a = Math.max(0, 1 - rr / (W * .55));
            c.strokeStyle = 'rgba(235,207,146,' + a + ')'; c.lineWidth = 1.4; c.beginPath(); c.ellipse(cx, cy, rr, rr * .34, 0, 0, 7); c.stroke();
          }
        }
        if (t < 4.2) requestAnimationFrame(f);
      }
      requestAnimationFrame(f);
    }, 450));
  }
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { io.disconnect(); ripple(); } }, { threshold: .6 });
    io.observe(q('.s18-slot')); obs.push(io);
  } else ripple();
};

ENG.timer = (root, ctx) => {
  const D = ctx.data, T = D.secs;
  root.innerHTML = '<div class="dial">' + ringSvg + '<div class="dialtxt">' + mmss(T) + '</div></div><button class="btn big" type="button">Start</button><button class="linklike" type="button" hidden>Voor de demo: sla de tijd over</button>';
  const bar = $('.bar', root), tx = $('.dialtxt', root), btn = $('.btn', root), skip = $('.linklike', root);
  bar.style.strokeDasharray = CIRC; bar.style.strokeDashoffset = CIRC;
  let t0 = 0, raf = 0, running = false, offset = 0;
  function tick(now) {
    if (!running) return;
    const el = (now - t0) / 1000 + offset, p = Math.min(1, el / T);
    bar.style.strokeDashoffset = CIRC * (1 - p); tx.textContent = mmss(T - el);
    if (p >= 1) { running = false; tx.textContent = 'Klaar'; btn.hidden = true; skip.hidden = true; ctx.finish(D.end); return; }
    raf = requestAnimationFrame(tick);
  }
  btn.addEventListener('click', () => { running = true; t0 = performance.now(); btn.hidden = true; skip.hidden = false; raf = requestAnimationFrame(tick); });
  skip.addEventListener('click', () => { offset = T; });
  ctx.onClose(() => { running = false; cancelAnimationFrame(raf); });
};

ENG.rad = (root, ctx) => {
  const shorten = s => s.length > 11 ? s.slice(0, 10).trim() + '…' : s;
  /* Label op het rad: korte woorden op één regel, langere over twee regels. */
  const cut = (t, n) => (n = n + 2, t.length > n) ? t.slice(0, n - 1).trim() + '…' : t;
  function labLines(t) {
    t = t.trim(); if (t.length <= 13) return [t];
    const w = t.split(/\s+/); let a = '', i = 0;
    while (i < w.length && (a + ' ' + w[i]).trim().length <= Math.ceil(t.length / 2) + 2) { a = (a + ' ' + w[i]).trim(); i++; }
    if (!a) { a = w[0]; i = 1; }
    const b = w.slice(i).join(' ');
    return b ? [cut(a, 14), cut(b, 14)] : [cut(a, 14)];
  }
  function tspans(t, x) {
    const L = labLines(t);
    if (L.length === 1) return esc(L[0]);
    return '<tspan x="' + x + '" dy="-5">' + esc(L[0]) + '</tspan><tspan x="' + x + '" dy="11">' + esc(L[1]) + '</tspan>';
  }
  let WORDS = Array.isArray(state.droomwoorden) && state.droomwoorden.length ? state.droomwoorden.slice() : DROOMWOORDEN.slice();
  let lastIdx = null, lastVraag = null;

  root.innerHTML =
    '<div class="dr">' +
    '<p class="ls-over"><span>✦</span>Van droom naar nu<span>✦</span></p>' +
    '<h2 class="ls-title dr-title">Durf groot te dromen.<br><i>Maar je start ligt in het nu.</i></h2>' +
    '<div class="dr-liv">' +
    '<p class="dr-kern">Je hoeft niet te wachten tot je droom compleet is. Het gevoel mag je nu al voelen.</p>' +
    '<p class="dr-instr">Op het rad staan voorbeelden van dromen. Zet er gerust je eigen dromen op. Draai daarna en voel welk gevoel achter het woord zit.</p>' +
    '</div>' +
    '<div class="wheelbox">' +
    '<div class="dr-burst" aria-hidden="true"></div><div class="dr-glow" aria-hidden="true"></div>' +
    '<div class="pointer" aria-hidden="true"></div><div class="wheelwrap" id="dr-wrap"></div>' +
    '</div>' +
    '<button class="btn big" type="button" id="dr-spin">Draai</button>' +
    '<button class="dr-edittoggle" type="button" id="dr-edittoggle">✎ Zet je eigen dromen op het rad</button>' +
    '<div class="dr-editor" id="dr-editor">' +
    '<p class="dr-edithint">Dit zijn ideeën om te beginnen. Haal weg wat niet bij jou past en zet erin wat jij bij jezelf ontdekte. Het rad is van jou.</p>' +
    '<div id="dr-wlist"></div>' +
    '<button class="linklike dr-addbtn" type="button" id="dr-addbtn">+ Voeg een droom toe</button>' +
    '</div>' +
    '<div class="res dr-res" aria-live="polite"></div>' +
    '<div class="dr-onder" hidden>' +
    '<p class="dr-olab">Wat je vaak denkt</p>' +
    '<p class="dr-q">“Eerst maar eens de kinderen groot, dan kijk ik weer naar mezelf.”</p>' +
    '<p class="dr-q">“Zodra het hier rustiger wordt, pak ik mijn droom weer op.”</p>' +
    '<p class="dr-q">“Ik loop mezelf voorbij.”</p>' +
    '<p class="dr-oans">Je hoeft niet te wachten tot je droom compleet is.</p>' +
    '<button class="linklike dr-dag2" type="button">Kijk dag 2 nog eens terug</button>' +
    '</div>' +
    '</div>';
  const terug2 = root.querySelector('.dr-dag2');
  if (terug2) terug2.addEventListener('click', () => { closeSheet('door'); setTimeout(() => { const door = $('.box[data-day="2"]', grid); if (door) openDay(2, door); }, 750); });

  const wrap = $('#dr-wrap', root), wlist = $('#dr-wlist', root), res = $('.dr-res', root);
  const editor = $('#dr-editor', root), edittoggle = $('#dr-edittoggle', root);
  const medbox = $('.wheelbox', root);

  function saveWords() { state.droomwoorden = WORDS.slice(); bewaar(); }

  function renderList() {
    wlist.innerHTML = '';
    WORDS.forEach((w, i) => {
      const row = h('div', 'dr-wrow');
      row.innerHTML = '<input type="text" value="' + esc(w) + '" placeholder="Jouw droom">' +
        '<button type="button" aria-label="Verwijder">×</button>';
      const inp = $('input', row), rm = $('button', row);
      inp.addEventListener('input', () => { WORDS[i] = inp.value; saveWords(); buildWheel(); });
      rm.addEventListener('click', () => { WORDS.splice(i, 1); saveWords(); renderList(); buildWheel(); });
      wlist.appendChild(row);
    });
  }

  function buildWheel() {
    const active = WORDS.map((w, i) => ({ w, i })).filter(x => x.w.trim());
    const N = Math.max(active.length, 1);
    let fills = '', lines = '', labels = '';
    if (N === 1) {
      labels = '<text class="wlab" x="0" y="-90" text-anchor="middle">' + esc(shorten((active[0] && active[0].w.trim()) || 'Jouw droom')) + '</text>';
    } else {
      const step = 360 / N, R = 120;
      for (let k = 0; k < N; k++) {
        const a1 = (-90 + k * step) * Math.PI / 180, a2 = (-90 + (k + 1) * step) * Math.PI / 180;
        const mid = -90 + (k + 0.5) * step, fl = mid > 90 && mid < 270;
        fills += '<path d="M0 0 L' + (R * Math.cos(a1)).toFixed(1) + ' ' + (R * Math.sin(a1)).toFixed(1) +
          ' A' + R + ' ' + R + ' 0 0 1 ' + (R * Math.cos(a2)).toFixed(1) + ' ' + (R * Math.sin(a2)).toFixed(1) +
          ' Z" fill="url(#' + (k % 2 ? 'drGoldB' : 'drGoldA') + ')"/>';
        lines += '<line x1="0" y1="0" x2="' + (R * Math.cos(a1)).toFixed(1) + '" y2="' + (R * Math.sin(a1)).toFixed(1) + '" stroke="rgba(58,30,82,.4)" stroke-width="1"/>';
        const label = active[k] ? (active[k].w.trim() || 'Jouw droom') : 'Jouw droom';
        const lx = fl ? -76 : 76;
        labels += '<text class="wlab' + (labLines(label).length > 1 ? ' two' : '') + '" transform="rotate(' + (fl ? mid + 180 : mid) + ')" x="' + lx + '" y="4" text-anchor="middle">' + tspans(label, lx) + '</text>';
      }
    }
    wrap.innerHTML =
      '<svg viewBox="-135 -135 270 270" aria-hidden="true">' +
      '<defs>' +
      '<radialGradient id="drGoldA" cx="35%" cy="30%" r="85%"><stop offset="0%" stop-color="#fdf3dc"/><stop offset="60%" stop-color="#EBCF92"/><stop offset="100%" stop-color="#c79f57"/></radialGradient>' +
      '<radialGradient id="drGoldB" cx="35%" cy="30%" r="85%"><stop offset="0%" stop-color="#f6e3b3"/><stop offset="60%" stop-color="#D4AF6A"/><stop offset="100%" stop-color="#a9803f"/></radialGradient>' +
      '<radialGradient id="drCap" cx="35%" cy="30%" r="70%"><stop offset="0%" stop-color="#fdf1d4"/><stop offset="45%" stop-color="#EBCF92"/><stop offset="75%" stop-color="#D4AF6A"/><stop offset="100%" stop-color="#8a6a2f"/></radialGradient>' +
      '<linearGradient id="drRimgold" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#fdf1d4"/><stop offset="30%" stop-color="#D4AF6A"/><stop offset="55%" stop-color="#8a6a2f"/><stop offset="80%" stop-color="#EBCF92"/><stop offset="100%" stop-color="#9c7a3e"/></linearGradient>' +
      '<radialGradient id="drInnershade" cx="50%" cy="50%" r="50%"><stop offset="78%" stop-color="#000" stop-opacity="0"/><stop offset="100%" stop-color="#000" stop-opacity=".45"/></radialGradient>' +
      '</defs>' +
      '<circle r="134" fill="none" stroke="url(#drRimgold)" stroke-width="6"/>' +
      '<circle r="129" fill="none" stroke="rgba(0,0,0,.35)" stroke-width="1.5"/>' +
      '<circle r="126" fill="url(#drGoldA)"/>' +
      fills + lines + labels +
      '<circle r="126" fill="url(#drInnershade)"/>' +
      '<circle r="127.5" fill="none" stroke="rgba(235,207,146,.5)" stroke-width="1"/>' +
      '<g><circle r="23" fill="url(#drCap)" stroke="#8a6a2f" stroke-width="1"/><circle r="23" fill="none" stroke="rgba(255,255,255,.5)" stroke-width="1" cx="-2" cy="-2" opacity=".6"/></g>' +
      '</svg>';
    wrap.__active = active;
  }

  function vraag(woord) {
    let i = Math.floor(Math.random() * DROOMVRAGEN.length);
    if (DROOMVRAGEN.length > 1 && i === lastVraag) i = (i + 1) % DROOMVRAGEN.length;
    lastVraag = i;
    return DROOMVRAGEN[i](woord);
  }

  edittoggle.addEventListener('click', () => {
    const open = editor.classList.toggle('open');
    edittoggle.textContent = open ? 'Klaar, terug naar het rad' : '✎ Zet je eigen dromen op het rad';
  });
  $('#dr-addbtn', root).addEventListener('click', () => {
    WORDS.push(''); saveWords(); renderList(); buildWheel();
    const last = wlist.lastElementChild; if (last) $('input', last).focus();
  });

  let cum = 0, spinning = false;
  $('#dr-spin', root).addEventListener('click', () => {
    const active = wrap.__active || [];
    const N = active.length;
    if (!N) { toast('Zet eerst een droom op het rad.'); return; }
    if (spinning) return; spinning = true; res.classList.remove('show');
    const step = 360 / Math.max(N, 1);
    let k;
    do { k = Math.floor(Math.random() * N); } while (N > 1 && k === lastIdx);
    lastIdx = k;
    const jit = (Math.random() - 0.5) * (step * 0.6);
    const mid = N === 1 ? -90 : -90 + (k + 0.5) * step + jit;
    const delta = (((-90 - mid - cum) % 360) + 360) % 360;
    cum += 360 * 4 + delta;
    wrap.style.transform = 'rotate(' + cum + 'deg)';
    setTimeout(() => {
      spinning = false;
      const spinBtn = $('#dr-spin', root); spinBtn.textContent = 'Draai nog eens';
      const woord = (active[k] && active[k].w.trim()) || 'Jouw droom';
      state.droomwoord = woord; bewaar();
      res.innerHTML = '<p class="dr-rlab">' + esc(woord) + '</p>' +
        '<p class="dr-rtxt">' + vraag(woord) + '</p>' +
        '<p class="dr-rnotelab">Schrijf je antwoord op — we bewaren hem voor je. Op 24 december krijg je hem terug.</p>' +
        '<textarea class="dr-rnote" placeholder="Schrijf het voor jezelf op...">' + esc(state.droomnote || '') + '</textarea>';
      res.classList.add('show');
      const onder = $('.dr-onder', root); if (onder) onder.hidden = false;
      const ta = $('.dr-rnote', res);
      ta.addEventListener('input', () => { state.droomnote = ta.value; bewaar(); });
      sparkle(medbox);
      ctx.finish('Dit gevoel is van jou. Je hoeft er niet op te wachten.');
    }, reduce ? 50 : 3600);
  });

  renderList(); buildWheel();
};

ENG.recept = (root, ctx) => {
  root.innerHTML = '<p class="glab">Het moment</p><div class="chips" data-g="m"></div><p class="glab">Het ingrediënt</p><div class="chips" data-g="i"></div><button class="btn big" type="button" disabled>Bak het</button><div class="out"></div>';
  let m = null, ing = null;
  const btn = $('.btn', root), out = $('.out', root);
  function chips(sel, list, set) {
    const box = $(sel, root);
    list.forEach(t => {
      const c = h('button', 'chip', esc(t)); c.type = 'button'; c.setAttribute('aria-pressed', 'false');
      c.addEventListener('click', () => { $$('.chip', box).forEach(x => x.setAttribute('aria-pressed', 'false')); c.setAttribute('aria-pressed', 'true'); set(t); btn.disabled = !(m && ing); });
      box.appendChild(c);
    });
  }
  chips('[data-g=m]', MOMENTEN, t => m = t);
  chips('[data-g=i]', Object.keys(INGR), t => ing = t);
  btn.addEventListener('click', () => {
    state.recipe = ing;
    out.innerHTML = '<div class="recipe"><p class="rt">Recept: ' + esc(m) + '</p><ul><li>2 dl ' + esc(ing.toLowerCase()) + '</li><li>1 snufje humor</li><li>Een flinke lepel eigen tempo</li></ul><p>Roer niet te veel. Bak op eigen temperatuur tot het goudbruin is.</p><p class="rr">' + esc(INGR[ing]) + '</p></div>';
    ctx.finish('Probeer dit moment deze week met één ander ingrediënt.');
  });
};

ENG.teller = (root, ctx) => {
  root.innerHTML = '<button class="tap" type="button"><b>0</b>nog even</button><p class="whisper" aria-live="polite">Nog geen nog even. Dat komt wel.</p><button class="btn ghost big" type="button">Klaar voor vandaag</button>';
  const tap = $('.tap', root), b = $('b', root), wh = $('.whisper', root);
  let n = 0;
  tap.addEventListener('click', () => {
    n++; b.textContent = n; state.nog = n;
    wh.textContent = n <= 3 ? 'Prima, dat gaat nog.' : n <= 7 ? 'Je dag loopt vol met nog evens.' : 'Dit is een marathon van nog evens.';
  });
  $('.btn', root).addEventListener('click', () => {
    state.nog = n;
    ctx.finish(n === 0 ? 'Nul keer nog even. Dat is verdacht goed.' : 'Vandaag zei je ' + n + ' keer nog even. Elke keer duurde het langer dan even.');
  });
};

/* ---------- dag 10: het wiel (Wheel of Life / Wheel of Business) ----------
   De echte tools uit /public draaien in het luikje. Niets wordt automatisch verstuurd:
   alleen als de koper zelf op "Stuur naar Kirsten" klikt. Zodra ze bij "Mijn wiel" zijn,
   rolt hun eigen wiel vanzelf over het scherm. */
ENG.wiel = (root, ctx) => {
  root.innerHTML =
    '<div class="wl-intro">' +
      '<p>Stel je voor dat je leven een wiel is.</p>' +
      '<p>Hoe ronder het wiel, hoe zachter het rolt. Hoe groter, hoe verder één omwenteling je brengt.</p>' +
      '<div class="wl-demo"><svg viewBox="0 0 340 230" aria-label="Een rond wiel rolt soepel en ver, een wiel met een deuk hobbelt en blijft achter"></svg></div>' +
      '<p>Sommige mensen duwen hun hele leven een wiel met een deuk. Ze werken harder en komen nauwelijks vooruit. Anderen lijken amper moeite te doen en komen overal.</p>' +
      '<p class="wl-sterk">Het verschil zit niet in hoe hard je duwt. Het zit in je wiel.</p>' +
      '<p>Hoe ziet jouw wiel er vandaag uit? Misschien rolt het al zachter dan je denkt.</p>' +
    '</div>' +
    '<p class="wl-kies-t">Welk wiel wil je laten draaien?</p>' +
    '<div class="wl-kies" role="group" aria-label="Kies je wiel">' +
      '<button type="button" data-w="life"><b>Wheel of Life</b><span>je leven</span></button>' +
      '<button type="button" data-w="business"><b>Wheel of Business</b><span>je onderneming</span></button>' +
    '</div>' +
    '<div class="wl-rol" hidden><svg viewBox="0 0 340 250" aria-label="Jouw wiel rolt"></svg><p class="wl-rol-t"></p></div>' +
    '<div class="wl-frame" hidden><iframe title="Jouw wiel" loading="lazy"></iframe></div>' +
    '<p class="wl-prive">Wat je invult, blijft van jou. Wil je dat ik meekijk? Klik dan op "Stuur naar Kirsten".</p>';

  const fr = $('.wl-frame', root), ifr = $('iframe', root), rol = $('.wl-rol', root), svg = $('svg', rol), rolT = $('.wl-rol-t', rol);
  let timer = null, lastPhase = 0, lastKey = '', anim = null;

  const kies = w => {
    $$('.wl-kies button', root).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.w === w)));
    state.wiel = Object.assign({}, state.wiel || {}, { soort: w }); bewaar();
    fr.hidden = false; rol.hidden = true; lastPhase = 0; lastKey = '';
    ifr.style.height = '900px';
    ifr.src = '/wheel-of-' + w + '.html?kalender=1';
  };
  $$('.wl-kies button', root).forEach(b => b.addEventListener('click', () => kies(b.dataset.w)));

  const vorm = (sc, n, rot, kleur) => {
    let p = '', sp = '';
    for (let i = 0; i < n; i++) {
      const t = rot - Math.PI / 2 + i * 2 * Math.PI / n, r = sc[i] * 4.4;
      const x = (Math.cos(t) * r).toFixed(1), y = (Math.sin(t) * r).toFixed(1);
      p += x + ',' + y + ' ';
      sp += '<line x1="0" y1="0" x2="' + x + '" y2="' + y + '" stroke="' + kleur + '" stroke-width=".7" opacity=".55"/>';
    }
    return '<polygon points="' + p + '" fill="' + kleur + '22" stroke="' + kleur + '" stroke-width="1.8" stroke-linejoin="round"/>' + sp + '<circle r="3.2" fill="' + kleur + '"/>';
  };
  const straal = (sc, n, t) => {
    const k = (((t % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) / (2 * Math.PI) * n, i = Math.floor(k) % n, f = k - Math.floor(k);
    return (sc[i] * (1 - f) + sc[(i + 1) % n] * f) * 4.4;
  };
  const rolAf = (banen) => {
    cancelAnimationFrame(anim);
    const lijnen = banen.map((b, j) => {
      const y = 112 + j * 120;
      return '<text x="6" y="' + (y - 92) + '" font-size="12" fill="#e9cf96">' + b.naam + '</text><line x1="0" y1="' + y + '" x2="340" y2="' + y + '" stroke="rgba(212,175,106,.35)"/>';
    }).join('');
    svg.setAttribute('viewBox', '0 0 340 ' + (banen.length * 120 + 10));
    svg.innerHTML = lijnen + banen.map((b, j) => '<g id="wl-g' + j + '"></g>').join('');
    const gem = sc => sc.reduce((a, b) => a + b, 0) / sc.length;
    const deuk = sc => Math.max(...sc) - Math.min(...sc);
    banen.forEach(b => { b.ver = 300 * Math.min(1, gem(b.sc) / 10) * (1 - Math.min(.55, deuk(b.sc) / 14)); b.ver = Math.max(60, b.ver); });
    let t0 = null;
    const stap = ts => {
      if (!t0) t0 = ts;
      const e = (ts - t0) / 1000;
      let bezig = false;
      banen.forEach((b, j) => {
        const g = $('#wl-g' + j, svg); if (!g) return;
        const dx = reduce ? b.ver : Math.min(b.ver, e * 70);
        if (dx < b.ver) bezig = true;
        const x = 40 + dx, rot = dx / 30, n = b.sc.length;
        const r = straal(b.sc, n, Math.PI - rot);
        g.setAttribute('transform', 'translate(' + x.toFixed(1) + ',' + (112 + j * 120 - r).toFixed(1) + ')');
        g.innerHTML = vorm(b.sc, n, rot, b.kleur);
      });
      if (bezig) anim = requestAnimationFrame(stap);
    };
    anim = requestAnimationFrame(stap);
  };

  const demoSvg = $('.wl-demo svg', root);
  let demoAnim = null, demoTimer = null;
  const demo = () => {
    const banen = [
      { naam: 'Rond wiel', kleur: '#d4af6a', sc: [8, 8, 7, 8, 8, 7, 8, 8], ver: 270, sp: 80 },
      { naam: 'Wiel met een deuk', kleur: '#d4af6a', sc: [8, 3, 7, 8, 4, 8, 7, 6], ver: 150, sp: 44 }
    ];
    demoSvg.innerHTML = banen.map((b, j) => '<text x="6" y="' + (20 + j * 115) + '" font-size="12" fill="#e9cf96">' + b.naam + '</text><line x1="0" y1="' + (105 + j * 115) + '" x2="340" y2="' + (105 + j * 115) + '" stroke="rgba(212,175,106,.35)"/><g class="wl-dg' + j + '"></g>').join('');
    const zet = dxs => banen.forEach((b, j) => {
      const g = $('.wl-dg' + j, demoSvg), dx = dxs[j], x = 38 + dx, rot = dx / 30;
      const r = straal(b.sc, b.sc.length, Math.PI - rot);
      g.setAttribute('transform', 'translate(' + x.toFixed(1) + ',' + (105 + j * 115 - r).toFixed(1) + ')');
      g.innerHTML = vorm(b.sc, b.sc.length, rot, b.kleur);
    });
    if (reduce) { zet(banen.map(b => b.ver)); return; }
    let t0 = null;
    const stap = ts => {
      if (!t0) t0 = ts;
      const e = (ts - t0) / 1000;
      zet(banen.map(b => Math.min(b.ver, e * b.sp)));
      if (banen.some(b => e * b.sp < b.ver)) demoAnim = requestAnimationFrame(stap);
      else demoTimer = setTimeout(demo, 1800);
    };
    demoAnim = requestAnimationFrame(stap);
  };
  let demoWacht = setInterval(() => {
    const sh = ctx.sheet, r = demoSvg.getBoundingClientRect();
    const bezig = sh && (sh.classList.contains('unwrapping') || !sh.classList.contains('show'));
    if (bezig || r.bottom < 0 || r.top > innerHeight) return;
    clearInterval(demoWacht); demoWacht = null;
    demoTimer = setTimeout(demo, 400);
  }, 150);

  const kijk = () => {
    let w, doc;
    try { w = ifr.contentWindow; doc = ifr.contentDocument; } catch (e) { return; }
    if (!w || !doc || !doc.body || !w.AREAS) return;
    const hoog = doc.documentElement.scrollHeight;
    if (hoog && Math.abs(parseInt(ifr.style.height, 10) - hoog) > 4) ifr.style.height = hoog + 'px';
    const act = doc.querySelector('.phase.active');
    const fase = act ? parseInt(act.id.replace('phase', ''), 10) : 0;
    if (fase !== lastPhase) {
      if (lastPhase) { try { fr.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' }); } catch (e) { } }
      lastPhase = fase;
    }
    if (fase !== 3) { rol.hidden = true; lastKey = ''; return; }
    const A = w.AREAS, s1 = w.s1 || {}, act1 = w.s1Active || {}, s2 = w.s2 || {};
    const heeftEB = A.some(a => act1[a.key]);
    const heeftP = !!w.pendelDone && A.some(a => s2[a.key] !== null && s2[a.key] !== undefined);
    if (!heeftEB && !heeftP) { rol.hidden = true; return; }
    const banen = [];
    if (heeftEB) banen.push({ naam: 'Je eerste blik', kleur: '#d4af6a', sc: A.map(a => +s1[a.key] || 1) });
    if (heeftP) banen.push({ naam: 'Je afstemming', kleur: '#b48ee8', sc: A.map(a => (s2[a.key] == null ? 5 : +s2[a.key]) || 1) });
    const key = JSON.stringify(banen.map(b => b.sc));
    if (key === lastKey) return;
    lastKey = key;
    const soort = state.wiel && state.wiel.soort;
    if (soort) {
      state.wiel[soort] = {
        namen: A.map(a => a.name || a.key),
        s1: heeftEB ? A.map(a => act1[a.key] ? +s1[a.key] : null) : null,
        s2: heeftP ? A.map(a => s2[a.key] == null ? null : +s2[a.key]) : null,
        dag: ctx.day
      };
      state.wiel.laatst = soort; bewaar();
    }
    rol.hidden = false;
    rolT.textContent = banen.length > 1 ? 'Rollen ze even ver? Daar zit je antwoord.' : 'Zo rolt jouw wiel.';
    rolAf(banen);
    if (!state.done[ctx.day]) ctx.finish('');
    try { rol.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' }); } catch (e) { }
  };
  const herstel = () => {
    try {
      const w = ifr.contentWindow, soort = state.wiel && state.wiel.soort, sv = soort && state.wiel[soort];
      if (!w || !w.AREAS || !sv) return;
      w.AREAS.forEach((a, i) => {
        if (sv.s1 && sv.s1[i] != null) { w.s1[a.key] = sv.s1[i]; w.s1Active[a.key] = true; }
        if (sv.s2 && sv.s2[i] != null) w.s2[a.key] = sv.s2[i];
      });
      if (sv.s2) w.pendelDone = true;
      if (w.renderSliders) w.renderSliders();
      if (w.drawWheel) w.drawWheel('wc1', w.s1, null);
    } catch (e) { }
  };
  ifr.addEventListener('load', () => { herstel(); clearInterval(timer); timer = setInterval(kijk, 600); kijk(); });
  ctx.onClose(() => { clearInterval(timer); cancelAnimationFrame(anim); cancelAnimationFrame(demoAnim); clearTimeout(demoTimer); clearInterval(demoWacht); });
  if (state.wiel && state.wiel.soort) kies(state.wiel.soort);
};

/* ---------- hoe wil jij dat 2027 voelt (zeven stoffen in beweging) ----------
   Per stof: video en stilstaand beeld in /adventkalender/media/stof/, de tekst eronder, en de afspeelsnelheid. */
const STOFFEN = [
  { k: 'voile', naam: 'Voile', tekst: 'Voile is zo licht dat een zuchtje wind er al beweging in brengt. Het licht schijnt erdoorheen en waar twee laagjes over elkaar vallen, wordt de kleur net iets dieper. Zelfs in een volle plooi houdt voile iets luchtigs. Alsof er tussen de laagjes nog een beetje wind is blijven hangen.' },
  { k: 'satijn', naam: 'Satijn', tekst: 'Satijn valt soepel en heeft een glans die met de stof meereist. Til een plooi een klein stukje op en het licht glijdt van de ene kant naar de andere. Een eenvoudig lint krijgt zo al iets feestelijks. Dat is het mooie van satijn: de glans zit er al in. Eén kleine beweging haalt hem tevoorschijn.' },
  { k: 'tule', naam: 'Tule', tekst: 'Eén laagje tule is zo fijn dat je er haast doorheen kijkt: een netje van piepkleine gaatjes, licht als een ademtocht. Leg er een tweede laagje op, en nog één, en nog één. Dan ontstaat er een rok die uit zichzelf rechtop staat. Hetzelfde fijne netje, en nu met stevigheid.' },
  { k: 'pailletten', naam: 'Pailletten', tekst: 'Pailletten kunnen niet stilzitten. Bij de kleinste beweging vangt elk plaatje het licht en kaatst het terug. Het twinkelt, springt en speelt. De schittering blijft ook niet op de stof: kleine lichtjes spelen over de muur, het plafond en de mensen eromheen.' },
  { k: 'fluweel', naam: 'Fluweel', tekst: 'Dik fluweel heeft iets koninklijks. Het valt in rijke, zware plooien en is tegelijk zo zacht dat je er haast vanzelf met je hand overheen strijkt. Onder je vingers verandert de kleur van licht naar diepdonker. Alsof er in die ene stof nog een tweede kleur verborgen zit.' },
  { k: 'linnen', naam: 'Linnen', tekst: 'Bij linnen kun je de draadjes volgen. Hier is er eentje wat dikker, daar loopt er een klein bobbeltje door de stof. En dan die kreukels. Een opgestroopte mouw, een middag in de zon, een lange rit naar huis. Linnen draagt de dag met zich mee en wordt daar alleen maar mooier van. Alsof het gaandeweg steeds meer eigen wordt.' },
  { k: 'zijde', naam: 'Zijde', tekst: 'Sommige jurken hoor je al voordat je ze ziet. Zijde ritselt bij elke stap. De rok staat in volle plooien en vangt het licht. Ga je er een avond in zitten, dan komen er ook kreukels in. En juist op het scherpe randje van zo’n kreuk verschijnt soms het mooiste streepje licht.' }
];
const stofUrl = (k, ext) => '/adventkalender/media/stof/' + k + '.' + ext;
ENG.beweging = (root, ctx) => {
  const saved = state.beweging && state.beweging.stof && STOFFEN.some(s => s.k === state.beweging.stof) ? state.beweging : null;
  if (!saved) state.beweging = null;
  let cur = saved ? STOFFEN.findIndex(s => s.k === saved.stof) : 0;
  root.innerHTML =
    '<img class="bw-kop" src="/adventkalender/media/stoffen-kop.jpg" alt="" aria-hidden="true">' +
    '<h2 class="sheet-title">Jouw droomanker</h2>' +
    '<p class="bw-vr">Hoe wil jij dat 2027 voelt?</p>' +
    '<p class="sheet-intro">Denk nog eens aan je droom uit de visualisatie van dag 2. Kijk nog even terug, of doe hem nog een keer.</p>' +
    '<p class="sheet-intro">Bekijk de zeven stoffen. Welke stof heeft iets waarvan jij in 2027 meer zou willen? Kies er één.</p>' +
    '<div class="bw-at">' +
      '<div class="bw-car" aria-label="Stoffen, veeg opzij" tabindex="0"></div>' +
      '<div class="bw-nav"><button class="bw-prev" type="button" aria-label="Vorige stof">&larr;</button><span class="bw-dots"></span><button class="bw-next" type="button" aria-label="Volgende stof">&rarr;</button></div>' +
      '<div class="bw-uitleg"><p class="bw-naam"></p><p class="bw-tekst"></p><button class="bw-kies" type="button">Deze kies ik</button></div>' +
    '</div>' +
    '<div class="bw-na" hidden>' +
      '<div class="bw-still"><img alt=""><span></span></div>' +
      '<p class="bw-vraag">Wat heeft deze stof in zich waarvan jij in 2027 meer wilt ervaren?</p>' +
      '<textarea class="bw-ta" rows="3" maxlength="300" aria-label="Wat heeft deze stof in zich waarvan jij in 2027 meer wilt ervaren?"></textarea>' +
      '<button class="btn big bw-save" type="button">Bewaar bij je kompas</button>' +
      '<p class="bw-note">Je woorden komen terug in je kompas op 24 december. Je kunt ook later nog een andere stof kiezen.</p>' +
      '<button class="btn ghost big bw-done" type="button">Terug naar de kalender</button>' +
    '</div>';
  const car = $('.bw-car', root), kies = $('.bw-kies', root), na = $('.bw-na', root), ta = $('.bw-ta', root), dots = $('.bw-dots', root);
  if (saved && saved.woorden) ta.value = saved.woorden;
  STOFFEN.forEach((s, i) => {
    const c = h('button', 'bw-card'); c.type = 'button'; c.setAttribute('aria-label', s.naam);
    c.innerHTML = '<video muted playsinline loop preload="metadata" disablepictureinpicture poster="' + stofUrl(s.k, 'jpg') + '" src="' + stofUrl(s.k, 'mp4') + '"></video><span class="bw-ctag">Jouw keuze</span><span class="bw-cn"></span>';
    $('.bw-cn', c).textContent = s.naam;
    c.addEventListener('click', () => naar(i));
    car.appendChild(c); dots.appendChild(h('i'));
  });
  const cards = [...car.children];
  function naar(i, snel) {
    i = Math.max(0, Math.min(cards.length - 1, i));
    const r = car.getBoundingClientRect(), cr = cards[i].getBoundingClientRect();
    car.scrollBy({ left: (cr.left + cr.width / 2) - (r.left + r.width / 2), behavior: snel || reduce ? 'auto' : 'smooth' });
  }
  $('.bw-prev', root).addEventListener('click', () => naar(cur - 1));
  $('.bw-next', root).addEventListener('click', () => naar(cur + 1));
  car.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') naar(cur - 1); if (e.key === 'ArrowRight') naar(cur + 1); });
  function markeer() {
    cards.forEach((c, i) => { c.classList.toggle('mid', i === cur); c.classList.toggle('gek', !!state.beweging && state.beweging.stof === STOFFEN[i].k); });
    [...dots.children].forEach((d, i) => d.classList.toggle('on', i === cur));
    const gekozen = !!state.beweging && state.beweging.stof === STOFFEN[cur].k;
    kies.textContent = gekozen ? 'Gekozen' : state.beweging ? 'Kies ' + STOFFEN[cur].naam.toLowerCase() + ' in plaats daarvan' : 'Deze kies ik';
    kies.classList.toggle('klaar', gekozen);
  }
  let raf = 0, alive = true;
  function vorm() {
    raf = 0; if (!alive) return;
    const r = car.getBoundingClientRect(), mid = r.left + r.width / 2; let best = cur, bd = 1e9;
    cards.forEach((c, i) => {
      const cr = c.getBoundingClientRect(), d = (cr.left + cr.width / 2 - mid) / (c.offsetWidth + 14);
      const ad = Math.abs(d), a = Math.min(ad, 1), dc = Math.max(-1.4, Math.min(1.4, d));
      c.style.transform = reduce ? '' : 'scale(' + (1 - a * 0.13).toFixed(3) + ') rotateY(' + (-dc * 7).toFixed(1) + 'deg)';
      c.style.opacity = (1 - a * 0.35).toFixed(2);
      const v = $('video', c);
      if (ad < 1.6) { if (v.paused) { const p = v.play(); if (p && p.catch) p.catch(() => { }); } } else if (!v.paused) v.pause();
      if (ad < bd) { bd = ad; best = i; }
    });
    if (best !== cur || !$('.bw-naam', root).textContent) { cur = best; $('.bw-naam', root).textContent = STOFFEN[cur].naam; $('.bw-tekst', root).textContent = STOFFEN[cur].tekst; }
    markeer();
  }
  const opnieuw = () => { if (!raf) raf = requestAnimationFrame(vorm); };
  car.addEventListener('scroll', opnieuw, { passive: true });
  addEventListener('resize', opnieuw);
  function toonNa(scroll) {
    const s = STOFFEN.find(x => x.k === state.beweging.stof);
    $('.bw-still img', root).src = stofUrl(s.k, 'jpg'); $('.bw-still span', root).textContent = s.naam;
    na.hidden = false;
    if (scroll) { try { na.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' }); } catch (e) { } }
  }
  kies.addEventListener('click', () => {
    if (state.beweging && state.beweging.stof === STOFFEN[cur].k) return;
    state.beweging = { stof: STOFFEN[cur].k, woorden: (state.beweging && state.beweging.woorden) || ta.value.trim(), dag: ctx.day };
    bewaar(); markeer(); toonNa(true);
  });
  ta.addEventListener('input', () => { if (state.beweging) { state.beweging.woorden = ta.value.trim(); bewaar(); } });
  $('.bw-save', root).addEventListener('click', () => {
    const w = ta.value.trim();
    if (!w) { toast('Schrijf eerst je woorden op.'); ta.focus(); return; }
    state.beweging.woorden = w; bewaar(); ctx.finish(''); toast('Bewaard bij je kompas.');
  });
  $('.bw-done', root).addEventListener('click', closeSheet);
  ctx.onClose(() => {
    alive = false; removeEventListener('resize', opnieuw);
    cards.forEach(c => { try { $('video', c).pause(); } catch (e) { } });
    if (state.beweging && ta.value.trim()) state.beweging.woorden = ta.value.trim(); bewaar();
  });
  if (state.beweging) toonNa(false);
  requestAnimationFrame(() => { naar(cur, true); vorm(); });
  setTimeout(vorm, 400);
};

ENG.doe = (root, ctx) => {
  root.innerHTML = '<button class="btn big" type="button">Gedaan</button>';
  $('.btn', root).addEventListener('click', e => { e.target.disabled = true; e.target.textContent = 'Gedaan'; ctx.finish(ctx.data.end); });
};

ENG.kies = (root, ctx) => {
  root.innerHTML = '<div class="opts"></div>';
  const box = $('.opts', root);
  ctx.data.opts.forEach((o, i) => {
    const b = h('button', 'opt', esc(o[0])); b.type = 'button'; b.setAttribute('aria-pressed', 'false');
    b.addEventListener('click', () => {
      $$('.opt', box).forEach(x => x.setAttribute('aria-pressed', 'false')); b.setAttribute('aria-pressed', 'true');
      if (/brein/i.test(DAYS[ctx.day].title)) state.brein = i; else state.weer = i;
      ctx.finish(o[1]);
    });
    box.appendChild(b);
  });
};

ENG.luister = (root, ctx) => {
  const D = ctx.data;
  let bars = ''; for (let i = 0; i < 28; i++) bars += '<span style="--i:' + i + '"></span>';
  root.innerHTML = '<div class="wave" aria-hidden="true">' + bars + '</div><p class="script">' + esc(D.script) + '</p><button class="btn big" type="button">Afspelen</button><button class="linklike" type="button" hidden>Ik heb het gelezen</button><p class="whisper" aria-live="polite"></p>';
  const wave = $('.wave', root), btn = $('.btn', root), alt = $('.linklike', root), wh = $('.whisper', root);
  let done = false;
  function end() { if (done) return; done = true; wave.classList.remove('on'); btn.disabled = true; alt.hidden = true; ctx.finish(D.end); }
  btn.addEventListener('click', () => {
    alt.hidden = false;
    if (!('speechSynthesis' in window)) { wh.textContent = 'Dit toestel heeft geen voorleesstem. Lees de tekst zelf hardop.'; return; }
    try {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(D.script); u.lang = 'nl-NL'; u.rate = 0.85;
      u.onstart = () => { wave.classList.add('on'); wh.textContent = ''; };
      u.onend = end; u.onerror = () => { wave.classList.remove('on'); wh.textContent = 'De voorleesstem werkt hier niet. Lees de tekst zelf hardop.'; };
      speechSynthesis.speak(u);
      setTimeout(() => { if (!wave.classList.contains('on') && !done) wh.textContent = 'Hoor je niets? Lees de tekst dan zelf hardop.'; }, 2000);
    } catch (e) { wh.textContent = 'De voorleesstem werkt hier niet. Lees de tekst zelf hardop.'; }
  });
  alt.addEventListener('click', end);
  ctx.onClose(() => { try { speechSynthesis.cancel(); } catch (e) { } });
};

ENG.les = (root, ctx) => {
  const YT_ID = 'En3JN18aH0s';
  const BLOG_URL = 'https://meavia.nu/sta-jezelf-toe-om-weer-te-dromen'; /* TODO: vervang door de echte link zodra de blog live staat */
  root.innerHTML =
    '<div class="ls">' +
    '<div class="ls-hero ls-r1"><h3 class="ls-title">Sta jezelf toe om weer te dromen</h3></div>' +
    '<div class="ls-liv ls-intro ls-r2"><p class="ls-body">Zoveel van ons dragen oude overtuigingen met zich mee, vaak al vanuit onze jeugd, die ons wegleiden van onze verlangens en onze grote dromen. Overtuigingen die ons vertellen wat we zouden moeten doen, wat van ons verwacht wordt, wat de logische volgende stap is.</p><p class="ls-body">Maar wat als je jezelf nu, heel even, toestemming geeft om dat los te laten? Deze korte, geleide visualisatie neemt je mee om te voelen, niet te bedenken, maar echt te ervaren, waar jij nu, op dit moment, naar verlangt. Zonder dat het meteen ergens aan hoeft te voldoen.</p></div>' +
    '<div class="ls-kicker ls-r3"><p class="ls-over"><span>✦</span>Een geleide visualisatie<span>✦</span></p></div>' +
    '<div class="ls-card ls-a ls-r3"><div class="ls-vid">' +
    '<img class="ls-video ls-poster" src="https://img.youtube.com/vi/' + YT_ID + '/hqdefault.jpg" alt="">' +
    '<button class="ls-play" type="button" aria-label="Video afspelen"><span class="ls-pring"></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5l12 7-12 7z"/></svg></button>' +
    '</div></div>' +
    '<div class="ls-div ls-r4"><i></i><b>✦</b><i></i></div>' +
    '<div class="ls-liv ls-r4"><p class="ls-livk">Kirsten vertelt</p><p class="ls-livb">Sta jezelf toe om weer te dromen.</p><p class="ls-body">Deze visualisatie nodigt je uit om je droom niet alleen te bedenken, maar haar ook echt te voelen. Dat voelen is wat haar activeert. Kun je die droom voelen alsof hij er al is, dan geeft dat je een ingang naar het nu: je hoeft niet te wachten tot het ooit gebeurt, je mag hem vandaag al laten leven.</p><a class="klink ls-more" href="' + BLOG_URL + '" target="_blank" rel="noopener">meer…</a></div>' +
    '</div>';
  const wrap = $('.ls', root), vid = $('.ls-vid', root), poster = $('.ls-poster', root), pb = $('.ls-play', root); let done = false; let player = null;
  setTimeout(() => sparkle($('.ls-hero', root)), reduce ? 0 : 500);

  function loadYT(cb) {
    if (window.YT && window.YT.Player) { cb(); return; }
    if (!window.__ytApiLoading) {
      window.__ytApiLoading = true;
      const tag = document.createElement('script'); tag.src = 'https://www.youtube.com/iframe_api';
      document.head.appendChild(tag);
    }
    const prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = function () { if (prev) prev(); cb(); };
  }

  pb.addEventListener('click', () => {
    pb.disabled = true;
    const holder = document.createElement('div'); holder.className = 'ls-ytwrap';
    poster.replaceWith(holder);
    wrap.classList.add('vplay');
    loadYT(() => {
      player = new YT.Player(holder, {
        videoId: YT_ID,
        playerVars: { rel: 0, modestbranding: 1, playsinline: 1, autoplay: 1 },
        events: {
          onStateChange: e => { if (e.data === 0 && !done) { done = true; ctx.finish(ctx.data.end); } }
        }
      });
    });
  });
  ctx.onClose(() => { try { if (player && player.stopVideo) player.stopVideo(); } catch (e) { } });
};

ENG.droom = (root, ctx) => {
  const FOTOS = [['rust', 'Rust'], ['licht', 'Licht'], ['thuis', 'Thuis'], ['magie', 'Magie'], ['liefde', 'Liefde'], ['nu', 'Nu']];
  let foto = 'rust', blob = null;
  root.innerHTML =
    '<div class="dr-form"><label for="dr-zin" class="glab">Waar verlang je naar?</label>' +
    '<textarea class="field dr-zin" id="dr-zin" rows="2" maxlength="90" autocomplete="off" placeholder="bijvoorbeeld: een ochtend waarin niets hoeft"></textarea>' +
    '<p class="glab dr-lab">Kies een achtergrond</p><div class="dr-fotos" role="group" aria-label="Achtergrond">' +
    FOTOS.map(f => '<button type="button" class="dr-foto' + (f[0] === foto ? ' on' : '') + '" data-f="' + f[0] + '" aria-label="' + f[1] + '" style="background-image:url(/adventkalender/k/' + f[0] + '.jpg)"></button>').join('') +
    '</div><button class="btn big dr-maak" type="button" disabled>Maak mijn droomkaart</button>' +
    '<p class="dr-note">Je zin blijft op jouw telefoon. Hij wordt nergens opgeslagen.</p></div>' +
    '<div class="dr-result" hidden><img class="dr-img" alt="Jouw droomkaart"><p class="dr-tip">Op je telefoon: houd je vinger op de kaart en kies Bewaar. Of gebruik de knop hieronder.</p>' +
    '<div class="sharebox"><button class="btn big dr-save" type="button">Bewaar als achtergrond</button><button class="btn ghost big dr-again" type="button">Anders maken</button></div></div>';
  const f = $('.dr-zin', root), mk2 = $('.dr-maak', root), form = $('.dr-form', root), res = $('.dr-result', root), img = $('.dr-img', root);
  f.addEventListener('input', () => { mk2.disabled = !f.value.trim(); });
  $$('.dr-foto', root).forEach(b => b.addEventListener('click', () => { foto = b.dataset.f; $$('.dr-foto', root).forEach(x => x.classList.toggle('on', x === b)); }));
  function wrap(c, text, maxW) {
    const words = text.split(/\s+/), lines = []; let cur = '';
    words.forEach(w => { const t = cur ? cur + ' ' + w : w; if (c.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t; });
    if (cur) lines.push(cur); return lines;
  }
  function draw(done) {
    const W = 1080, H = 1920, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const c = cv.getContext('2d'), im = new Image();
    im.onload = () => {
      const s = Math.max(W / im.width, H / im.height), w = im.width * s, h = im.height * s;
      c.drawImage(im, (W - w) / 2, (H - h) / 2, w, h);
      const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, 'rgba(14,5,22,.55)'); g.addColorStop(.45, 'rgba(14,5,22,.35)'); g.addColorStop(1, 'rgba(14,5,22,.8)');
      c.fillStyle = g; c.fillRect(0, 0, W, H);
      c.strokeStyle = 'rgba(241,227,189,.75)'; c.lineWidth = 3; c.strokeRect(56, 56, W - 112, H - 112);
      c.strokeStyle = 'rgba(241,227,189,.35)'; c.lineWidth = 1.5; c.strokeRect(74, 74, W - 148, H - 148);
      c.textAlign = 'center'; c.fillStyle = '#f1e3bd';
      c.font = '500 34px Inter, Arial, sans-serif'; if ('letterSpacing' in c) c.letterSpacing = '10px';
      c.fillText('MIJN DROOM', W / 2, 700);
      if ('letterSpacing' in c) c.letterSpacing = '0px';
      const txt = f.value.trim(); let fs = 84, lines;
      do { c.font = 'italic 500 ' + fs + 'px "Playfair Display", Georgia, serif'; lines = wrap(c, txt, W - 270); fs -= 4; } while ((lines.length > 5 || lines.some(l => c.measureText(l).width > W - 250)) && fs > 40);
      const lh = (fs + 4) * 1.3, y0 = 960 - (lines.length - 1) * lh / 2;
      c.fillStyle = '#fbf3de'; c.shadowColor = 'rgba(0,0,0,.55)'; c.shadowBlur = 24;
      lines.forEach((l, i) => c.fillText(l, W / 2, y0 + i * lh));
      c.shadowBlur = 0; c.fillStyle = '#d9b867'; c.fillRect(W / 2 - 40, y0 + (lines.length - 1) * lh + 90, 80, 3);
      c.fillStyle = 'rgba(241,227,189,.85)'; c.font = '500 28px Inter, Arial, sans-serif'; if ('letterSpacing' in c) c.letterSpacing = '8px';
      c.fillText('TIMEBENDING®', W / 2, H - 120);
      cv.toBlob(b => { blob = b; done(cv.toDataURL('image/png')); }, 'image/png');
    };
    im.onerror = () => { toast('De foto laadde niet. Probeer het nog eens.'); };
    im.src = '/adventkalender/k/' + foto + '.jpg';
  }
  mk2.addEventListener('click', () => {
    mk2.disabled = true;
    const go = () => draw(url => { img.src = url; form.hidden = true; res.hidden = false; ctx.finish(ctx.data.end); mk2.disabled = false; });
    if (document.fonts && document.fonts.load) document.fonts.load('italic 500 60px "Playfair Display"').then(go, go); else go();
  });
  $('.dr-again', root).addEventListener('click', () => { res.hidden = true; form.hidden = false; f.focus(); });
  $('.dr-save', root).addEventListener('click', () => {
    if (!blob) return;
    const file = new File([blob], 'droomkaart.png', { type: 'image/png' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) { navigator.share({ files: [file] }).catch(() => { }); return; }
    const u = URL.createObjectURL(blob), a = document.createElement('a'); a.href = u; a.download = 'droomkaart.png'; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(u), 4000); toast('Je droomkaart wordt bewaard.');
  });
};

ENG.galerij = (root, ctx) => {
  const KEY = GAL_KEY;
  const MAANDEN = ['Januari', 'Februari', 'Maart', 'April', 'Mei', 'Juni', 'Juli', 'Augustus', 'September', 'Oktober', 'November', 'December'];
  let S = { route: null, per: 1, items: {} };
  try { const o = JSON.parse(localStorage.getItem(KEY) || 'null'); if (o && typeof o === 'object') S = Object.assign(S, o); } catch (e) { }
  if (!S.items || typeof S.items !== 'object') S.items = {};
  /* oude voorbeeldfoto's uit de voorproef opruimen: eigen foto's van kopers blijven altijd staan */
  Object.keys(S.items).forEach(k => { const it = S.items[k]; if (it && typeof it.img === 'string' && /^(\/adventkalender\/)?k\//.test(it.img)) delete S.items[k]; });
  if (S.route === 'dec') S.route = 'jaar'; /* galerie is nu altijd heel 2026; december vullen ze later aan */
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); return true; } catch (e) { return false; } };
  const slots = () => S.route === 'dec'
    ? Array.from({ length: 24 }, (_, i) => ({ id: 'd' + (i + 1), label: (i + 1) + ' december', locked: (i + 1) > today }))
    : MAANDEN.flatMap((m, i) => {
      /* elke maand één foto; een tweede alleen bij de maanden waar ze er zelf een bij zet */
      const a = { id: 'm' + (i + 1) + 'a', label: m, locked: false }, b = { id: 'm' + (i + 1) + 'b', label: m, locked: false, extra: true };
      return (S.items[b.id] || twee === b.id) ? [a, b] : [a];
    });
  const filled = () => slots().filter(x => S.items[x.id]);
  const setBg = (el, img) => { el.style.backgroundImage = 'url(' + img + ')'; };
  const gl = () => { const n = h('div', 'gl'); root.innerHTML = ''; root.appendChild(n); return n; };
  let justHung = null, focusId = null, twee = null;
  /* Galerie met de voornaam van de koper (komt mee bij het inloggen). Jouw bouwversie: Galerie Kirsten. */
  const galNaam = () => { let n = ''; try { n = localStorage.getItem('ak_naam_v1') || ''; } catch (e) { } if (!n && preview) n = 'Kirsten'; return n ? 'Galerie ' + n : 'Jouw galerie'; };
  ctx.sheet.classList.add('gl-on');
  ctx.onClose(() => ctx.sheet.classList.remove('gl-on'));

  /* voorbeeldbeelden voor de intro */
  const SC = (id, a, b, c, body) => '<svg viewBox="0 0 220 330" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + a + '"/><stop offset=".55" stop-color="' + b + '"/><stop offset="1" stop-color="' + c + '"/></linearGradient></defs><rect width="220" height="330" fill="url(#' + id + ')"/>' + body + '</svg>';
  const SCENES = [
    SC('gs0', '#ffb98e', '#e0708f', '#3a1440', '<circle cx="110" cy="150" r="48" fill="#ffe6b8" opacity=".92"/><circle cx="110" cy="150" r="74" fill="#ffd9a0" opacity=".18"/><path d="M0 218 Q55 192 110 212 T220 206 V330 H0Z" fill="#2a0d2f"/>'),
    SC('gs1', '#5a2760', '#2c0f33', '#14061a', '<path d="M78 170h64v34a32 32 0 0 1-64 0z" fill="#f3dca0"/><path d="M142 178h14a12 12 0 0 1 0 24h-14" fill="none" stroke="#f3dca0" stroke-width="6"/><path d="M96 150c-8-14 8-20 0-34M114 152c-8-14 8-20 0-34M132 150c-8-14 8-20 0-34" fill="none" stroke="#fff3d4" stroke-width="3" stroke-linecap="round" opacity=".6"/><ellipse cx="110" cy="246" rx="62" ry="8" fill="#000" opacity=".25"/>'),
    SC('gs2', '#cfe9d6', '#5fa58c', '#16423f', '<circle cx="160" cy="92" r="26" fill="#fff6d8" opacity=".9"/><path d="M0 200Q60 150 120 190T220 170V330H0Z" fill="#2c7a68"/><path d="M0 250Q70 210 130 240T220 225V330H0Z" fill="#164a45"/><path d="M104 330Q112 270 140 240" fill="none" stroke="#f3dca0" stroke-width="10" opacity=".55"/>'),
    SC('gs3', '#2b2a6e', '#171548', '#0a0922', '<circle cx="150" cy="96" r="22" fill="#fff3d4"/><circle cx="160" cy="90" r="20" fill="#2b2a6e"/><g fill="#fff3d4"><circle cx="40" cy="60" r="1.8"/><circle cx="80" cy="110" r="1.4"/><circle cx="60" cy="170" r="1.6"/><circle cx="190" cy="170" r="1.5"/><circle cx="120" cy="50" r="1.6"/><circle cx="30" cy="130" r="1.2"/><circle cx="175" cy="40" r="1.3"/></g><path d="M0 250Q80 225 150 250T220 240V330H0Z" fill="#06051a"/>'),
    SC('gs4', '#6b2a4d', '#341033', '#14061a', '<circle cx="64" cy="150" r="64" fill="#ffd28a" opacity=".16"/><circle cx="156" cy="140" r="70" fill="#ffd28a" opacity=".14"/><path d="M60 178h8v50h-8zM152 168h8v60h-8z" fill="#f3dca0"/><path d="M64 150c-6 10 6 16 0 26M156 138c-6 10 6 16 0 26" fill="none" stroke="#ffd28a" stroke-width="5" stroke-linecap="round"/><rect x="0" y="238" width="220" height="92" fill="#240a28"/><ellipse cx="110" cy="252" rx="80" ry="9" fill="#f3dca0" opacity=".25"/>')
  ];
  const SAMPFOTO = ['rust', 'terug', 'los', 'thuis', 'vieren'];
  const SAMPLES = [
    ['Maart', 'De eerste ochtend zonder haast'], ['Mei', 'Thee, en niemand die iets van me wilde'],
    ['Juli', 'Een wandeling zonder telefoon'], ['Oktober', 'De stilte na een drukke week'], ['December', 'Iedereen aan één tafel']
  ];

  function card(o) {
    const has = !!(o.img || o.scene);
    return '<button type="button" class="gl-card' + (has ? ' on' : ' empty') + (o.locked ? ' lock' : '') + (o.drop ? ' drop' : '') + '" data-id="' + esc(o.id || '') + '">' +
      (o.scene ? '<span class="gl-scene">' + o.scene + '</span>' : '') + (o.img ? '<span class="gl-ph"></span>' : '') +
      '<span class="gl-shade"></span><i class="gc a"></i><i class="gc b"></i><i class="gc c"></i><i class="gc d"></i><i class="gl-orn"></i>' +
      (has ? '' : '<span class="gl-plus"><b>' + (o.locked ? '' : '+') + '</b></span>') +
      '<span class="gl-txt"><span class="gl-word">' + esc(o.label) + '</span>' +
      (o.line ? '<span class="gl-line">' + esc(o.line) + '</span>' : '') +
      (o.locked ? '<span class="gl-line">op zijn eigen dag</span>' : '') + '</span><i class="gl-shine"></i></button>';
  }
  const flowHtml = (cards, big, mini) => '<div class="gl-flow' + (big ? ' big' : '') + (mini ? ' mini' : '') + '"><div class="gl-track">' + cards.join('') + '</div></div>';

  /* de draaiende rij kaarten */
  function flow(box, o) {
    o = o || {};
    const tr = $('.gl-track', box), cs = $$('.gl-card', tr); let cur = -1, raf = 0, timer = 0;
    const mid = () => tr.scrollLeft + tr.clientWidth / 2;
    const idx = () => { const c = mid(); let b = 0, bd = 1e9; cs.forEach((el, i) => { const d = Math.abs(el.offsetLeft + el.offsetWidth / 2 - c); if (d < bd) { bd = d; b = i; } }); return b; };
    const paint = () => {
      raf = 0; const c = mid();
      cs.forEach(el => {
        const a = Math.max(-2.2, Math.min(2.2, (el.offsetLeft + el.offsetWidth / 2 - c) / (el.offsetWidth * .62))), ab = Math.min(1, Math.abs(a));
        el.style.transform = 'rotateY(' + (-a * 34).toFixed(1) + 'deg) scale(' + (1 - ab * .14).toFixed(3) + ')';
        el.style.opacity = (1 - ab * .38).toFixed(2); el.style.zIndex = String(20 - Math.round(Math.abs(a) * 4));
      });
      const i = idx(); if (i !== cur) { cur = i; if (o.onIndex) o.onIndex(i); }
    };
    const go = (i, smooth) => { const el = cs[i]; if (!el) return; tr.scrollTo({ left: el.offsetLeft + el.offsetWidth / 2 - tr.clientWidth / 2, behavior: (smooth && !reduce) ? 'smooth' : 'auto' }); };
    let rs = 0;
    const startAuto = () => { if (!timer) timer = setInterval(() => go((idx() + 1) % cs.length, true), o.auto); };
    const stop = () => { clearInterval(timer); timer = 0; clearTimeout(rs); if (o.keep && o.auto) rs = setTimeout(startAuto, 5000); };
    tr.addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(paint); }, { passive: true });
    ['pointerdown', 'touchstart', 'wheel', 'keydown'].forEach(ev => tr.addEventListener(ev, stop, { passive: true }));
    cs.forEach((el, i) => el.addEventListener('click', () => { if (i !== idx()) { stop(); go(i, true); } else if (o.onTap) o.onTap(i, el); }));
    ctx.onClose(() => { o.keep = false; stop(); clearTimeout(rs); });
    go(o.start || 0, false); paint();
    /* de expositie loopt altijd zelf door, ook als je even veegt: na 5 seconden loopt hij weer verder */
    if (o.auto && cs.length > 1 && (!reduce || o.keep)) setTimeout(startAuto, 1400);
    return { go, idx, stop };
  }

  function fit(file) {
    const draw = src => new Promise((res, rej) => {
      const im = new Image();
      im.onload = () => {
        try {
          const W = 640, H = 960, c = document.createElement('canvas'); c.width = W; c.height = H;
          const x = c.getContext('2d'), s = Math.max(W / im.width, H / im.height), w = im.width * s, hh = im.height * s;
          x.drawImage(im, (W - w) / 2, (H - hh) / 2, w, hh);
          res(c.toDataURL('image/jpeg', 0.78));
        } catch (e) { rej(e); }
      };
      im.onerror = rej; im.src = src;
    });
    return new Promise((res, rej) => {
      let u = '';
      try { u = URL.createObjectURL(file); } catch (e) { }
      const viaReader = () => { const r = new FileReader(); r.onload = () => draw(r.result).then(res, rej); r.onerror = rej; r.readAsDataURL(file); };
      if (!u) { viaReader(); return; }
      draw(u).then(d => { URL.revokeObjectURL(u); res(d); }, () => { try { URL.revokeObjectURL(u); } catch (e) { } viaReader(); });
    });
  }

  const KF = ['rust', 'terug', 'licht', 'thuis', 'liefde', 'verb', 'magie', 'los', 'ritme', 'blij', 'vieren', 'nu'];
  function storyHtml() {
    /* zo ziet een fotomap eruit: strak op elkaar, dubbele foto's, schermafbeeldingen en rommel. p = foto, d = bijna dezelfde, net anders genomen, s = schermafbeelding, g = close-up van niks. d is bijna dezelfde foto, net iets anders genomen */
    const MAP = [['p', 5, 't'], ['p', 5, ''], ['p', 2, 'w'], ['g'], ['s'], ['p', 0, ''], ['p', 9, 'b'], ['d', 9, ''], ['p', 3, ''], ['p', 4, 't'], ['p', 6, ''], ['g', 0, 'w'], ['s'], ['p', 1, ''], ['d', 1, ''], ['p', 7, 'w'], ['p', 10, ''], ['p', 11, 'b'], ['s', 0, 'w'], ['p', 8, ''], ['p', 2, ''], ['d', 2, ''], ['p', 0, 't'], ['g'], ['p', 5, ''], ['p', 3, 'w'], ['s'], ['p', 6, ''], ['d', 6, ''], ['p', 4, ''], ['p', 9, 't'], ['p', 11, ''], ['g', 0, 'w'], ['p', 1, ''], ['s'], ['p', 7, ''], ['p', 10, 'w'], ['d', 10, ''], ['p', 8, 'b'], ['g'], ['p', 0, ''], ['p', 2, 't'], ['s'], ['p', 5, 'w'], ['p', 3, ''], ['d', 3, ''], ['p', 6, '']];
    const tiles = MAP.map((m, k) => m[0] === 's' ? '<i class="sc ' + (m[2] || '') + '"><u></u><u></u><u></u></i>' : m[0] === 'g' ? '<i class="gr ' + (m[2] || '') + '"></i>' : '<i class="' + (m[2] || '') + '" style="background-image:url(/adventkalender/k/' + KF[m[1]] + '.jpg)' + (m[0] === 'd' ? ';background-size:165%;background-position:' + ['18% 30%', '80% 20%', '30% 75%', '70% 60%'][k % 4] + ';filter:brightness(1.1) saturate(.9)' : '') + '"></i>').join('');
    const T = [
      'Op je telefoon staan duizenden foto’s. De meeste zie je nooit meer terug.',
      'Een filmrolletje had ruimte voor 12, 24 of 36 opnames. Je koos goed wat je nam, en pas bij het afdrukken zag je hoe het geworden was.',
      'Net als toen kies je met aandacht. Per maand één moment dat het verdient om te blijven.',
      'Vergeet het museum. Twaalf maanden, twaalf meesterwerken. Op kerstdag gaan de deuren open van jouw eigen expositie.'
    ];
    const art = [
      '<div class="gs-phone"><div class="gs-bar"><span>12:41</span><i></i></div><div class="gs-screen"><div class="gs-mosaic">' + tiles + '</div></div></div>',
      '<div class="gs-film"><b></b><div><i style="background-image:url(/adventkalender/k/rust.jpg)"></i><i style="background-image:url(/adventkalender/k/licht.jpg)"></i><i style="background-image:url(/adventkalender/k/vieren.jpg)"></i></div><b></b></div>',
      '<div class="gs-one"><i style="background-image:url(/adventkalender/k/thuis.jpg)"></i></div>',
      '<div class="gs-nu" style="background-image:url(/adventkalender/k/nu.jpg)"></div>'
    ];
    return '<div class="gl-story"><div class="gs-track">' + T.map((t, i) => '<section class="gs-pan gs' + i + '">' + art[i] + '<span class="gs-sh"></span><p>' + t + '</p></section>').join('') + '</div><div class="gs-dots">' + T.map((t, i) => '<span' + (i ? '' : ' class="on"') + '></span>').join('') + '</div></div>';
  }
  function storyRun(box) {
    const tr = $('.gs-track', box), dots = $$('.gs-dots span', box); let timer = 0;
    const idx = () => Math.round(tr.scrollLeft / Math.max(1, tr.clientWidth));
    const go = i => tr.scrollTo({ left: i * tr.clientWidth, behavior: reduce ? 'auto' : 'smooth' });
    tr.addEventListener('scroll', () => { const i = idx(); dots.forEach((d, k) => d.classList.toggle('on', k === i)); }, { passive: true });
    const stop = () => { clearTimeout(timer); timer = 0; };
    ['pointerdown', 'touchstart', 'wheel'].forEach(ev => tr.addEventListener(ev, stop, { passive: true }));
    dots.forEach((d, i) => d.addEventListener('click', () => { stop(); go(i); }));
    ctx.onClose(stop);
    /* elke kaart blijft staan naar lengte van de tekst, zodat je hem rustig kunt lezen */
    const tijd = i => 4000 + ($$('.gs-pan p', box)[i] || { textContent: '' }).textContent.length * 45;
    let at = 0;
    const next = () => { if (at >= dots.length - 1) { stop(); return; } timer = setTimeout(() => { at++; go(at); next(); }, tijd(at)); };
    if (!reduce) next();
  }

  function viewChoice() {
    const n = gl();
    const cnt = r => Object.keys(S.items).filter(k => k.charAt(0) === (r === 'dec' ? 'd' : 'm')).length;
    const back = cnt('dec') + cnt('jaar') > 0;
    const opt = (r, t, sub) => {
      const c = cnt(r);
      return '<button class="btn big gl-go" data-r="' + r + '" type="button">' + (c ? 'Verder met jouw galerie' : t) + '</button>' +
        '<p class="gl-go-sub">' + sub + (c ? '<em>' + c + (c === 1 ? ' foto hangt al.' : ' foto’s hangen al.') + '</em>' : '') + '</p>';
    };
    n.innerHTML =
      '<p class="gl-quote">De tijd vliegt. Tenzij jij hem vangt.</p>' +
      '<div class="gl-title"><span>' + esc(galNaam()) + '</span></div>' +
      storyHtml() +
      flowHtml(SAMPLES.map((s, i) => card({ label: s[0], line: s[1], img: '/adventkalender/k/' + SAMPFOTO[i] + '.jpg' })), false, true) +
      '<p class="gl-ct"></p>' +
      '<div class="gl-steps">' +
      '<div><b>1</b><span>Kies een foto, uit je telefoon of met een foto die je nu maakt.</span></div>' +
      '<div><b>2</b><span>Schrijf één zin waarom hij mag blijven.</span></div>' +
      '<div><b>3</b><span>Hij hangt in je galerie.</span></div></div>' +
      opt('jaar', 'Begin met jouw galerie', 'Elke maand één of twee foto’s. December kun je later toevoegen, als je wilt.');
    storyRun($('.gl-story', n));
    $$('.gl-card', n).forEach((b, i) => setBg($('.gl-ph', b), '/adventkalender/k/' + SAMPFOTO[i] + '.jpg'));
    const ct = $('.gl-ct', n);
    flow($('.gl-flow', n), { start: 0, auto: 2900, onIndex: i => { ct.textContent = SAMPLES[i][0]; } });
    $$('.gl-go', n).forEach(b => b.addEventListener('click', () => { S.route = b.dataset.r; save(); viewWall(); }));
  }

  function viewWall() {
    const n = gl(), list = slots(), got = list.filter(x => S.items[x.id]).length;
    const maanden = S.route === 'dec' ? got : MAANDEN.filter((m, i) => S.items['m' + (i + 1) + 'a'] || S.items['m' + (i + 1) + 'b']).length;
    let start = list.findIndex(x => x.id === (focusId || justHung));
    if (start < 0) start = Math.max(0, list.findIndex(x => !x.locked && !S.items[x.id]));
    if (start < 0) start = 0;
    n.innerHTML =
      '<button class="gl-up" type="button">← Terug</button>' +
      '<div class="gl-title sm"><span>' + (S.route === 'dec' ? 'December 2026' : 'Heel 2026') + '</span></div>' +
      '<p class="gl-count"><b>' + maanden + '</b> van ' + (S.route === 'dec' ? 24 : 12) + ' opgehangen</p>' + (S.route === 'jaar' ? '<p class="gl-hint">December kun je later toevoegen, als je wilt.</p>' : '') +
      flowHtml(list.map(x => card({ id: x.id, label: x.label, line: S.items[x.id] ? S.items[x.id].line : '', img: S.items[x.id] ? S.items[x.id].img : '', locked: x.locked && !S.items[x.id], drop: x.id === justHung }))) +
      '<p class="gl-ct"></p><button class="btn big gl-act" type="button">Voeg een foto toe</button><button class="linklike gl-two" type="button" style="display:none"></button><p class="gl-hint">Veeg door je kaarten om een andere maand te kiezen.</p>' +
      '<button class="btn big gl-open" type="button"' + (got ? '' : ' disabled') + '>Bekijk je galerie</button>' +
      '';
    const ct = $('.gl-ct', n), act = $('.gl-act', n), two = $('.gl-two', n); let curI = start;
    two.addEventListener('click', () => { const x = list[curI]; if (!x) return; const bId = x.id.replace(/a$/, 'b'); twee = bId; viewEdit({ id: bId, label: x.label, locked: false, extra: true }); });
    act.addEventListener('click', () => {
      const x = list[curI]; if (!x) return;
      if (x.locked && !S.items[x.id]) { toast('Deze foto hang je op zijn eigen dag.'); return; }
      viewEdit(x);
    });
    $$('.gl-card', n).forEach((b, i) => { const it = S.items[list[i].id]; if (it) setBg($('.gl-ph', b), it.img); });
    flow($('.gl-flow', n), {
      start, onIndex: i => {
        ct.textContent = list[i].label + (list[i].extra ? ' · tweede foto' : ''); curI = i;
        const lk = list[i].locked && !S.items[list[i].id];
        act.textContent = lk ? 'Op zijn eigen dag' : S.items[list[i].id] ? 'Wijzig deze foto' : 'Voeg een foto toe';
        act.classList.toggle('off', lk);
        const x = list[i], bId = x.id.replace(/a$/, 'b');
        two.style.display = (S.route === 'jaar' && /a$/.test(x.id) && S.items[x.id] && !list.some(y => y.id === bId)) ? '' : 'none';
        two.textContent = 'Nog een foto bij ' + x.label.toLowerCase();
      },
      onTap: i => {
        if (list[i].locked && !S.items[list[i].id]) { toast('Deze foto hang je op zijn eigen dag.'); return; }
        viewEdit(list[i]);
      }
    });
    if (justHung && !reduce) setTimeout(() => { const el = $('.gl-card.drop', n); if (el) sparkle(el); }, 350);
    justHung = null; focusId = null;
    $('.gl-open', n).addEventListener('click', viewExpo);
    $('.gl-up', n).addEventListener('click', viewChoice);
    const dm = $('.gl-demo', n), cl = $('.gl-clear', n);
    if (dm) dm.addEventListener('click', () => {
      const L = ['De eerste ochtend zonder haast', 'Thee, en niemand die iets van me wilde', 'Een wandeling zonder telefoon', 'De stilte na een drukke week', 'Iedereen aan één tafel', 'Even alleen met mijn gedachten', 'Het licht in de keuken', 'Een kleine overwinning', 'Zomaar een mooi moment'];
      list.filter(x => !x.locked).slice(0, 9).forEach((x, i) => { S.items[x.id] = { img: '/adventkalender/k/' + KF[(i * 3) % 12] + '.jpg', line: L[i % L.length] }; });
      save(); viewWall();
    });
    if (cl) cl.addEventListener('click', () => { S.items = {}; save(); viewWall(); });
  }

  function viewEdit(slot) {
    const n = gl(), old = S.items[slot.id]; let img = old ? old.img : null;
    n.innerHTML =
      '<button class="linklike gl-bk" type="button">← Terug naar de galerie</button>' +
      '<div class="gl-edit"></div>' +
      '<div class="gl-pick"><label class="btn ghost gl-choose" for="gl-f1">Kies een foto<input class="gl-f" type="file" accept="image/*" id="gl-f1"></label><label class="btn ghost gl-take" for="gl-f2">Maak een foto<input class="gl-f" type="file" accept="image/*" capture="environment" id="gl-f2"></label></div>' +
      '<label class="glab" for="gl-line">Waarom mag deze foto blijven?</label>' +
      '<input class="field" id="gl-line" type="text" maxlength="80" autocomplete="off" placeholder="bijvoorbeeld: de eerste ochtend zonder haast">' +
      '<button class="btn big gl-hang" type="button" disabled>Hang hem op</button>' +
      (old ? '<button class="linklike gl-del" type="button">Haal hem weg</button>' : '');
    const box = $('.gl-edit', n), line = $('#gl-line', n), hang = $('.gl-hang', n);
    const paint = () => {
      box.innerHTML = card({ label: slot.label, line: line.value.trim(), img: img });
      const c = $('.gl-card', box); if (img) setBg($('.gl-ph', c), img);
      c.addEventListener('click', () => { try { $('#gl-f1', n).click(); } catch (e) { } });
      hang.disabled = !img;
    };
    if (old) line.value = old.line || '';
    paint();
    line.addEventListener('input', paint);
    const take = f => { if (!f) return; fit(f).then(d => { img = d; paint(); }, () => toast('Deze foto lukte niet. Probeer een andere.')); };
    $('#gl-f1', n).addEventListener('change', e => take(e.target.files[0]));
    $('#gl-f2', n).addEventListener('change', e => take(e.target.files[0]));
    $('.gl-bk', n).addEventListener('click', () => { if (twee === slot.id && !S.items[slot.id]) { twee = null; focusId = slot.id.replace(/b$/, 'a'); } else focusId = slot.id; viewWall(); });
    hang.addEventListener('click', () => {
      if (!img) return;
      S.items[slot.id] = { img: img, line: line.value.trim() };
      if (!save()) toast('Er is geen ruimte meer om deze foto te bewaren. Hij hangt nu tijdelijk.');
      state.done[ctx.day] = true; justHung = slot.id; viewWall();
    });
    const del = $('.gl-del', n);
    if (del) del.addEventListener('click', () => { delete S.items[slot.id]; save(); focusId = slot.id; viewWall(); });
  }

  function viewExpo() {
    const items = filled(); if (!items.length) return;
    state.done[ctx.day] = true;
    const n = gl();
    n.innerHTML =
      '<div class="gl-expo"><button class="back gl-xb" type="button">← Foto’s wijzigen</button>' +
      '<div class="gl-title"><span>' + esc(galNaam()) + '</span></div>' +
      '<p class="gl-sub">Welkom in de galerie. Neem rustig je tijd tussen al deze juweeltjes.</p>' +
      flowHtml(items.map(x => card({ id: x.id, label: x.label, line: S.items[x.id].line, img: S.items[x.id].img })), true) +
      '<p class="gl-ct"></p>' +
      '<div class="gl-end"><h3>Het jaar vloog voorbij. Wat je aandacht geeft, groeit.</h3><button class="btn big gl-save" type="button">Bewaar je expositie</button><button class="linklike gl-back2" type="button">Foto’s wijzigen</button></div></div>';
    $$('.gl-card', n).forEach((b, i) => setBg($('.gl-ph', b), S.items[items[i].id].img));
    const ct = $('.gl-ct', n);
    flow($('.gl-flow', n), { start: 0, auto: 3300, keep: true, onIndex: i => { ct.textContent = (i + 1) + ' van ' + items.length; } });
    $('.gl-xb', n).addEventListener('click', viewWall); $('.gl-back2', n).addEventListener('click', viewWall);
    $('.gl-save', n).addEventListener('click', () => poster(items));
    setTimeout(() => sparkle($('.gl-flow', n)), reduce ? 0 : 500);
    ctx.sheet.scrollTop = 0;
  }

  function poster(items) {
    const cols = items.length <= 4 ? 2 : items.length <= 9 ? 3 : 4, rows = Math.ceil(items.length / cols);
    const W = 1080, pad = 70, gap = 26, cw = (W - pad * 2 - gap * (cols - 1)) / cols, ch = cw * 1.25;
    const top = 250, H = Math.round(top + rows * ch + (rows - 1) * gap + 200);
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d');
    const bg = c.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#3a1a45'); bg.addColorStop(1, '#170a1f'); c.fillStyle = bg; c.fillRect(0, 0, W, H);
    c.textAlign = 'center'; c.fillStyle = '#f1e3bd'; c.font = '500 34px Inter, Arial, sans-serif'; if ('letterSpacing' in c) c.letterSpacing = '10px';
    c.fillText(galNaam().toUpperCase(), W / 2, 130);
    c.fillStyle = '#d9b867'; c.font = '500 28px Inter, Arial, sans-serif'; if ('letterSpacing' in c) c.letterSpacing = '8px';
    c.fillText(S.route === 'dec' ? 'DECEMBER 2026' : '2026', W / 2, 180);
    if ('letterSpacing' in c) c.letterSpacing = '0px';
    Promise.all(items.map(x => new Promise(r => { const im = new Image(); im.onload = () => r(im); im.onerror = () => r(null); im.src = S.items[x.id].img; }))).then(ims => {
      ims.forEach((im, i) => {
        const col = i % cols, row = Math.floor(i / cols);
        const rowCount = Math.min(cols, items.length - row * cols), offset = (cols - rowCount) * (cw + gap) / 2;
        const x = pad + offset + col * (cw + gap), y = top + row * (ch + gap);
        c.fillStyle = '#f6f0e4'; c.fillRect(x, y, cw, ch);
        const m = cw * 0.07; if (im) c.drawImage(im, x + m, y + m, cw - m * 2, ch - m * 2);
        c.strokeStyle = '#d9b867'; c.lineWidth = 6; c.strokeRect(x, y, cw, ch);
      });
      c.fillStyle = 'rgba(241,227,189,.85)'; c.font = '500 28px Inter, Arial, sans-serif'; if ('letterSpacing' in c) c.letterSpacing = '8px';
      c.fillText('TIMEBENDING®', W / 2, H - 80);
      cv.toBlob(b => {
        if (!b) { toast('Het plaatje maken lukte niet.'); return; }
        const file = new File([b], 'mijn-galerie.png', { type: 'image/png' });
        if (navigator.canShare && navigator.canShare({ files: [file] })) { navigator.share({ files: [file] }).catch(() => { }); return; }
        const u = URL.createObjectURL(b), a = document.createElement('a'); a.href = u; a.download = 'mijn-galerie.png'; document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(u), 4000); toast('Je galerie wordt bewaard.');
      }, 'image/png');
    });
  }

  viewChoice();
};

const KW_WOORDEN = [
  "Avontuur","Authenticiteit","Zorgzaamheid","Compassie","Samenwerken","Moed",
  "Creativiteit","Rechtvaardigheid","Flexibiliteit","Vergeving","Dankbaarheid","Eerlijkheid",
  "Zelfstandigheid","Liefde","Openheid","Ordelijkheid","Volharding","Speelsheid",
  "Bescherming","Respect","Verantwoordelijkheid","Meesterschap","Betrouwbaarheid","Vertrouwen",
  "Resultaat","Onbaatzuchtigheid","Balans","Schoonheid","Bekwaamheid","Zelfvertrouwen",
  "Daadkracht","Gulheid","Bescheidenheid","Integriteit","Gerechtigheid","Kennis",
  "Leiderschap","Trouw","Geduld","Spiritualiteit","Wijsheid",
  "Aanvaarding","Assertiviteit","Nieuwsgierigheid","Aanmoediging","Expressiviteit","Focus",
  "Vriendelijkheid","Behulpzaamheid","IJver","Hartelijkheid","Aanwezigheid","Ondersteuning",
  "Ambitie","Gemeenschapszin","Leergierigheid","Optimisme"
];

/* ---------- dag 7: jouw kernwaarden (volledig verloop) ---------- */
const KW_STELLING = 'Jouw waarden beslissen eerder dan jij.';

ENG.kernwaarden = (root, ctx) => {
  const saved = state.kernwaarden[ctx.day];
  if (saved && saved.done && saved.zin) { showFinal(saved, false); return; }
  opening();

  function top() { try { ctx.sheet.scrollTop = 0; } catch (e) { } }
  function lc(w) { return String(w).toLowerCase(); }
  function bouwZin(o) {
    const w = o.map(lc);
    return 'Met ' + w[0] + ', ' + w[1] + ' en ' + w[2] + ' krijg je ' + w[3] + ', ' + w[4] + ' en ' + w[5] +
      '. Dat leidt tot ' + w[6] + ', ' + w[7] + ' en ' + w[8] + ', en dat levert jou ' + w[9] + ' op.';
  }

  /* ---- stap 0: opening ---- */
  function opening() {
    top();
    root.innerHTML =
      '<div class="kw2 kw2-open">' +
        '<div class="kw2-fan" aria-hidden="true">' +
          '<div class="kw2-fc l"><span>Vrijheid</span></div>' +
          '<div class="kw2-fc r"><span>Liefde</span></div>' +
          '<div class="kw2-fc m"><span>Avontuur</span></div>' +
        '</div>' +
        '<p class="stelling kw2-stel">' + esc(KW_STELLING) + '</p>' +
        '<h2 class="sheet-title kw2-c">Jouw kernwaarden</h2>' +
        '<p class="kw2-p kw2-lead kw2-c">Je krijgt 57 woorden, één voor één. Sorteer ze op gevoel, want je gevoel weet het eerder dan je hoofd.</p>' +
        '<div class="kw2-keys">' +
          '<span class="kw2-key niet"><i>&times;</i>Niet belangrijk</span>' +
          '<span class="kw2-key belangrijk"><i>&bull;</i>Belangrijk</span>' +
          '<span class="kw2-key zeer"><i>&#9733;</i>Zeer belangrijk</span>' +
        '</div>' +
        '<p class="kw2-small kw2-c">Mist er een woord dat bij jou hoort? Voeg het zelf toe.</p>' +
        '<button class="btn big kw2-go kw2-shine" type="button">Begin met sorteren</button>' +
        '<div class="kw2-story">' +
          '<p class="kw2-eyebrow kw2-c">Waarom dit zoveel zegt</p>' +
          '<p class="kw2-drop">Weet je wat ik zo bijzonder vind? Je kernwaarden kiezen eigenlijk de hele dag al met je mee. Bij die ene afspraak waar je ja op zei, terwijl alles in je nee riep. Bij dat gesprek waar je vol energie uitkwam. En bij dat andere gesprek, waar je de hele avond nog over liep te malen. Dat is echt geen toeval. Daar raakte iets aan wat jij belangrijk vindt.</p>' +
          '<p>Zolang je ze niet bij naam kent, doen ze hun werk in stilte. Je voelt dan wel dat er iets schuurt, alleen weet je niet wat. Zodra je ze kent, valt er ineens van alles op zijn plek. Dan snap je waarom iets je zo raakt. En dan kies je er bewust mee.</p>' +
          '<p>Met mijn klanten werk ik hier ook mee. Kernwaarden bewegen met je mee, net als jij. Wat op je twintigste bovenaan stond, heeft nu misschien een heel andere plek gekregen. Dus juist aan het eind van het jaar is het mooi om te kijken wat er nu voor jou bovenaan staat.</p>' +
        '</div>' +
      '</div>';
    $('.kw2-go', root).addEventListener('click', sorteer);
  }

  /* ---- stap 1: sorteren ---- */
  function sorteer() {
    top();
    const words = KW_WOORDEN.slice();
    let index = 0;
    const piles = { niet: [], belangrijk: [], zeer: [] };
    const history = [];
    root.innerHTML =
      '<div class="kw">' +
        '<div class="kw-progress"><div class="kw-bar"><i></i></div><span class="kw-count"></span></div>' +
        '<button class="kw-back" type="button" disabled>&larr; vorige kaart</button>' +
        '<div class="kw-stage"></div>' +
        '<div class="kw-sort">' +
          '<button class="kw-sbtn niet" type="button"><span>&times;</span>Niet belangrijk</button>' +
          '<button class="kw-sbtn belangrijk" type="button"><span>&bull;</span>Belangrijk</button>' +
          '<button class="kw-sbtn zeer" type="button"><span>&#9733;</span>Zeer belangrijk</button>' +
        '</div>' +
        '<div class="kw-addrow"><button class="kw-add" type="button">+ voeg je eigen woord toe</button></div>' +
        '<div class="kw-piles">' +
          '<div class="kw-pile niet"><b>0</b>niet belangrijk</div>' +
          '<div class="kw-pile belangrijk"><b>0</b>belangrijk</div>' +
          '<div class="kw-pile zeer"><b>0</b>zeer belangrijk</div>' +
        '</div>' +
      '</div>';
    const stage = $('.kw-stage', root), bar = $('.kw-bar i', root), count = $('.kw-count', root), backBtn = $('.kw-back', root);
    const sb = { niet: $('.kw-sbtn.niet', root), belangrijk: $('.kw-sbtn.belangrijk', root), zeer: $('.kw-sbtn.zeer', root) };
    const pileEls = { niet: $('.kw-pile.niet b', root), belangrijk: $('.kw-pile.belangrijk b', root), zeer: $('.kw-pile.zeer b', root) };
    const MAXF = 40, MINF = 12;
    let busyFly = false;
    function clearHi() { Object.values(sb).forEach(b => b.classList.remove('on')); }
    function render(hi) {
      stage.innerHTML = ''; clearHi(); busyFly = false;
      backBtn.disabled = history.length === 0;
      if (index >= words.length) { indeling(piles); return; }
      const w = words[index], isOwn = w && w.own === true, text = isOwn ? w.text : w;
      const card = h('div', 'kw-card kw-enter');
      card.innerHTML = '<div class="kw-word" style="font-size:' + MAXF + 'px">' + esc(text) + '</div>' + (isOwn ? '<span class="kw-chip">jouw woord</span>' : '');
      stage.appendChild(card);
      requestAnimationFrame(() => {
        card.classList.remove('kw-enter');
        const el = $('.kw-word', card); let s = MAXF;
        while (el.scrollWidth > el.clientWidth && s > MINF) { s -= 1; el.style.fontSize = s + 'px'; }
      });
      if (hi) sb[hi].classList.add('on');
      bar.style.width = (index / words.length * 100) + '%';
      count.textContent = Math.min(index, words.length) + ' / ' + words.length;
    }
    function updatePiles() { Object.keys(piles).forEach(k => { pileEls[k].textContent = piles[k].length; }); }
    function sortCur(cat, fly) {
      const card = $('.kw-card', stage);
      if (!card || busyFly) return;
      busyFly = true; clearHi();
      const cur = words[index];
      piles[cat].push((cur && cur.own) ? cur.text : cur); history.push(cat);
      updatePiles(); card.classList.add(fly);
      setTimeout(() => { index++; render(); }, 280);
    }
    function goBack() {
      if (!history.length) return;
      const cat = history.pop(); piles[cat].pop(); updatePiles(); index--; render(cat);
    }
    sb.niet.addEventListener('click', () => sortCur('niet', 'kw-fly-left'));
    sb.belangrijk.addEventListener('click', () => sortCur('belangrijk', 'kw-fly-up'));
    sb.zeer.addEventListener('click', () => sortCur('zeer', 'kw-fly-right'));
    backBtn.addEventListener('click', goBack);
    const addRow = $('.kw-addrow', root);
    function openAdd() {
      addRow.innerHTML = '<input class="kw-input" type="text" maxlength="24" placeholder="bijv. Avontuur"><button class="kw-confirm" type="button">Toevoegen</button>';
      const inp = $('.kw-input', addRow); inp.focus();
      $('.kw-confirm', addRow).addEventListener('click', () => {
        const v = inp.value.trim();
        if (v) words.splice(index + 1, 0, { text: v, own: true });
        addRow.innerHTML = '<button class="kw-add" type="button">+ voeg je eigen woord toe</button>';
        $('.kw-add', addRow).addEventListener('click', openAdd);
      });
      inp.addEventListener('keydown', e => { if (e.key === 'Enter') $('.kw-confirm', addRow).click(); });
    }
    $('.kw-add', root).addEventListener('click', openAdd);
    render();
  }

  /* ---- stap 2: jouw indeling ---- */
  function indeling(piles) {
    top();
    const n = piles.zeer.length;
    let tekst, knop, next;
    if (n > 10) {
      tekst = 'Bij jou staan er <b>' + n + '</b> in Zeer belangrijk. Als er zoveel voor je telt, is het lastig om de echte uitschieters te vinden. Toch zitten daar je kernwaarden.<br><br>En nu komt het mooiste stuk. Tussen die ' + n + ' woorden schitteren er tien net iets feller dan de rest. Die ga jij nu vinden.';
      knop = 'Vind jouw tien'; next = () => terug(piles);
    } else if (n < 10) {
      tekst = 'Bij jou staan er <b>' + n + '</b> in Zeer belangrijk. Die woorden staan stevig.<br><br>Vaak liggen er in Belangrijk nog een paar woorden te wachten die eigenlijk bij jou horen. Haal ze erbij, tot je er tien hebt.';
      knop = 'Haal ze erbij'; next = () => aanvullen(piles);
    } else {
      tekst = 'Bij jou staan er precies <b>10</b> in Zeer belangrijk. Alsof ze al op je lagen te wachten.';
      knop = 'Verder'; next = () => volgorde(piles.zeer.slice());
    }
    root.innerHTML =
      '<div class="kw2 kw2-center">' +
        '<p class="kw2-eyebrow">Jouw indeling</p>' +
        '<p class="kw2-big">Alle ' + (piles.niet.length + piles.belangrijk.length + n) + ' woorden hebben een plek. Nu wordt het persoonlijk.</p>' +
        '<div class="kw-piles kw2-piles">' +
          '<div class="kw-pile niet"><b>' + piles.niet.length + '</b>niet belangrijk</div>' +
          '<div class="kw-pile belangrijk"><b>' + piles.belangrijk.length + '</b>belangrijk</div>' +
          '<div class="kw-pile zeer"><b>' + n + '</b>zeer belangrijk</div>' +
        '</div>' +
        '<p class="kw2-p">' + tekst + '</p>' +
        '<button class="btn big kw2-go" type="button">' + knop + '</button>' +
      '</div>';
    $('.kw2-go', root).addEventListener('click', next);
  }

  /* ---- route te veel: terugleggen ---- */
  function terug(piles) {
    top();
    const hist = [];
    root.innerHTML =
      '<div class="kw2 kw2-center">' +
        '<p class="kw2-eyebrow">Jouw Zeer belangrijke woorden</p>' +
        '<p class="kw2-p">Tik op een woord om het terug te zetten naar Belangrijk. Lijken twee woorden op elkaar? Houd het woord dat het meest als jij klinkt.</p>' +
        '<p class="kw-trim-counter"></p>' +
        '<div class="kw-trim-grid"></div>' +
        '<button class="kw-back kw2-undo" type="button">&larr; terugzetten</button>' +
        '<button class="btn big kw2-go" type="button" hidden>Verder</button>' +
      '</div>';
    const grid = $('.kw-trim-grid', root), cnt = $('.kw-trim-counter', root), undo = $('.kw2-undo', root), go = $('.kw2-go', root);
    function draw() {
      const n = piles.zeer.length;
      cnt.textContent = n === 10 ? 'Dit zijn jouw tien.' : n + ' van de 10';
      undo.disabled = !hist.length;
      go.hidden = n !== 10;
      grid.innerHTML = '';
      piles.zeer.forEach((w, i) => {
        const c = h('button', 'kw-trim-chip' + (n === 10 ? ' kw-trim-chip-fixed' : ''), esc(w)); c.type = 'button';
        if (n > 10) c.addEventListener('click', () => { piles.zeer.splice(i, 1); piles.belangrijk.push(w); hist.push(w); draw(); });
        grid.appendChild(c);
      });
    }
    undo.addEventListener('click', () => {
      const w = hist.pop(); if (w == null) return;
      piles.belangrijk.splice(piles.belangrijk.lastIndexOf(w), 1); piles.zeer.push(w); draw();
    });
    go.addEventListener('click', () => volgorde(piles.zeer.slice()));
    draw();
  }

  /* ---- route te weinig: aanvullen ---- */
  function aanvullen(piles) {
    top();
    const added = [], from = {};
    root.innerHTML =
      '<div class="kw2 kw2-center">' +
        '<p class="kw2-eyebrow">Aanvullen tot tien</p>' +
        '<p class="kw2-p">Tik op een woord om het erbij te zetten. Lastig kiezen? Neem het woord dat je het meest zou missen.</p>' +
        '<p class="kw-trim-counter"></p>' +
        '<div class="kw-trim-grid kw2-chosen"></div>' +
        '<p class="kw2-sub">Uit Belangrijk</p>' +
        '<div class="kw-trim-grid kw2-pool"></div>' +
        '<button class="btn big kw2-go" type="button" hidden>Verder</button>' +
      '</div>';
    const chosen = $('.kw2-chosen', root), pool = $('.kw2-pool', root), cnt = $('.kw-trim-counter', root), go = $('.kw2-go', root), sub = $('.kw2-sub', root);
    function draw() {
      const n = piles.zeer.length;
      cnt.textContent = n === 10 ? 'Dit zijn jouw tien.' : n + ' van de 10';
      go.hidden = n !== 10;
      chosen.innerHTML = '';
      piles.zeer.forEach((w) => {
        const mine = added.includes(w);
        const c = h('button', 'kw-trim-chip kw-trim-chip-fixed' + (mine ? ' kw2-added' : ''), esc(w)); c.type = 'button';
        if (mine) c.addEventListener('click', () => {
          piles.zeer.splice(piles.zeer.indexOf(w), 1); added.splice(added.indexOf(w), 1);
          (from[w] === 'niet' ? piles.niet : piles.belangrijk).push(w); draw();
        });
        chosen.appendChild(c);
      });
      const bron = piles.belangrijk.length ? piles.belangrijk : piles.niet;
      sub.textContent = piles.belangrijk.length ? 'Uit Belangrijk' : 'Uit Niet belangrijk';
      pool.innerHTML = '';
      if (n < 10) bron.forEach((w, i) => {
        const c = h('button', 'kw-trim-chip', esc(w)); c.type = 'button';
        c.addEventListener('click', () => { from[w] = bron === piles.niet ? 'niet' : 'belangrijk'; bron.splice(i, 1); piles.zeer.push(w); added.push(w); draw(); });
        pool.appendChild(c);
      });
      sub.hidden = n >= 10;
    }
    go.addEventListener('click', () => volgorde(piles.zeer.slice()));
    draw();
  }

  /* ---- stap 3a: zelf schuiven ---- */
  function lijstHtml(order, cls) {
    return '<ol class="kw2-list ' + (cls || '') + '">' + order.map((w, i) =>
      '<li data-i="' + i + '"><span class="kw2-nr">' + (i + 1) + '</span><span class="kw2-w">' + esc(w) + '</span>' +
      (cls === 'move' ? '<span class="kw2-arrows"><button type="button" class="up" aria-label="omhoog"' + (i === 0 ? ' disabled' : '') + '>&#9650;</button><button type="button" class="down" aria-label="omlaag"' + (i === order.length - 1 ? ' disabled' : '') + '>&#9660;</button></span>' : '') +
      '</li>').join('') + '</ol>';
  }
  function volgorde(order) {
    top();
    root.innerHTML =
      '<div class="kw2">' +
        '<p class="kw2-zintitel kw2-c">Jouw tien</p>' +
        '<p class="kw2-p kw2-c">Daar zijn ze. Allemaal belangrijk, en toch ligt er eentje net iets dichter bij je hart dan de rest. Schuif ze gerust naar de plek waar jij voelt dat ze horen.</p>' +
        '<div class="kw2-listwrap"></div>' +
        '<button class="btn big kw2-go kw2-shine" type="button">Ontdek wat bovenaan staat</button>' +
      '</div>';
    const wrap = $('.kw2-listwrap', root);
    function draw() {
      wrap.innerHTML = lijstHtml(order, 'move');
      wrap.querySelectorAll('li').forEach(li => {
        const i = +li.dataset.i;
        $('.up', li).addEventListener('click', () => { if (i > 0) { [order[i - 1], order[i]] = [order[i], order[i - 1]]; draw(); } });
        $('.down', li).addEventListener('click', () => { if (i < order.length - 1) { [order[i + 1], order[i]] = [order[i], order[i + 1]]; draw(); } });
      });
    }
    draw();
    $('.kw2-go', root).addEventListener('click', () => vergelijk(order));
  }

  /* ---- stap 3b: twee woorden naast elkaar ---- */
  function vergelijk(order) {
    top();
    let i = order.length - 2, j = i, steps = 0;
    root.innerHTML =
      '<div class="kw2">' +
        '<p class="kw2-zintitel kw2-c">Welke kies jij?</p>' +
        '<p class="kw2-p kw2-c kw2-small">Twee levens naast elkaar. Kies op gevoel.</p>' +
        '<div class="kw2-duel">' +
          '<button class="kw2-opt a" type="button"></button>' +
          '<button class="kw2-opt b" type="button"></button>' +
        '</div>' +
        '<p class="kw2-step kw2-c"></p>' +
        '<div class="kw2-listwrap"></div>' +
      '</div>';
    const A = $('.kw2-opt.a', root), B = $('.kw2-opt.b', root), wrap = $('.kw2-listwrap', root), stepEl = $('.kw2-step', root);
    let moved = -1;
    function draw() {
      wrap.innerHTML = lijstHtml(order);
      wrap.querySelectorAll('li').forEach(li => {
        const k = +li.dataset.i;
        if (k === j || k === j + 1) li.classList.add('duel');
        if (k === moved) li.classList.add('moved');
      });
      if (i < 0) { klaar(); return; }
      const boven = order[j], onder = order[j + 1];
      A.innerHTML = 'Stel, je hebt wel <b>' + esc(onder) + '</b> en je hebt niet <b>' + esc(boven) + '</b>.';
      B.innerHTML = 'Stel, je hebt wel <b>' + esc(boven) + '</b> en je hebt niet <b>' + esc(onder) + '</b>.';
      stepEl.textContent = '';
    }
    function volgende() {
      i--; j = i;
      draw();
    }
    A.addEventListener('click', () => {
      if (i < 0) return;
      steps++;
      [order[j], order[j + 1]] = [order[j + 1], order[j]];
      moved = j;
      if (j + 1 < order.length - 1) { j++; draw(); } else volgende();
    });
    B.addEventListener('click', () => { if (i < 0) return; steps++; moved = -1; volgende(); });
    function klaar() {
      root.innerHTML =
        '<div class="kw2">' +
          '<p class="kw2-eyebrow kw2-c">Dit is jouw volgorde</p>' +
          '<div class="kw2-listwrap">' + lijstHtml(order) + '</div>' +
          '<p class="kw2-p kw2-c">Klopt hij?</p>' +
          '<div class="kw2-two">' +
            '<button class="btn ghost kw2-no" type="button">Nog een keer</button>' +
            '<button class="btn kw2-yes" type="button">Ja, dit klopt</button>' +
          '</div>' +
        '</div>';
      $('.kw2-yes', root).addEventListener('click', () => zin(order));
      $('.kw2-no', root).addEventListener('click', () => volgorde(order));
    }
    draw();
  }

  /* ---- stap 4: jouw waardenzin ---- */
  function zin(order) {
    top();
    const z = bouwZin(order);
    root.innerHTML =
      '<div class="kw2 kw2-center">' +
        '<p class="kw2-zintitel">Jouw waardenzin</p>' +
        '<p class="kw2-zin">' + esc(z) + '</p>' +
        '<p class="kw2-p">Lees hem hardop. Klopt dit voor jou?</p>' +
        '<div class="kw2-two">' +
          '<button class="btn ghost kw2-no" type="button">Nee, opnieuw ordenen</button>' +
          '<button class="btn kw2-yes" type="button">Ja, deze klopt voor mij</button>' +
        '</div>' +
      '</div>';
    $('.kw2-no', root).addEventListener('click', () => volgorde(order));
    $('.kw2-yes', root).addEventListener('click', () => {
      root.innerHTML =
        '<div class="kw2 kw2-center">' +
          '<p class="kw2-zintitel">Jouw waardenzin</p>' +
          '<p class="kw2-zin">' + esc(z) + '</p>' +
          '<p class="kw2-p">Deze zin is van jou. Hoe vaker je hem leest, hoe dichter je bij jezelf blijft. Twijfel je ergens over? Leg je keuze naast deze zin, dan voel je meteen of hij past.</p>' +
          '<button class="btn big kw2-go" type="button">Maak je geheugenwoord</button>' +
        '</div>';
      $('.kw2-go', root).addEventListener('click', () => geheugen(order, z));
    });
  }

  /* ---- stap 5: jouw geheugenwoord ---- */
  function geheugen(order, z) {
    top();
    const drie = order.slice(0, 3);
    const letters = drie.map(w => String(w).charAt(0).toUpperCase());
    root.innerHTML =
      '<div class="kw2 kw2-center">' +
        '<p class="kw2-zintitel">Jouw geheugenwoord</p>' +
        '<p class="kw2-p">Je hebt je eerste drie woorden nodig om de rest te laten ontstaan. Maak van hun beginletters één woord of een mini-zin die je makkelijk onthoudt. Zo draag je je kernwaarden altijd bij je.</p>' +
        '<p class="kw2-three">' + drie.map(w => '<span><b>' + esc(String(w).charAt(0)) + '</b>' + esc(String(w).slice(1)) + '</span>').join('') + '</p>' +
        '<p class="kw2-sub kw2-sugtitle" hidden>Deze woorden zitten in jouw letters verstopt, in jouw volgorde</p>' +
        '<div class="kw2-sugs"></div>' +
        '<p class="kw2-sub kw2-zintitle" hidden>Of kies een mini-zin</p>' +
        '<div class="kw2-sugs kw2-zinnen"></div>' +
        '<input class="kw-input kw2-mem-in" type="text" maxlength="40" placeholder="Of verzin je eigen woord">' +
        '<button class="btn big kw2-go" type="button">Bewaar mijn woord</button>' +
        '<button class="kw2-skip" type="button">Liever alleen de beginletters: ' + letters.join(' · ') + '</button>' +
      '</div>';
    const inp = $('.kw2-mem-in', root), sugBox = $('.kw2-sugs', root), sugT = $('.kw2-sugtitle', root);
    function chip(box, txt, cls) {
      const c = h('button', 'kw2-sug ' + (cls || ''), esc(txt)); c.type = 'button';
      c.addEventListener('click', () => {
        inp.value = txt;
        root.querySelectorAll('.kw2-sug').forEach(x => x.classList.remove('on'));
        c.classList.add('on');
      });
      box.appendChild(c);
    }
    const zinnen = maakZinnen(drie), zinBox = $('.kw2-zinnen', root), zinT = $('.kw2-zintitle', root);
    zoekWoorden(drie).then(list => {
      if (list.length) {
        sugT.hidden = false;
        list.forEach(wd => chip(sugBox, wd));
      }
      if (zinnen.length) {
        zinT.hidden = false;
        zinT.textContent = list.length ? 'Of kies een mini-zin' : 'In jouw letters zit geen bekend woord verstopt. Wel deze mini-zinnen';
        zinnen.forEach(z => chip(zinBox, z, 'kw2-sug-zin'));
      } else if (!list.length) {
        sugT.hidden = false;
        sugT.textContent = 'Verzin er zelf een, een fantasiewoord mag ook.';
      }
    });
    function save(mem) {
      const res = { done: true, woorden: order.slice(), zin: z, geheugen: mem, drie: drie };
      state.kernwaarden[ctx.day] = res; bewaar();
      showFinal(res, true);
    }
    $('.kw2-go', root).addEventListener('click', () => { const v = inp.value.trim(); if (!v) { inp.focus(); return; } save(v); });
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') $('.kw2-go', root).click(); });
    $('.kw2-skip', root).addEventListener('click', () => save(letters.join('')));
  }

  /* mini-zinnen als ezelsbruggetje: per letter een bijvoeglijk woord, iemand of iets, en iets wat ze doen */
  const KW_ZIN = {
    a: [['Avontuurlijke','Aardige','Actieve','Aandachtige'], ['Apen','Adelaars','Artiesten','Avonturiers'], ['Ademen','Applaudisseren','Arriveren','Aarden']],
    b: [['Blije','Bonte','Brave','Bruisende','Blozende'], ['Beren','Bloemen','Bijen','Bomen','Ballerina’s'], ['Bloeien','Blijven','Bouwen','Bakken','Blinken']],
    c: [['Charmante','Creatieve','Chique','Curieuze'], ['Clowns','Cupcakes','Cactussen','Circusartiesten'], ['Cirkelen','Creëren','Componeren','Charmeren']],
    d: [['Dappere','Dansende','Dromerige','Dartele'], ['Dolfijnen','Dansers','Draken','Duiven'], ['Dansen','Dromen','Dobberen','Dartelen']],
    e: [['Eerlijke','Echte','Elegante','Eigenwijze'], ['Eenden','Engelen','Eekhoorns','Egels'], ['Eten','Ervaren','Experimenteren','Eren']],
    f: [['Fiere','Fijne','Frisse','Feestelijke','Fonkelende'], ['Feeën','Fazanten','Flamingo’s','Fietsers','Fluitisten'], ['Fluiten','Fietsen','Feesten','Fonkelen','Fladderen']],
    g: [['Gouden','Gulle','Gezellige','Grappige'], ['Giraffen','Goudvissen','Ganzen','Gidsen'], ['Glimlachen','Groeien','Genieten','Glanzen']],
    h: [['Heldere','Hartelijke','Huppelende','Hoopvolle'], ['Herten','Helden','Honden','Harpisten'], ['Huppelen','Helpen','Hopen','Hollen']],
    i: [['IJverige','Innige','Inspirerende','Intense'], ['IJsberen','Imkers','Ingenieurs','Illusionisten'], ['Improviseren','Inspireren','IJsschaatsen','Innoveren']],
    j: [['Jolige','Jonge','Juichende','Jeugdige'], ['Jongleurs','Jaguars','Juffen','Jockeys'], ['Juichen','Jongleren','Joggen','Jubelen']],
    k: [['Kleurrijke','Kalme','Koene','Krachtige'], ['Koningen','Katten','Kunstenaars','Kikkers'], ['Kletsen','Klimmen','Koken','Knuffelen']],
    l: [['Lieve','Lichte','Lachende','Levendige'], ['Leeuwen','Lammetjes','Libellen','Lieveheersbeestjes'], ['Lachen','Leren','Lezen','Luisteren']],
    m: [['Moedige','Mooie','Magische','Muzikale'], ['Muzikanten','Meeuwen','Muizen','Molenaars'], ['Musiceren','Mijmeren','Mediteren','Marcheren']],
    n: [['Nieuwsgierige','Nobele','Nette','Nijvere'], ['Nachtegalen','Nijlpaarden','Narren','Nimfen'], ['Neuriën','Nestelen','Navigeren','Noteren']],
    o: [['Opgewekte','Open','Oprechte','Originele'], ['Otters','Ooievaars','Ontdekkers','Oma’s'], ['Ontdekken','Oefenen','Ontspannen','Oogsten']],
    p: [['Prachtige','Pittige','Parmantige','Pure'], ['Pauwen','Paarden','Prinsessen','Pinguïns'], ['Pronken','Proeven','Picknicken','Praten']],
    r: [['Rustige','Robuuste','Ronde','Rijke'], ['Ridders','Reigers','Reizigers','Rozen'], ['Rennen','Reizen','Rusten','Rijmen']],
    s: [['Stralende','Slimme','Sterke','Sprankelende'], ['Sterren','Spechten','Schilders','Slakken'], ['Stralen','Schitteren','Springen','Spelen']],
    t: [['Trouwe','Tevreden','Tedere','Tintelende'], ['Tijgers','Tovenaars','Tuiniers','Trompettisten'], ['Tekenen','Toveren','Twinkelen','Tuinieren']],
    u: [['Unieke','Uitbundige','Uitgeruste','Uitgelaten'], ['Uilen','Uitvinders','Uitvaarders','Uitblinkers'], ['Uitrusten','Uitblinken','Uitvinden','Uitpakken']],
    v: [['Vrolijke','Vrije','Vurige','Verwonderde'], ['Vrouwen','Vrienden','Vogels','Vlinders','Vossen'], ['Vliegen','Vieren','Verwonderen','Verzamelen']],
    w: [['Warme','Wijze','Wilde','Wonderlijke'], ['Walvissen','Wolven','Wandelaars','Waterjuffers'], ['Wandelen','Wiegen','Winnen','Wensen']],
    z: [['Zachte','Zonnige','Zorgzame','Zalige'], ['Zwanen','Zangers','Zeelieden','Zebra’s'], ['Zingen','Zweven','Zwemmen','Zonnebaden']]
  };
  function maakZinnen(drie) {
    const l = drie.map(w => String(w).charAt(0).toLowerCase());
    const a = KW_ZIN[l[0]], b = KW_ZIN[l[1]], c = KW_ZIN[l[2]];
    if (!a || !b || !c) return [];
    const A = a[0], B = b[1], C = c[2], out = [];
    for (let k = 0; out.length < 5 && k < 40; k++) {
      const z = A[k % A.length] + ' ' + B[(k * 3 + 1) % B.length] + ' ' + C[(k * 3 + 2) % C.length];
      if (!out.includes(z)) out.push(z);
    }
    return out;
  }

  /* zoekt echte Nederlandse woorden die met de beginletters te maken zijn (zoals GeVeL) */
  function zoekWoorden(drie) {
    const laad = window.KW_WOORDENLIJST ? Promise.resolve(window.KW_WOORDENLIJST)
      : fetch('/adventkalender/kwwoorden.txt').then(r => r.ok ? r.text() : '').catch(() => '');
    return laad.then(txt => {
      window.KW_WOORDENLIJST = txt;
      const lijst = txt ? txt.split(' ') : [];
      const ini = drie.map(w => String(w).charAt(0).toLowerCase());
      const re = new RegExp('^(' + ini[0] + ')([a-z]{0,3})(' + ini[1] + ')([a-z]{0,3})(' + ini[2] + ')([a-z]{0,4})$');
      const hits = [];
      lijst.forEach((w, rank) => {
        const m = w.match(re);
        if (!m) return;
        const mooi = (m[1].toUpperCase() + m[2] + m[3].toUpperCase() + m[4] + m[5].toUpperCase() + m[6]).replace(/Ij/g, 'IJ');
        hits.push({ mooi, score: rank + w.length * 300 });
      });
      hits.sort((a, b) => a.score - b.score);
      return hits.slice(0, 6).map(x => x.mooi);
    });
  }

  /* ---- slot: jouw kernwaarden ---- */
  function showFinal(res, fresh) {
    top();
    root.innerHTML =
      '<div class="kw2 kw2-center kw2-final">' +
        '<p class="kw2-eyebrow">Jouw geheugenwoord</p>' +
        '<p class="kw2-mem' + (String(res.geheugen || '').length > 12 ? ' lang' : '') + '">' + esc(res.geheugen || '') + '</p>' +
        '<p class="kw2-zintitel">Jouw waardenzin</p>' +
        '<p class="kw2-zin">' + esc(res.zin) + '</p>' +
        '<div class="kw2-listwrap">' + lijstHtml(res.woorden) + '</div>' +
        '<p class="kw2-p kw2-small">Je geheugenwoord en je waardenzin komen terug op kerstavond.</p>' +
        '<button class="btn ghost kw2-again" type="button">Opnieuw beginnen</button>' +
      '</div>';
    $('.kw2-again', root).addEventListener('click', () => { state.kernwaarden[ctx.day] = null; bewaar(); opening(); });
    if (fresh) ctx.finish('');
  }
};

/* ---------- dag 4: jouw berg van 2026 ----------
   De berg uit het Meavia-logo: paarse flank links, blauwgroene flank rechts, het gouden pad in het midden.
   Iedereen plant zelf vlaggetjes langs het gouden pad, van onder naar boven. Zoveel als ze willen.
   Alles blijft op de eigen telefoon en komt terug in de finale op 24 december. */
/* De berg komt uit Kirstens eigen logobestand "Berg en pad in kleur.svg" (breinschijf, Branding/Logo). */
const BERG_DELEN = [['#b39fbb', 'm 102.7194,20.949837 c -0.14957,0.0203 -0.30791,0.0793 -0.47749,0.1881 -2.250267,2.39588 -3.651737,5.31761 -5.623427,7.91838 -2.16464,3.12426 -4.26196,6.28503 -6.42648,9.41028 -2.42151,3.04665 -4.49366,6.33653 -6.88536,9.41027 -1.98896,3.13149 -4.49731,5.93943 -6.35,9.1426 -0.0171,-0.002 -0.0319,-0.0107 -0.0486,-0.0139 1.09969,2.08346 1.67161,3.15104 1.9575,3.67522 2.26323,-3.30643 4.60955,-6.53799 6.85126,-9.85573 3.30806,-4.5282 6.57403,-9.1114 9.75444,-13.73507 1.85147,-2.86839 4.0611,-5.47044 5.852357,-8.37779 0.58098,-0.36773 1.11441,-1.9372 1.65778,-1.98799 -0.061,-1.42193 -0.14828,-3.35448 -0.262,-5.77432 z'], ['#7e6197', 'm 78.94138,60.826652 c -0.28588,-0.52418 -0.85781,-1.59176 -1.9575,-3.67522 -1.03123,-0.20137 -1.12827,-3.26114 -2.66754,-2.12804 -1.80966,2.59994 -3.87453,4.98694 -5.85287,7.45898 -1.17801,1.33517 -2.46992,2.59678 -3.55741,3.98425 -3.13946,3.17533 -6.24554,6.42358 -9.60354,9.32811 -2.0336,1.63313 -4.18805,3.57978 -6.09937,5.10667 -2.53814,2.21168 -5.17498,4.24696 -7.70806,6.48384 0.82354,0.24036 1.67887,-0.51991 2.49752,-0.68833 3.91724,-1.72803 7.63228,-3.93089 11.04429,-6.42648 1.88105,-1.27308 3.55077,-2.78028 5.27875,-4.16977 2.44935,-2.39032 5.15031,-4.57693 7.34477,-7.22747 1.95272,-1.96074 3.52166,-4.1556 5.39398,-6.16086 0.62174,-0.7089 1.60274,-3.02921 2.18023,-1.14774 1.20735,1.42655 1.63747,4.44578 4.13153,3.78685 1.6417,-1.18103 0.41797,-3.20285 -0.4594,-4.47518 0.0114,-0.0167 0.0232,-0.0329 0.0346,-0.0496 z'], ['#7e6197', 'm 96.37288,58.655212 c -0.64176,0.017 -1.28476,0.31713 -1.62936,0.95808 -2.89904,2.30192 -5.84,4.77589 -8.72143,6.95617 -2.46456,2.04577 -4.8745,4.2856 -7.52512,6.12675 -1.14708,0.9899 -2.10582,1.65828 -3.26234,2.5244 -2.67438,2.2922 -5.55914,4.29705 -8.24342,6.54275 -2.77191,2.26852 -5.72406,4.30797 -8.51163,6.54017 0.34407,0.30577 0.68874,-0.0769 1.03302,-0.11524 7.29291,-1.93545 13.32514,-6.53258 19.11821,-11.0169 3.07029,-2.4201 6.05609,-4.90174 9.11262,-7.34425 2.28467,-1.94205 4.60903,-3.77501 6.951,-5.62343 1.02929,-1.35076 3.05635,-1.78846 3.49177,-3.5419 0.32258,-1.27672 -0.74372,-2.035 -1.81332,-2.0066 z'], ['#8abdc1', 'm 102.68056,20.91699 c 0.11372,2.41984 0.20103,4.35239 0.262,5.77432 0.17263,-0.0161 0.34644,0.11784 0.52297,0.49661 1.11024,1.61873 2.47479,3.56299 3.43183,5.004347 1.30182,1.61775 2.15721,3.03438 3.45353,4.63486 1.05167,1.82006 2.7352,3.63208 3.65301,5.27771 2.13814,2.6392 4.08449,5.42544 6.10144,8.14937 1.64144,2.0652 3.11971,4.13781 4.81986,6.31176 0.99261,0.31343 1.52654,-2.08728 2.29547,-2.86907 -1.25471,-1.93505 -2.77721,-3.67749 -4.01681,-5.62343 -1.70701,-2.11385 -3.47503,-4.65752 -5.16403,-7.00009 -2.66923,-3.40013 -5.18991,-6.89082 -7.68894,-10.415387 -1.04936,-1.24971 -2.20309,-2.93868 -2.98379,-4.08244 -0.65458,-0.9632 -1.56192,-2.08314 -2.29495,-3.28972 -0.73079,-0.65892 -1.33103,-2.51308 -2.39159,-2.36884 z'], ['#227e93', 'm 146.35257,88.195643 c -5.59883,-1.83336 -10.70724,-4.47625 -15.37769,-8.03313 -3.54389,-2.38259 -6.77663,-5.20166 -10.07967,-7.93242 -1.91932,-1.28209 0.29503,-4.3689 2.17063,-2.74017 3.17076,2.65999 6.38833,5.28727 9.74515,7.68885 1.95031,1.57804 4.01125,2.88987 5.96749,4.47556 2.47733,1.74523 4.7548,3.74559 7.22985,5.50844 0.37637,0.26178 2.40087,1.55528 0.34424,1.03287 z m 17.21385,-0.91807 c -5.81242,-2.45101 -11.43413,-5.39891 -16.06626,-9.63971 -3.29388,-2.54856 -6.20496,-5.78858 -9.18072,-8.77227 -2.25038,-2.64563 -4.61343,-5.19564 -6.65591,-7.98256 -1.05706,-1.4798 -1.61293,1.14951 -2.29518,1.83614 -0.70988,1.46734 -2.86843,2.83941 -4.01657,1.03283 -0.4155,-2.41879 2.17106,-3.68975 2.98373,-5.73795 0.92527,-1.12667 1.37208,-2.90272 2.75421,-3.4427 1.63329,1.24734 2.67492,3.2842 4.13128,4.81988 1.83747,2.5325 4.07288,4.8009 6.08226,7.22982 1.54228,1.88993 3.4196,3.59721 5.1881,5.39367 1.34125,0.96062 2.32765,2.22483 3.53352,3.09847 2.53879,2.1668 5.03488,4.38846 7.57406,6.54131 2.2359,1.95071 4.62697,3.68918 6.88556,5.6232 l -0.45904,0.11475 -0.45904,-0.11475 z']];
const BERG_GOUD = 'm 119.02061,94.440822 c -6.71892,-3.6861 -14.20961,-5.86369 -20.806925,-9.77369 -2.81719,-1.79502 -6.149366,-4.04649 -6.322017,-7.75436 0.368572,-4.4949 4.422604,-7.16295 8.272932,-8.54145 4.83795,-2.26243 10.26201,-3.36933 14.80392,-6.19686 1.96126,-1.55411 0.43249,-4.21745 -1.49189,-4.93464 -4.92923,-2.79975 -10.81388,-3.83736 -15.607232,-6.88553 -1.818769,-1.03955 -2.837639,-3.85233 -1.14759,-5.5768 2.189487,-2.75895 6.404842,-2.50127 9.065972,-4.6368 0.27089,-2.05417 -2.67746,-2.18823 -4.02476,-2.98373 -1.65612,-0.24295 -2.946115,-2.38498 -0.90988,-3.09846 2.98024,-1.19992 2.73284,0.0432 0.34427,1.03282 1.03163,1.02428 2.96037,1.09664 4.4756,1.95094 2.04304,0.40175 3.72146,2.81772 2.18043,4.70512 -2.24681,2.44732 -6.13481,2.10209 -8.492175,4.36084 -0.28493,2.36085 2.889075,2.72019 4.475605,3.56234 4.6126,1.74202 9.49239,3.07828 13.42681,6.07736 2.13449,1.63259 3.59893,4.55829 1.95087,7.11505 -2.23983,3.70088 -6.96952,4.5377 -10.71085,6.11596 -3.82449,1.49753 -8.03953,2.51117 -11.322898,5.01564 -2.269197,1.90967 -0.651467,5.29643 1.491863,6.54126 1.16637,0.85554 2.136195,1.48925 3.300295,1.95084 5.10889,2.66613 10.37052,4.43882 15.40776,7.00026 1.44443,0.82826 3.21514,1.34232 4.35843,2.52458 -0.8726,0.57086 -1.87092,2.00131 -2.71854,2.42931 z';
const BERG_PT = [[121.2, 92.0], [120.0, 92.0], [118.8, 92.2], [117.5, 91.6], [116.2, 91.0], [115.0, 90.4], [113.8, 89.8], [112.5, 89.2], [111.2, 88.7], [110.0, 88.2], [108.8, 87.6], [107.5, 87.1], [106.2, 86.6], [105.0, 86.0], [103.8, 85.4], [102.5, 84.8], [101.2, 84.2], [100.0, 83.6], [98.8, 82.8], [97.5, 82.0], [96.2, 81.0], [95.2, 79.8], [94.5, 78.5], [94.2, 77.2], [94.3, 76.0], [94.6, 74.8], [95.2, 73.5], [96.4, 72.3], [97.6, 71.5], [98.9, 70.8], [100.2, 70.2], [101.4, 69.7], [102.6, 69.2], [103.9, 68.7], [105.2, 68.2], [106.4, 67.8], [107.6, 67.4], [108.9, 66.9], [110.2, 66.4], [111.4, 66.0], [112.6, 65.4], [113.9, 64.8], [115.2, 64.2], [116.4, 63.4], [117.2, 62.1], [117.6, 60.8], [117.5, 59.6], [117.2, 58.4], [116.2, 57.1], [115.0, 56.2], [113.7, 55.4], [112.4, 54.8], [111.2, 54.2], [110.0, 53.7], [108.7, 53.2], [107.4, 52.8], [106.2, 52.3], [105.0, 51.8], [103.7, 51.4], [102.4, 50.8], [101.2, 50.3], [100.0, 49.7], [98.7, 49.0], [97.9, 47.7], [97.9, 46.4], [98.3, 45.2], [99.5, 44.2], [100.8, 43.6], [102.0, 43.2], [103.2, 42.8], [104.5, 42.3], [105.8, 41.7], [106.8, 40.7], [106.8, 39.4], [106.2, 38.2], [104.9, 37.6], [103.6, 37.0], [102.4, 36.6], [101.2, 36.0], [100.8, 34.8], [102.0, 34.1], [102.6, 33.8]];
const BERG_CUM = (() => { const c = [0]; for (let i = 1; i < BERG_PT.length; i++) c.push(c[i - 1] + Math.hypot(BERG_PT[i][0] - BERG_PT[i - 1][0], BERG_PT[i][1] - BERG_PT[i - 1][1])); return c; })();
const BERG_LEN = BERG_CUM[BERG_CUM.length - 1];
function bergPunt(t) {
  const d = Math.max(0, Math.min(1, t)) * BERG_LEN;
  for (let i = 1; i < BERG_PT.length; i++) if (d <= BERG_CUM[i]) {
    const a = BERG_PT[i - 1], b = BERG_PT[i], f = (d - BERG_CUM[i - 1]) / (BERG_CUM[i] - BERG_CUM[i - 1] || 1);
    return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
  }
  return BERG_PT[BERG_PT.length - 1];
}
const BERG_LIJN = 'M' + BERG_PT.map(p => p.join(' ')).join(' L');
/* De vlaggen beginnen onderaan. Pas vanaf zeven vlaggen reiken ze tot vlak onder de top; daarna schuiven ze dichter op elkaar. */
const bergT = (i, n) => 0.06 + 0.86 * (i + 0.5) / Math.max(n, 7);
function bergSvg(n, lit, opt) {
  opt = opt || {};
  const top = n ? bergT(n - 1, n) + 0.03 : 0, reveal = lit ? 1 : top;
  let vl = '';
  for (let i = 0; i < n; i++) {
    const [x, y] = bergPunt(bergT(i, n)), r = i % 2 === 0, nw = opt.nieuw === i ? ' nieuw' : '';
    vl += '<g class="bg-vl" data-i="' + i + '" transform="translate(' + x.toFixed(2) + ' ' + y.toFixed(2) + ') scale(.39)"><g class="bg-in' + nw + '">' +
      '<circle r="9" fill="url(#bgGlow)"/>' +
      '<line x1="0" y1="0" x2="0" y2="-17" stroke="#4a2a10" stroke-width="2.6" stroke-linecap="round" opacity=".7"/><line x1="0" y1="0" x2="0" y2="-17" stroke="#f3dc92" stroke-width="1.3" stroke-linecap="round"/>' +
      '<path d="' + (r ? 'M0 -17L12 -13L0 -9Z' : 'M0 -17L-12 -13L0 -9Z') + '" fill="url(#bgGold)" stroke="#4a2a10" stroke-width=".9" stroke-opacity=".7" stroke-linejoin="round"/>' +
      '<circle r="2.2" fill="#fff3d4"/>' +
      (opt.tap ? '<circle r="16" cy="-8" fill="transparent"/>' : '') + '</g></g>';
  }
  return '<svg class="bg-svg" viewBox="36 12 134 86"' + (opt.size ? ' width="' + opt.size + '" height="' + Math.round(opt.size * 86 / 134) + '"' : '') + ' xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Jouw berg met ' + n + (n === 1 ? ' vlag' : ' vlaggen') + '">' +
    '<defs><linearGradient id="bgGold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fbeab0"/><stop offset=".5" stop-color="#e3ba5a"/><stop offset="1" stop-color="#b8892f"/></linearGradient>' +
    '<linearGradient id="bgPadDim" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e3be62"/><stop offset="1" stop-color="#8c5720"/></linearGradient>' +
    '<linearGradient id="bgPad" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#d9a441"/><stop offset=".6" stop-color="#f6d98e"/><stop offset="1" stop-color="#fff0c4"/></linearGradient>' +
    '<radialGradient id="bgGlow"><stop offset="0" stop-color="#ffe9a8" stop-opacity=".95"/><stop offset="1" stop-color="#ffe9a8" stop-opacity="0"/></radialGradient>' +
    '<radialGradient id="bgTop"><stop offset="0" stop-color="#fff3d4" stop-opacity="1"/><stop offset=".35" stop-color="#f3d48a" stop-opacity=".6"/><stop offset="1" stop-color="#f3d48a" stop-opacity="0"/></radialGradient>' +
    '<mask id="bgMask" maskUnits="userSpaceOnUse" x="30" y="10" width="150" height="95"><path class="bg-licht" d="' + BERG_LIJN + '" fill="none" stroke="#fff" stroke-width="7.5" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="' + (BERG_LEN + 8).toFixed(1) + '" stroke-dashoffset="' + ((BERG_LEN + 8) * (1 - reveal)).toFixed(2) + '"/></mask></defs>' +
    (opt.noGlow ? '' : '<circle class="bg-topglow" cx="102.7" cy="21" r="' + (lit ? 26 : (10 + Math.min(14, Math.max(0, n - 6) * 1.6)).toFixed(1)) + '" fill="url(#bgTop)" opacity="' + (lit ? 1 : Math.min(0.95, 0.25 + Math.max(0, n - 6) * 0.09).toFixed(2)) + '"/>') +
    BERG_DELEN.map(p => '<path d="' + p[1] + '" fill="' + p[0] + '"/>').join('') +
    '<path d="' + BERG_GOUD + '" fill="url(#bgPadDim)" opacity=".5"/>' +
    (reveal ? '<path class="bg-goud" d="' + BERG_GOUD + '" fill="url(#bgPad)" mask="url(#bgMask)"/>' : '') +
    vl +
    (lit ? '<g transform="translate(102.7 20.4) scale(.39)"><g class="bg-ster"><path d="M0 -11L3 -3L11 0L3 3L0 11L-3 3L-11 0L-3 -3Z" fill="#fff3d4"/></g></g>' : '') +
    '</svg>';
}

/* De cheerleader: na elke vlag een zinnetje onder de berg. */
const BERG_CHEER = ['Daar staat je eerste vlag. Wat komt er nog meer boven?', 'Twee. Je bent lekker op weg.', 'Drie vlaggen al. Je pad begint te glanzen.', 'Vier. Er zit meer in dit jaar dan je dacht, hè?', 'Halverwege je tien. Ga zo door.', 'Zes. Kijk eens hoe ver het licht al komt.', 'Je pad licht op tot aan de top. En je bent nog niet klaar.', 'Acht. Nog twee en je hebt je tien.', 'Negen. Er is vast nog meer om te vieren.', 'Tien! Hoeveel kun jij er nog bij zetten?'];
const BERG_MEER = ['Je blijft maar gaan.', 'Er komt steeds meer boven, hè?', 'Je berg straalt steeds feller.', 'Dit jaar was rijker dan je dacht.'];
ENG.berg = (root, ctx) => {
  const B = state.berg = (state.berg && Array.isArray(state.berg.vlaggen)) ? state.berg : { vlaggen: [], klaar: false };
  const timers = [];
  const later = (fn, ms) => { const t = setTimeout(fn, ms); timers.push(t); return t; };
  ctx.onClose(() => timers.forEach(clearTimeout));
  root.innerHTML =
    '<p class="bg-vraag">Lukt het jou om minstens 10 dingen op je pad te zetten waar je trots op bent?</p>' +
    '<div class="bg-wrap"><div class="bg-berg"></div><p class="bg-teller" aria-live="polite"></p></div>' +
    '<div class="bg-end" hidden><h3>Kijk eens wat een jaar.</h3><p class="bg-sub">Al die lichtjes zijn van jou.</p>' +
    '<button class="btn big bg-save" type="button">Bewaar mijn berg</button><button class="btn ghost big bg-meer" type="button">Nog een vlag</button>' +
    '<p class="bg-terug">Je berg komt terug op 24 december.</p>' +
    '<div class="insight"><p><b>Weetje: klein wint van groot</b>Harvard-onderzoeker Teresa Amabile liet 238 mensen maandenlang elke dag een dagboek bijhouden, samen bijna 12.000 dagen. Wat gaf hun de meeste energie? Niet de grote doorbraken, maar kleine stapjes vooruit. Alleen: je merkt die stapjes pas als je ernaar kijkt.</p>' +
    '<p><b>Weetje: waarom vloog dit jaar zo voorbij?</b>Achteraf meet je brein tijd in herinneringen. Hoe minder momenten je terugziet, hoe korter een jaar voelt. Met elk vlaggetje dat je vandaag plant, voelt jouw 2026 een stukje langer.</p></div></div>' +
    '<div class="bg-form"><label for="bgIn" class="glab">Jouw succesmoment</label>' +
    '<input class="field" id="bgIn" type="text" maxlength="80" autocomplete="off" placeholder="Jouw succesmoment…">' +
    '<p class="bg-vb">Bijvoorbeeld: die dag dat alles klopte · een probleem opgelost dat niemand zag</p>' +
    '<button class="btn big bg-plant" type="button" disabled>Plant je vlag</button>' +
    '<button class="btn ghost big bg-klaar" type="button" hidden>Mijn berg is klaar</button></div>' +
    '<ul class="bg-lijst"></ul>';

  const wrap = $('.bg-wrap', root), holder = $('.bg-berg', root), teller = $('.bg-teller', root), form = $('.bg-form', root);
  const inp = $('#bgIn', root), plant = $('.bg-plant', root), klaar = $('.bg-klaar', root), lijst = $('.bg-lijst', root), end = $('.bg-end', root);
  let lit = !!B.klaar;

  function teken(nieuw) {
    const n = B.vlaggen.length;
    holder.innerHTML = bergSvg(n, lit, { nieuw: nieuw, tap: true });
    teller.textContent = n ? (n <= 10 ? BERG_CHEER[n - 1] : BERG_MEER[(n - 11) % BERG_MEER.length]) : '';
    $$('.bg-vl', holder).forEach(g => g.addEventListener('click', () => toast(B.vlaggen[+g.dataset.i])));
    lijst.innerHTML = '';
    B.vlaggen.slice().reverse().forEach((t, k) => {
      const i = n - 1 - k, li = h('li', '', '<span></span><button type="button" class="bg-x" aria-label="Haal deze vlag weg">×</button>');
      $('span', li).textContent = t;
      $('.bg-x', li).addEventListener('click', () => { B.vlaggen.splice(i, 1); bewaar(); teken(); });
      lijst.appendChild(li);
    });
    klaar.hidden = !n;
  }
  function voegToe() {
    const t = inp.value.trim(); if (!t) return;
    B.vlaggen.push(t); inp.value = ''; plant.disabled = true; bewaar();
    teken(B.vlaggen.length - 1); sparkle(wrap);
    const n = B.vlaggen.length;
    teller.classList.remove('nu'); void teller.offsetWidth; teller.classList.add('nu');
    if (n === 10) confetti(reduce ? 0 : 70);
  }
  /* Vuurwerk vanaf het eindpunt van het gouden pad, in een paar knallen na elkaar. */
  function confetti(many) {
    const sv = $('svg', holder); if (!sv || !many) return;
    const r = sv.getBoundingClientRect(), w = wrap.getBoundingClientRect();
    const ox = (102.6 - 36) / 134 * r.width + r.left - w.left, oy = (33.8 - 12) / 86 * r.height + r.top - w.top;
    const cols = ['#fff3d4', '#f1e3bd', '#e3ba5a', '#fff', '#b892e6', '#8fd3d1'];
    const knal = (aantal, vertraging) => later(() => {
      for (let i = 0; i < aantal; i++) {
        const a = Math.random() * Math.PI * 2, d = 50 + Math.random() * 110, p = document.createElement('i'); p.className = 'bg-vw';
        p.style.cssText = 'left:' + ox + 'px;top:' + oy + 'px;background:' + cols[i % cols.length] + ';--x:' + (Math.cos(a) * d).toFixed(0) + 'px;--y:' + (Math.sin(a) * d * 0.85).toFixed(0) + 'px;animation-duration:' + (1.3 + Math.random() * 0.8).toFixed(2) + 's';
        wrap.appendChild(p); later(() => p.remove(), 2400);
      }
    }, vertraging);
    knal(Math.round(many * 0.45), 0); knal(Math.round(many * 0.3), 420); knal(Math.round(many * 0.25), 850);
  }
  function toonEind(feest) {
    lit = true; B.klaar = true; bewaar();
    form.hidden = true; end.hidden = false; teken();
    if (feest) {
      wrap.classList.add('bg-feest'); confetti(reduce ? 0 : 150); sparkle(wrap);
      try { wrap.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' }); } catch (e) { }
    }
    ctx.finish('');
  }
  inp.addEventListener('input', () => { plant.disabled = !inp.value.trim(); });
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); voegToe(); } });
  plant.addEventListener('click', voegToe);
  klaar.addEventListener('click', () => toonEind(true));
  $('.bg-meer', root).addEventListener('click', () => { form.hidden = false; end.hidden = true; teken(); inp.focus(); });
  $('.bg-save', root).addEventListener('click', () => bergPoster(B.vlaggen));
  if (B.klaar && B.vlaggen.length) toonEind(false); else teken();
};

function bergPoster(vlaggen) {
  const W = 1080, H = 1350, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d');
  const bg = c.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#3a1a45'); bg.addColorStop(1, '#170a1f'); c.fillStyle = bg; c.fillRect(0, 0, W, H);
  c.textAlign = 'center'; c.fillStyle = '#f1e3bd'; c.font = '500 34px Inter, Arial, sans-serif'; if ('letterSpacing' in c) c.letterSpacing = '10px';
  c.fillText('MIJN BERG VAN 2026', W / 2, 120);
  if ('letterSpacing' in c) c.letterSpacing = '0px';
  const im = new Image();
  im.onload = () => {
    const bw = 900, bh = bw * 86 / 134, bx = (W - bw) / 2, by = 190, sc = bw / 134;
    const gx = bx + (102.7 - 36) * sc, gy = by + (21 - 12) * sc, gr = c.createRadialGradient(gx, gy, 0, gx, gy, 190);
    gr.addColorStop(0, 'rgba(255,243,212,1)'); gr.addColorStop(.35, 'rgba(243,212,138,.6)'); gr.addColorStop(1, 'rgba(243,212,138,0)');
    c.fillStyle = gr; c.beginPath(); c.arc(gx, gy, 190, 0, Math.PI * 2); c.fill();
    c.drawImage(im, bx, by, bw, bh);
    const lijst = vlaggen.slice(0, 6);
    c.font = 'italic 500 32px "Playfair Display", Georgia, serif'; c.fillStyle = '#f5eedf';
    const kort = t => { let k = t; while (c.measureText('✦  ' + k).width > 900 && k.length > 4) k = k.slice(0, -2); return k === t ? k : k.trim() + '…'; };
    lijst.forEach((t, i) => c.fillText('✦  ' + kort(t), W / 2, 905 + i * 52));
    if (vlaggen.length > 6) { const r = vlaggen.length - 6; c.fillStyle = '#d9b867'; c.font = '500 26px Inter, Arial, sans-serif'; c.fillText('en nog ' + r + (r === 1 ? ' vlag' : ' vlaggen'), W / 2, 905 + 6 * 52); }
    c.fillStyle = 'rgba(241,227,189,.85)'; c.font = '500 28px Inter, Arial, sans-serif'; if ('letterSpacing' in c) c.letterSpacing = '8px';
    c.fillText('TIMEBENDING®', W / 2, H - 50);
    cv.toBlob(b => {
      if (!b) { toast('Het plaatje maken lukte niet.'); return; }
      const file = new File([b], 'mijn-berg-2026.png', { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) { navigator.share({ files: [file] }).catch(() => { }); return; }
      const u = URL.createObjectURL(b), a = document.createElement('a'); a.href = u; a.download = 'mijn-berg-2026.png'; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(u), 4000); toast('Je berg wordt bewaard.');
    }, 'image/png');
  };
  im.onerror = () => toast('Het plaatje maken lukte niet.');
  im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(bergSvg(vlaggen.length, true, { size: 900, noGlow: true }));
}

ENG.invul = (root, ctx) => {
  root.innerHTML = '<p class="stem">Op 31 december kijk ik terug op…</p><label for="zin" class="glab">Jouw zin</label><input class="field" id="zin" type="text" maxlength="90" autocomplete="off" placeholder="bijvoorbeeld: meer middagen waarin niets hoefde"><button class="btn big" type="button" disabled>Sluit in</button>';
  const f = $('.field', root), btn = $('.btn', root);
  f.value = state.sentence || '';
  btn.disabled = !f.value.trim();
  f.addEventListener('input', () => { btn.disabled = !f.value.trim(); });
  btn.addEventListener('click', () => { state.sentence = f.value.trim(); ctx.finish(ctx.data.end); });
};

/* ---------- dag 5: post voor kerstavond ----------
   Een kaart met de kerstbal voorop. Achterop schrijft ze iets aan zichzelf. De kaart gaat in de envelop,
   krijgt het paarse zegel en reist naar kerstavond. Op 24 december opent ze dezelfde envelop in de finale. */
const PK = '/adventkalender/post/';
const PK_IN = 'translate(0px,84px) scale(.81)', PK_SUNK = 'translate(0px,111px) scale(.81)', PK_BIG = 'translate(0px,0px) scale(1)';
const PK_OPTS = ['Ik ben trots op je.', 'Kijk eens hoe ver je gekomen bent.', 'Je hebt het goed gedaan dit jaar.', 'Geniet van vanavond. Je hebt het verdiend.', 'Ik ben er altijd voor je.'];

function postStage(host, o) {
  host.innerHTML =
    '<div class="pk-stage"><div class="pk-snow" aria-hidden="true"></div><div class="pk-pool"></div>' +
    '<img class="pk-lay pk-back" src="' + PK + 'back.webp" alt="">' +
    '<div class="pk-scene"><div class="pk-card">' +
    '<div class="pk-face pk-front"><img src="' + PK + 'kaart.jpg" alt="Kerstkaart met een paarse kerstbal"></div>' +
    '<div class="pk-face pk-rear"><img class="pk-star" src="' + PK + 'star.webp" alt=""><textarea class="pk-ta" maxlength="110" placeholder="Mijn woorden voor jou..." aria-label="Jouw woorden op de kaart"></textarea><p class="pk-msg" hidden></p></div>' +
    '</div></div>' +
    '<img class="pk-lay pk-pocket" src="' + PK + 'pocket.webp" alt="">' +
    '<div class="pk-cw"><div class="pk-cwi"><img src="' + PK + 'closed.webp" alt="Verzegelde envelop"><div class="pk-seal"><img class="pk-sl" src="' + PK + 'seal.webp" alt=""><img class="pk-sr" src="' + PK + 'seal.webp" alt=""></div></div></div>' +
    '<div class="pk-flash"></div><div class="pk-fx"></div><div class="pk-sky"></div></div>' +
    '<p class="pk-hint"></p>';
  const q = s => $(s, host);
  const stage = q('.pk-stage'), scene = q('.pk-scene'), card = q('.pk-card'), ta = q('.pk-ta'), msg = q('.pk-msg');
  const back = q('.pk-back'), pocket = q('.pk-pocket'), cw = q('.pk-cw'), cwi = q('.pk-cwi'), seal = q('.pk-seal'), pool = q('.pk-pool'), fx = q('.pk-fx'), hint = q('.pk-hint');
  let busy = false, phase = 0;
  const A = (el, kf, op) => el.animate(kf, Object.assign({ fill: 'forwards', easing: 'cubic-bezier(.4,0,.2,1)' }, op)).finished;
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const snow = q('.pk-snow');
  if (!reduce) for (let i = 0; i < 22; i++) { const f = h('span'), s = 1.5 + Math.random() * 2.5; f.style.cssText = 'left:' + Math.random() * 100 + '%;width:' + s + 'px;height:' + s + 'px;background:' + (i % 3 ? '#e9cc8c' : '#f7eedb') + ';animation-duration:' + (6 + Math.random() * 6) + 's;animation-delay:' + (-Math.random() * 10) + 's'; snow.appendChild(f); }
  function burst(n, big) {
    if (reduce) return;
    for (let i = 0; i < n; i++) {
      const d = h('span'), a = Math.random() * 6.28, r = (big ? 70 : 40) + Math.random() * (big ? 120 : 70), s = 2 + Math.random() * 4;
      d.style.cssText = 'position:absolute;width:' + s + 'px;height:' + s + 'px;border-radius:50%;background:' + (i % 3 ? '#d9b56f' : '#fff4dc');
      fx.appendChild(d);
      A(d, [{ transform: 'translate(0,0)', opacity: 1 }, { transform: 'translate(' + Math.cos(a) * r + 'px,' + (Math.sin(a) * r - 20) + 'px) scale(.2)', opacity: 0 }], { duration: 1100 + Math.random() * 700, easing: 'cubic-bezier(.1,.6,.3,1)' }).then(() => d.remove());
    }
  }
  function ring() { const r = h('span', 'pk-ring'); fx.appendChild(r); A(r, [{ transform: 'scale(.6)', opacity: 1 }, { transform: 'scale(4.5)', opacity: 0 }], { duration: 1200 }).then(() => r.remove()); }
  const flash = () => A(q('.pk-flash'), [{ opacity: 0, transform: 'scale(.3)' }, { opacity: 1, transform: 'scale(1)', offset: .45 }, { opacity: 0, transform: 'scale(1.3)' }], { duration: 1300 });
  const toStage = () => { try { stage.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' }); } catch (e) { } };
  const layers = v => { back.style.opacity = v; pocket.style.opacity = v; };
  /* hoe meer ze schrijft, hoe kleiner de letters, zodat alles op de kaart past */
  function fit(el) { let s = 26; el.style.fontSize = s + 'px'; while (s > 13 && el.scrollHeight > el.clientHeight + 1) { s -= 1; el.style.fontSize = s + 'px'; } }
  ta.addEventListener('input', () => fit(ta));

  function sealedState() {
    phase = 9; scene.style.visibility = 'hidden'; card.classList.remove('pk-flip');
    cw.style.opacity = 1; seal.style.transform = 'scale(1)'; pool.style.opacity = 1; pool.classList.add('glow'); cwi.classList.add('float');
  }
  if (o.mode === 'write') {
    stage.classList.add('short'); hint.textContent = 'Tik op de kaart om hem om te draaien';
  } else {
    stage.classList.add(o.mode === 'open' ? 'open' : 'tall');
    msg.hidden = false; ta.hidden = true; msg.textContent = o.text || '';
    sealedState();
    if (o.mode === 'open') { cw.classList.add('tap'); cw.setAttribute('role', 'button'); cw.setAttribute('tabindex', '0'); cw.setAttribute('aria-label', 'Open de envelop'); hint.textContent = 'Tik op de envelop'; }
  }
  function flipToBack() { if (phase !== 0 || o.mode !== 'write') return; card.classList.add('pk-flip'); hint.textContent = ''; }
  ta.addEventListener('click', e => e.stopPropagation());
  scene.addEventListener('click', () => {
    if (o.mode === 'write' && phase === 0 && !card.classList.contains('pk-flip')) { flipToBack(); setTimeout(() => ta.focus({ preventScroll: true }), 700); }
    else if (phase === 10) card.classList.toggle('pk-flip');
  });

  async function intoEnvelope(text) {
    if (busy) return; busy = true; phase = 1;
    ta.readOnly = true; ta.blur(); hint.textContent = '';
    stage.classList.remove('short'); toStage();
    card.classList.remove('pk-flip'); await wait(1100);
    [back, pocket].forEach(el => A(el, [{ opacity: 0, transform: 'translateY(24px)' }, { opacity: 1, transform: 'translateY(0)' }], { duration: 800 }));
    await wait(300);
    await A(scene, [{ transform: PK_BIG }, { transform: PK_IN }], { duration: 1200, easing: 'cubic-bezier(.5,0,.2,1)' });
    burst(10); busy = false;
  }
  async function sealAndSend() {
    if (busy) return; busy = true; toStage();
    await A(scene, [{ transform: PK_IN }, { transform: PK_SUNK }], { duration: 900, easing: 'cubic-bezier(.5,0,.2,1)' });
    flash(); await wait(450);
    [back, pocket, scene].forEach(el => A(el, [{ opacity: 1 }, { opacity: 0 }], { duration: 500 }));
    await A(cw, [{ opacity: 0, transform: 'scale(.96)' }, { opacity: 1, transform: 'scale(1)' }], { duration: 600 });
    scene.style.visibility = 'hidden';
    await wait(250);
    await A(seal, [{ transform: 'scale(2.6) rotate(-30deg)', opacity: 0 }, { transform: 'scale(.86) rotate(4deg)', opacity: 1, offset: .65 }, { transform: 'scale(1) rotate(0)', opacity: 1 }], { duration: 750 });
    ring(); burst(30, true); await wait(1300);
    const star = h('span', 'pk-newstar'); q('.pk-sky').appendChild(star);
    await A(cw, [{ transform: 'translateY(0) scale(1)', opacity: 1 }, { transform: 'translateY(-14px) scale(1.04)', opacity: 1, offset: .25 }, { transform: 'translateY(-200px) scale(.04)', opacity: 0 }], { duration: 1800, easing: 'cubic-bezier(.5,0,.3,1)' });
    star.classList.add('on'); fx.style.top = '44px'; burst(18);
    stage.classList.add('gone');
    busy = false;
  }
  async function openIt() {
    if (o.mode !== 'open' || busy || phase !== 9) return; busy = true; hint.textContent = ''; cwi.classList.remove('float');
    await A(seal, [{ transform: 'scale(1)' }, { transform: 'scale(1.12)' }], { duration: 350 });
    A(q('.pk-sl'), [{ transform: 'none', opacity: 1 }, { transform: 'translate(-24px,50px) rotate(-38deg)', opacity: 0 }], { duration: 900, easing: 'cubic-bezier(.5,0,.8,.6)' });
    A(q('.pk-sr'), [{ transform: 'none', opacity: 1 }, { transform: 'translate(24px,54px) rotate(42deg)', opacity: 0 }], { duration: 900, easing: 'cubic-bezier(.5,0,.8,.6)' });
    burst(16); await wait(500); flash(); await wait(450);
    scene.style.visibility = 'visible'; fit(msg);
    A(scene, [{ transform: PK_SUNK, opacity: 0 }, { transform: PK_SUNK, opacity: 1 }], { duration: 500 });
    [back, pocket].forEach(el => A(el, [{ opacity: 0 }, { opacity: 1 }], { duration: 500 }));
    await A(cw, [{ opacity: 1 }, { opacity: 0 }], { duration: 500 }); cw.style.pointerEvents = 'none';
    await wait(300);
    await A(scene, [{ transform: PK_SUNK }, { transform: PK_IN }], { duration: 1400, easing: 'cubic-bezier(.3,0,.2,1)' });
    await A(scene, [{ transform: PK_IN }, { transform: 'translate(0px,-20px) scale(.81)' }], { duration: 1400, easing: 'cubic-bezier(.3,0,.2,1)' });
    [back, pocket, pool].forEach(el => A(el, [{ opacity: 1, transform: 'translateY(0)' }, { opacity: 0, transform: 'translateY(30px)' }], { duration: 900 }));
    await A(scene, [{ transform: 'translate(0px,-20px) scale(.81)' }, { transform: 'translate(0px,40px) scale(1)' }], { duration: 1100, easing: 'cubic-bezier(.3,0,.2,1)' });
    fit(msg); fx.style.top = '170px'; ring(); burst(34, true); phase = 10; busy = false;
    hint.textContent = 'Tik op de kaart om hem om te draaien';
    if (o.onOpened) o.onOpened();
  }
  cw.addEventListener('click', openIt);
  cw.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openIt(); } });
  layers(0);
  return { ta, fit: () => fit(ta), flipToBack, intoEnvelope, sealAndSend, isBusy: () => busy };
}

ENG.post = (root, ctx) => {
  const sent = !!state.post5 && (!bouwmodus || !!voorbeeld);
  root.innerHTML =
    '<div class="pk">' +
    '<p class="pk-lbl">Bericht aan de toekomst</p>' +
    '<h2 class="pk-ttl">Er komt post voor je<br>op kerstavond</h2>' +
    (sent ? '' : '<div class="pk-intro"><p class="pk-story">Stel je voor: het is kerstavond.<br>De lichtjes branden, het huis wordt stil<br>en er ligt een kaart op je te wachten.<br>Het handschrift herken je meteen.<br>Het is dat van jou.</p><p>Vandaag mag je hem schrijven. Wat wil jij jezelf laten weten, op het moment dat de feestdagen beginnen?</p></div>') +
    '<div class="pk-host"></div>' +
    '<div class="pk-p1"' + (sent ? ' hidden' : '') + '><p class="pk-err" aria-live="polite"></p>' +
    '<button class="pk-insp" type="button" aria-expanded="false">Of laat je inspireren<span aria-hidden="true">⌄</span></button>' +
    '<div class="pk-list">' + PK_OPTS.map(t => '<button class="pk-opt" type="button">' + esc(t) + '</button>').join('') + '</div>' +
    '<button class="btn big pk-b1" type="button">Stop je kaart in de envelop</button></div>' +
    '<div class="pk-p2" hidden><button class="btn big pk-b2" type="button">Verzegel en verstuur naar kerstavond</button></div>' +
    '<div class="pk-done"' + (sent ? '' : ' hidden') + '><p class="pk-dt">Onderweg door de tijd</p><p class="pk-dd">Je kaart reist nu naar kerstavond. Daar wacht hij op je.</p>' +
    '<div class="pk-wk"><p class="pk-wl">Wist je dat</p><p>Psycholoog Hal Hershfield zag in hersenscans dat we aan onszelf over tien jaar denken bijna zoals aan een ander persoon. Vandaag schrijf jij die ander alvast een kaart.</p></div></div>' +
    '</div>';
  const q = s => $(s, root);
  if (sent) { postStage(q('.pk-host'), { mode: 'sealed', text: state.post5 }); ctx.finish(''); return; }
  const st = postStage(q('.pk-host'), { mode: 'write' });
  if (state.post5klad) { st.ta.value = state.post5klad; st.fit(); }
  let weg5 = false; ctx.onClose(() => { const v = st.ta.value.trim(); if (!weg5 && v && v !== state.post5klad) { state.post5klad = v; bewaar(); } });
  const opts = $$('.pk-opt', root), err = q('.pk-err'), list = q('.pk-list'), insp = q('.pk-insp');
  insp.addEventListener('click', () => { const op = list.classList.toggle('open'); insp.classList.toggle('open', op); insp.setAttribute('aria-expanded', String(op)); });
  opts.forEach(b => b.addEventListener('click', () => {
    opts.forEach(x => x.classList.remove('sel')); b.classList.add('sel');
    st.ta.value = b.textContent; st.fit(); err.textContent = ''; st.flipToBack();
    setTimeout(() => { try { q('.pk-host').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' }); } catch (e) { } }, 300);
  }));
  st.ta.addEventListener('input', () => { err.textContent = ''; opts.forEach(x => { if (x.textContent !== st.ta.value) x.classList.remove('sel'); }); });
  q('.pk-b1').addEventListener('click', async () => {
    if (st.isBusy()) return;
    const t = st.ta.value.trim();
    if (!t) { err.textContent = 'Tik op de kaart en schrijf je woorden, of laat je inspireren.'; return; }
    q('.pk-p1').hidden = true;
    await st.intoEnvelope(t);
    q('.pk-p2').hidden = false;
  });
  q('.pk-b2').addEventListener('click', async () => {
    if (st.isBusy()) return;
    q('.pk-p2').hidden = true;
    weg5 = true; state.post5 = st.ta.value.trim(); delete state.post5klad; bewaar();
    await st.sealAndSend();
    q('.pk-done').hidden = false;
    ctx.finish('');
  });
};

/* Dag 24: de finale staat in een eigen map (dag24/) en draait schermvullend in het luikje.
   Hij bouwt zich op uit wat iemand echt gedaan heeft (dag24/echt.js leest deze toestand). Wat ze niet speelde, komt er niet in. */
ENG.finale = (root, ctx) => {
  const vergeten = Object.keys(DAYS).map(Number).filter(d => d < 24 && !DAYS[d].loose && !state.opened[d] && d <= today).map(d => [d, DAYS[d].title.replace(/\.$/, '')]);
  let gal = {}; try { gal = (JSON.parse(localStorage.getItem(GAL_KEY) || 'null') || {}).items || {}; } catch (e) { }
  const MND = ['Januari', 'Februari', 'Maart', 'April', 'Mei', 'Juni', 'Juli', 'Augustus', 'September', 'Oktober', 'November', 'December'];
  const fotos = MND.flatMap((m, i) => ['a', 'b'].map(k => gal['m' + (i + 1) + k]).filter(x => x && /^(data:image\/|\/adventkalender\/dag24\/img\/)/.test(x.img || '')).map(x => [m, x.img, String(x.line || '').trim()]));
  let papier = null;
  const opruimen = () => { if (papier) { papier.forEach(e => e.remove()); papier = null; } };
  /* printen gaat vanaf de kalender zelf, zodat er ook op een telefoon alleen het kompas uit de printer komt */
  const print = (html, css) => {
    opruimen();
    const vak = h('div'), stijl = h('style'); vak.id = 'papier24';
    stijl.textContent = '@page{size:A4;margin:0}@media screen{#papier24{position:absolute;left:-9999px;top:0;width:210mm}}@media print{html,body{height:auto!important;overflow:visible!important;background:#fff!important;margin:0!important;padding:0!important}body>*:not(#papier24){display:none!important}body::before,body::after{display:none!important}#papier24{display:block!important}}';
    const S = vak.attachShadow({ mode: 'open' });
    S.innerHTML = '<style>' + css.replace(':root', ':host').replace('body{', '.rol{') + '</style><div class="rol">' + html.replace(/src="img\//g, 'src="/adventkalender/dag24/img/') + '</div>';
    document.head.appendChild(stijl); document.body.appendChild(vak); papier = [vak, stijl];
    return Promise.all(Array.from(S.querySelectorAll('img')).map(i => i.decode ? i.decode().catch(() => { }) : 0)).then(() => document.fonts ? document.fonts.ready : 0).then(() => {
      try { fr.contentWindow.papierPas(S); } catch (e) { }
      const naam = document.title; document.title = 'Mijn kompas voor 2027';
      addEventListener('afterprint', () => { document.title = naam; }, { once: true });
      window.print(); setTimeout(() => { document.title = naam; }, 60000);
    });
  };
  window.__dag24 = {
    state: state, fotos: fotos, vergeten: vergeten, proef: voorbeeld ? 'voorbeeld_' + voorbeeld : preview ? 'bouw' : '', print: print,
    klaar() { state.done[24] = true; bewaar(); },
    dicht() { closeSheet(); },
    ronde: ronde24,
    open(d, ronde) { const door = $('.box[data-day="' + d + '"]', grid); closeSheet(); if (door) setTimeout(() => { ronde24 = !!ronde; openDay(d, door); }, 750); }
  };
  ronde24 = false;
  const fr = h('iframe', 'fin24'); fr.title = 'Jouw kompas voor 2027'; fr.allow = 'autoplay; screen-wake-lock'; fr.src = '/adventkalender/dag24/index.html';
  ctx.sheet.classList.add('fin-aan'); ctx.sheet.appendChild(fr);
  ctx.onClose(() => { opruimen(); setTimeout(() => { ctx.sheet.classList.remove('fin-aan'); delete window.__dag24; }, 700); });
};

/* ---------- voorproef-knoppen ---------- */
function setToday(n) { today = Math.max(1, Math.min(24, n)); refreshDoors(); }
$('#dayMinus').addEventListener('click', () => setToday(today - 1));
$('#dayPlus').addEventListener('click', () => setToday(today + 1));
$('#testch').addEventListener('click', () => {
  closeSheet(); window.__challengeTest = 72;
  setTimeout(() => { const door = $('.box[data-day="1"]'); if (door) openDay(1, door); }, 150);
  toast('Zo ziet iemand dag 1 die door een vriendin met 72 punten is uitgedaagd.');
});
/* twee voorbeeldklanten: de een vulde alles in, bij de ander zijn o.a. Je intentie en Wheel of Life nog leeg */
const voorbeeldStand = vol => {
  const ja = d => Object.fromEntries(d.map(x => [x, true])), gedaan = vol ? Array.from({ length: 23 }, (_, i) => i + 1) : [1, 2, 3, 5, 6, 7, 8, 9, 11, 12, 13, 16, 18, 19, 20, 23];
  const rest = vol ? { intentie: { voornemen: 'Minder werken', tekst: 'Ik leef mijn dagen in een tempo dat bij mij past.', dag: 15 }, zon: { tekst: 'Dat ik de piano mis.' }, kompas3: { kaart: ['Terugtrekken', 'Thuis', 'Licht'], note: '', dag: 8 },
    wiel: { soort: 'life', laatst: 'life', life: { namen: ['Gezondheid', 'Financiën', 'Relaties', 'Mindset', 'Emoties', 'Doel en Missie', 'Passie', 'Zingeving', 'Spiritualiteit en Verbondenheid'], s1: [6, 7, 8, 7, 6, 7, 3, 7, 6], s2: [7, 7, 8, 8, 6, 7, 4, 7, 7], dag: 10 } },
    uitnodiging: { days: ['24', '26'], mood: 'mensen', masks: [0, 2], tijden: {}, sent: true } } : {};
  return { ...rest, opened: ja(gedaan.concat(10)), done: ja(gedaan), minute: [57.2, 60.02], berg: { vlaggen: vol ? ['Verhuisd naar het huis bij het bos', 'Elke week gewandeld', 'Om hulp gevraagd', 'Nee gezegd tegen een klus die niet paste', 'Mijn eerste workshop gegeven', 'Weer piano gespeeld', 'Een week vakantie zonder laptop'] : ['Verhuisd', 'Elke week gewandeld', 'Om hulp gevraagd'], klaar: true }, post5: 'Lieve jij, je hebt het goed gedaan. Geniet van vanavond.',
    kernwaarden: { 7: { done: true, woorden: ['Gezondheid', 'Vrijheid', 'Liefde', 'Rust', 'Plezier', 'Vertrouwen', 'Verbinding', 'Eerlijkheid', 'Groei', 'Creativiteit'], zin: 'Met gezondheid, vrijheid en liefde krijg je rust, plezier en vertrouwen. Dat leidt tot verbinding, eerlijkheid en groei, en dat levert jou creativiteit op.', geheugen: 'GeVeL' } },
    kompas1: { kaart: ['Vieren'], note: '', dag: 8 }, beweging: { stof: 'fluweel', woorden: 'Dat het vanzelf met me meebeweegt.', dag: 11 }, droomwoord: 'Vrijheid', droomnote: 'Een huis met land eromheen, en elke ochtend eerst naar buiten.',
    weerstand: { fav: [2], stem: 'Straks vinden ze me egoïstisch.', om: 'Als ik goed voor mezelf zorg, hebben zij daar ook iets aan.', stap: '' }, sfeer: { code: 'Cocktail', woorden: 'Op vrijdag weer schilderen, aan de keukentafel.', dag: 18 },
    twee: { zin: 'Als ik goed voor mezelf zorg, hebben zij daar ook iets aan.', verschuift: 'Dan plan ik mijn eigen tijd als eerste in.', stap: 'Op woensdag de telefoon in de la.' }, stap23: { tekst: 'De piano laten stemmen.', dag: 23 } };
};
(() => {
  const k = $('#voorb'), k2 = $('#voorbvol'), u = new URL(location.href); if (!k || !k2 || !preview) return;
  const start = async soort => {
    const vol = soort === 'vol', st = voorbeeldStand(vol); k.disabled = k2.disabled = true;
    /* de verjaardagsbrief wordt echt verzegeld, net als bij een klant */
    if (vol) try { const a = await fetch('/api/adventkalender-brief', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ tekst: 'Lieve ik, gefeliciteerd. Ik ben trots op je.', dag: 14, maand: 6 }) }), d = await a.json(); if (d.code) st.verjaardag = { code: d.code, op: d.op, dag: d.dag, klad: '' }; } catch (e) { }
    nietBewaren = true;
    try {
      localStorage.setItem(VOORBEELD_KEY[soort], JSON.stringify(st)); localStorage.removeItem('ak_dag24_plek_voorbeeld_' + soort);
      const it = {}; if (vol) [[1, 'blij', 'De eerste sneeuw'], [2, 'licht', 'Een avond buiten'], [3, 'thuis', 'Thuis'], [4, 'verb', 'Even samen'], [5, 'vieren', 'Proost op dit jaar'], [6, 'magie', 'Lichtjes in de tuin'], [7, 'rust', 'Een ochtend zonder haast'], [8, 'nu', 'Gewoon nu'], [9, 'kamer', 'Mijn plek'], [10, 'liefde', 'Samen op de bank'], [11, 'ritme', 'Elke dinsdag wandelen'], [12, 'vuur', 'Bij het vuur']].forEach(([m, b, z]) => { it['m' + m + 'a'] = { img: '/adventkalender/dag24/img/' + b + '.jpg', line: z }; });
      localStorage.setItem('tbk-galerij-voorbeeld-' + soort, JSON.stringify({ route: vol ? 'jaar' : null, per: 1, items: it }));
    } catch (e) { }
    nietBewaren = true; u.searchParams.set('preview', 'kirsten-bouwt'); u.searchParams.set('voorbeeld', soort); location.href = u.href;
  };
  const KNOP = { vol: 'Voorbeeld: alles ingevuld', deels: 'Voorbeeld: niet alles ingevuld' };
  /* het voorbeeld vult zichzelf altijd helemaal, ook als je het via een link opent of het nog van eerder bewaard staat */
  if (voorbeeld) { let mist = false; try { mist = !localStorage.getItem(VOORBEELD_KEY[voorbeeld]) || !localStorage.getItem('tbk-galerij-voorbeeld-' + voorbeeld) || localStorage.getItem('ak_voorbeeld_versie_' + voorbeeld) !== '3'; if (mist && !sessionStorage.getItem('ak_vb_bezig')) { sessionStorage.setItem('ak_vb_bezig', '1'); localStorage.setItem('ak_voorbeeld_versie_' + voorbeeld, '3'); start(voorbeeld); return; } sessionStorage.removeItem('ak_vb_bezig'); } catch (e) { } }
  if (voorbeeld) { k.textContent = 'Terug naar mijn eigen antwoorden'; k2.textContent = KNOP[voorbeeld === 'vol' ? 'deels' : 'vol']; setTimeout(() => toast('Het voorbeeld staat klaar. Tik op luikje 24.'), 900); }
  k.addEventListener('click', () => { if (voorbeeld) { u.searchParams.delete('voorbeeld'); location.href = u.href; } else start('deels'); });
  k2.addEventListener('click', () => start(voorbeeld === 'vol' ? 'deels' : 'vol'));
})();
$('#to24').addEventListener('click', () => { setToday(24); toast('Het is 24 december. Het overzicht staat klaar.'); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeSheet(); });
/* uitgedaagd via link: ?score=NN opent meteen dag 1 */
(function () {
  const sc = parseFloat(new URLSearchParams(location.search).get('score'));
  if (isFinite(sc) && sc >= 0 && sc <= 100) setTimeout(() => { const door = $('.box[data-day="1"]'); if (door && today >= 1) openDay(1, door); }, 500);
  if (gastKaart) setTimeout(() => { const door = $('.box[data-day="2"]'); if (door) openDay(2, door); }, 500);
})();

/* ---------- de levende nacht ---------- */
const sky = $('#sky'), front = $('#snowfront');
const g = sky.getContext('2d'), gf = front.getContext('2d');
let W = 0, H = 0, stars = [], flakes = [], bigs = [], ridges = [];
let speed = 1, target = 1, phase = 0.2, vt = 0, tnow = 0, last = performance.now(), wind = 0, lastFx = 0, fxSpeed = 1;

function column(c1, c2) {
  const c = document.createElement('canvas'); c.width = 1; c.height = 128;
  const x = c.getContext('2d'), gr = x.createLinearGradient(0, 0, 0, 128);
  gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.35, c1); gr.addColorStop(0.7, c2); gr.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = gr; x.fillRect(0, 0, 1, 128); return c;
}
const AUR = [column('rgba(110,64,200,.95)', 'rgba(212,175,106,.35)'), column('rgba(222,186,110,.85)', 'rgba(91,51,166,.3)')];
const PAL = [
  { t: [42, 20, 86], m: [90, 47, 143], b: [201, 138, 69] },
  { t: [8, 5, 16], m: [26, 13, 51], b: [58, 29, 107] },
  { t: [28, 15, 61], m: [74, 44, 122], b: [224, 179, 106] }
];
function mix(a, b, k) { return a.map((v, i) => v + (b[i] - v) * k); }
function palAt(p) {
  p = ((p % 1) + 1) % 1; const s = p * 3, i = Math.floor(s), k = s - i, e = k * k * (3 - 2 * k);
  const A = PAL[i % 3], B = PAL[(i + 1) % 3];
  return { t: mix(A.t, B.t, e), m: mix(A.m, B.m, e), b: mix(A.b, B.b, e) };
}
function nightAt(p) { p = ((p % 1) + 1) % 1; const d = Math.abs(p - 0.34), dd = Math.min(d, 1 - d); return Math.max(0, 1 - dd / 0.34); }
function rgb(c, a) { return 'rgba(' + (c[0] | 0) + ',' + (c[1] | 0) + ',' + (c[2] | 0) + ',' + (a == null ? 1 : a) + ')'; }
const rnd = (a, b) => a + Math.random() * (b - a);

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  W = window.innerWidth; H = window.innerHeight;
  [sky, front].forEach(c => { c.width = W * dpr; c.height = H * dpr; });
  g.setTransform(dpr, 0, 0, dpr, 0, 0); gf.setTransform(dpr, 0, 0, dpr, 0, 0);
  const sc = Math.max(0.7, Math.min(2, W / 450));
  stars = []; for (let i = 0; i < 150; i++) stars.push({ x: rnd(0, W), y: rnd(0, H * 0.72), r: rnd(0.4, 1.5), ph: rnd(0, 6.28), tw: rnd(0.8, 2.6) });
  flakes = [];
  [[70, 0.8, 1.6, 18, 34, 0.55], [46, 1.4, 2.4, 34, 52, 0.7], [26, 2, 3.2, 52, 76, 0.85]].forEach(L => {
    for (let i = 0; i < Math.round(L[0] * sc); i++) flakes.push({ x: rnd(0, W), y: rnd(0, H), r: rnd(L[1], L[2]), v: rnd(L[3], L[4]) * 0.4, ph: rnd(0, 6.28), amp: rnd(6, 20), a: L[5] });
  });
  bigs = []; for (let i = 0; i < Math.round(24 * sc); i++) bigs.push({ x: rnd(0, W), y: rnd(0, H), r: rnd(2.6, 5.4), v: rnd(30, 52), ph: rnd(0, 6.28), amp: rnd(14, 34) });
  ridges = [0, 1].map(k => { const pts = []; for (let x = -30; x <= W + 30; x += 20) pts.push(Math.sin(x * 0.006 + k * 3) * 0.5 + Math.sin(x * 0.017 + k * 7) * 0.3 + Math.sin(x * 0.041 + k) * 0.2); return pts; });
}

function drawSky(dt) {
  const P = palAt(phase), n = nightAt(phase), sy = window.scrollY || 0;
  const gr = g.createLinearGradient(0, 0, 0, H);
  gr.addColorStop(0, rgb(P.t)); gr.addColorStop(0.55, rgb(P.m)); gr.addColorStop(1, rgb(P.b));
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  if (n > 0.2) {
    g.globalAlpha = (n - 0.2) / 0.8 * 0.55;
    AUR.forEach((col, k) => {
      for (let x = 0; x < W; x += 4) {
        const y0 = H * (0.1 + 0.05 * k) + Math.sin(x * 0.011 + vt * 0.3 + k * 2.1) * 38 - sy * 0.03;
        const hh = 130 + 70 * Math.sin(x * 0.017 - vt * 0.25 + k);
        g.drawImage(col, 0, 0, 1, 128, x, y0, 4.5, hh);
      }
    });
    g.globalAlpha = 1;
  }
  const sb = 0.3 + 0.7 * n;
  stars.forEach(s => {
    const a = sb * (0.55 + 0.45 * Math.sin(vt * s.tw + s.ph));
    g.fillStyle = 'rgba(255,244,214,' + a.toFixed(3) + ')'; g.beginPath(); g.arc(s.x, s.y - sy * 0.02, s.r, 0, 6.2832); g.fill();
  });
  const mp = ((phase % 1) + 1) % 1, mx = W * (0.12 + 0.76 * mp), my = H * (0.2 - 0.1 * Math.sin(Math.PI * mp)) - sy * 0.04, ma = 0.3 + 0.7 * n;
  const mg = g.createRadialGradient(mx, my, 4, mx, my, 90); mg.addColorStop(0, 'rgba(246,231,184,' + (0.4 * ma) + ')'); mg.addColorStop(1, 'rgba(246,231,184,0)');
  g.fillStyle = mg; g.beginPath(); g.arc(mx, my, 90, 0, 6.2832); g.fill();
  g.globalAlpha = ma; g.fillStyle = '#F6E7B8'; g.beginPath(); g.arc(mx, my, 22, 0, 6.2832); g.fill();
  g.fillStyle = 'rgba(190,165,110,.35)'; [[-7, -5, 5], [6, 4, 6], [-2, 10, 3]].forEach(c => { g.beginPath(); g.arc(mx + c[0], my + c[1], c[2], 0, 6.2832); g.fill(); }); g.globalAlpha = 1;
  const dark = mix(P.m, [6, 3, 14], 0.78);
  ridges.forEach((pts, k) => {
    const base = H * (0.6 + 0.1 * k) - sy * (0.03 + 0.03 * k), amp = H * (0.12 - 0.03 * k);
    g.fillStyle = rgb(mix(dark, [4, 2, 9], k * 0.5)); g.beginPath(); g.moveTo(-30, H + 40);
    pts.forEach((v, i) => g.lineTo(-30 + i * 20, base - v * amp)); g.lineTo(W + 30, H + 40); g.closePath(); g.fill();
  });
  g.fillStyle = 'rgba(255,255,255,1)';
  flakes.forEach(f => {
    f.y += f.v * speed * dt; f.x += (Math.sin(vt * 0.8 + f.ph) * f.amp + wind) * dt;
    if (f.y > H + 6) { f.y = -6; f.x = rnd(0, W); } else if (f.y < -6) { f.y = H + 6; f.x = rnd(0, W); }
    if (f.x > W + 6) f.x = -6; else if (f.x < -6) f.x = W + 6;
    g.globalAlpha = f.a; g.beginPath(); g.arc(f.x, f.y, f.r, 0, 6.2832); g.fill();
  });
  g.globalAlpha = 1;
}
function drawFront(dt) {
  gf.clearRect(0, 0, W, H); gf.fillStyle = 'rgba(255,255,255,.62)'; gf.shadowColor = 'rgba(255,255,255,.9)'; gf.shadowBlur = 8;
  bigs.forEach(f => {
    f.y += f.v * speed * dt; f.x += (Math.sin(vt * 0.7 + f.ph) * f.amp + wind * 1.6) * dt;
    if (f.y > H + 8) { f.y = -8; f.x = rnd(0, W); } else if (f.y < -8) { f.y = H + 8; f.x = rnd(0, W); }
    if (f.x > W + 8) f.x = -8; else if (f.x < -8) f.x = W + 8;
    gf.beginPath(); gf.arc(f.x, f.y, f.r, 0, 6.2832); gf.fill();
  });
  gf.shadowBlur = 0;
}

/* klok, lichtjes en rook */
const NS = 'http://www.w3.org/2000/svg';
function svgEl(tag, attrs, parent) { const e = document.createElementNS(NS, tag); Object.keys(attrs).forEach(k => e.setAttribute(k, attrs[k])); if (parent) parent.appendChild(e); return e; }
(function buildDecor() {
  const tiers = $('#tiers'), gar = $('#garlands'), lights = $('#lights');
  const T = [[112, 215], [158, 285], [205, 355], [252, 430], [305, 500], [362, 568]];
  T.slice().reverse().forEach(([top, bot]) => {
    const hb = 10 + (bot - 118) * 0.46 + 12, n = Math.max(3, Math.round(2 * hb / 40)), w = 2 * hb / n;
    let d = 'M230 ' + top + ' L' + (230 - hb) + ' ' + (bot - 8), rim = 'M' + (230 - hb) + ' ' + (bot - 8);
    for (let i = 0; i < n; i++) { const x1 = 230 - hb + w * i, seg = ' Q' + (x1 + w / 2).toFixed(1) + ' ' + (bot + 16) + ' ' + (x1 + w).toFixed(1) + ' ' + (bot - 8); d += seg; rim += seg; }
    d += ' L230 ' + top + 'Z';
    svgEl('path', { d, fill: 'url(#bough)', stroke: '#0b2218', 'stroke-width': 1.5, 'stroke-linejoin': 'round' }, tiers);
    svgEl('path', { d: rim, fill: 'none', stroke: '#F3F0F8', 'stroke-width': 4.5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', transform: 'translate(0 -3)', opacity: 0.95 }, tiers);
    svgEl('path', { d: 'M230 ' + (top + 3) + ' L' + (230 - hb + 6) + ' ' + (bot - 14) + ' M230 ' + (top + 3) + ' L' + (230 + hb - 6) + ' ' + (bot - 14), fill: 'none', stroke: '#F3F0F8', 'stroke-width': 3, 'stroke-dasharray': '12 20', 'stroke-linecap': 'round', opacity: 0.6 }, tiers);
  });
  const cols = ['#F6C86A', '#fff1c4', '#EBCF92', '#F3F0F8']; let idx = 0;
  [196, 252, 314, 376, 438, 494].forEach(gy => {
    const hw = 10 + (gy - 118) * 0.46 - 2, x1 = 230 - hw, x2 = 230 + hw, cy = gy + 52;
    svgEl('path', { d: 'M' + x1 + ' ' + gy + ' Q230 ' + cy + ' ' + x2 + ' ' + gy, fill: 'none', stroke: '#D4AF6A', 'stroke-width': 2.4, 'stroke-linecap': 'round', opacity: 0.9 }, gar);
    const n = Math.floor(2 * hw / 17);
    for (let i = 0; i <= n; i++) {
      const t = i / n, x = (1 - t) * (1 - t) * x1 + 2 * (1 - t) * t * 230 + t * t * x2, y = (1 - t) * (1 - t) * gy + 2 * (1 - t) * t * cy + t * t * gy + 3;
      const c = cols[idx % 4], gg = svgEl('g', { class: 'bulb', style: '--i:' + idx }, lights); idx++;
      svgEl('circle', { cx: x.toFixed(1), cy: y.toFixed(1), r: 5.5, fill: c, opacity: 0.28 }, gg); svgEl('circle', { cx: x.toFixed(1), cy: y.toFixed(1), r: 2.2, fill: c }, gg);
    }
  });
})();
const root = document.documentElement;
const hAf = $('#hAf'), hAb = $('#hAb'), hBf = $('#hBf'), hBb = $('#hBb');
function helix(phi, front) {
  let d = '', pen = false;
  for (let i = 0; i <= 150; i++) {
    const y = 134 - i * 0.37, t = (134 - y) / 56, r = 13 * (1 - t) + 1.2, a = phi + y * 0.3, x = 230 + r * Math.sin(a), ok = front ? Math.cos(a) > 0 : Math.cos(a) <= 0;
    if (ok) { d += (pen ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1); pen = true; } else pen = false;
  }
  return d;
}
const swirl = $('#swirl');
function swirlD(rot) { let d = ''; for (let i = 0; i <= 90; i++) { const t = i / 90, r = 4 + 34 * t, a = rot + t * Math.PI * 4.6; d += (i ? 'L' : 'M') + (230 + r * Math.cos(a)).toFixed(1) + ' ' + (58 + r * Math.sin(a) * 0.9).toFixed(1); } return d; }
function hands() { swirl.setAttribute('d', swirlD(-vt * 0.25)); const p = vt * 0.9; hAf.setAttribute('d', helix(p, true)); hAb.setAttribute('d', helix(p, false)); hBf.setAttribute('d', helix(p + Math.PI, true)); hBb.setAttribute('d', helix(p + Math.PI, false)); }
function fx(now) {
  if (now - lastFx < 100) return; lastFx = now;
  const a = Math.max(0.3, Math.abs(speed));
  if (Math.abs(a - fxSpeed) > 0.05) { fxSpeed = a; root.style.setProperty('--tw', Math.max(0.25, Math.min(6, 2.6 / a)) + 's'); root.style.setProperty('--smoke', Math.max(0.8, Math.min(12, 6 / a)) + 's'); }
}
function frame(now) {
  if (sheet.classList.contains('show') || document.hidden) { last = now; requestAnimationFrame(frame); return; }
  const dt = Math.min(0.05, (now - last) / 1000); last = now; tnow += dt;
  speed += (target - speed) * (1 - Math.exp(-dt * 1.2));
  phase += dt * speed / 120; vt += dt * speed;
  drawSky(dt); drawFront(dt); fx(now);
  requestAnimationFrame(frame);
}

window.addEventListener('pointermove', e => { wind = (e.clientX / (window.innerWidth || 1) - 0.5) * 36; });
window.addEventListener('resize', resize);

resize();
buildGrid(); guestBar();
if (reduce) { drawSky(0); drawFront(0); hands(); } else { requestAnimationFrame(t => { last = t; requestAnimationFrame(frame); }); }
})();
