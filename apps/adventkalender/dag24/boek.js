/* Het kompasboek: haar kompas, om heel 2027 in te bladeren. Elke zin weet waar hij vandaan komt. */
{
const q = s => document.querySelector(s), esc = t => String(t).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const j = (dag, h, k) => '<div class="b j ' + (k || '') + '" data-b="Haar antwoord van dag ' + dag + '">' + h + '</div>';
const m = (dag, h, k) => '<div class="b m ' + (k || '') + '" data-b="Jouw tekst uit dag ' + dag + '">' + h + '</div>';
const v = (h, k) => '<div class="b v ' + (k || '') + '" data-b="Nieuwe vaste tekst">' + h + '</div>';
const cit = t => '<p class="cit' + (t.length > 80 ? ' lang' : t.length < 16 ? ' kort' : '') + '">' + esc(t) + '</p>';
const vraag = t => v('<p class="vr">' + t + '</p>');
const D24 = window.DAG24 || null; let pag = [];
let persoonlijk = true; /* alleen in de preview: de persoonlijke en de vaste versie vergelijken */
const feit = ([dag, l, t, s]) => j(dag, '<p class="kl">' + l + '</p>' + (s === 'lijst' ? '<ul class="vl">' + t.split('\n').map(x => '<li>' + esc(x) + '</li>').join('') + '</ul>' : '<p class="ft' + (t.length > 110 ? ' lg' : '') + '">' + esc(t) + '</p>'));
/* Alles onder elkaar. Elk deel begint met een beeld van goudstof, dat ontstaat zodra je er aankomt. */
/* bovenaan staat van een lang antwoord het begin; helemaal staat het verderop, en een tik brengt je erheen */
const begin = t => { if (t.length <= 125) return t; const p = t.slice(0, 115).search(/[.!?][^.!?]*$/); return p > 30 ? t.slice(0, p + 1) : t.slice(0, 110).replace(/[\s,;]+\S*$/, '') + '…'; };
const VORM = ['', 'berg', 'spiraal', 'jurk', 'water', 'ster', 'ring'];
/* wat haar kompas nog rijker maakt: alleen luikjes die hier iets toevoegen, en hooguit drie tegelijk */
const TEL = ['', 'één', 'twee', 'drie', 'vier', 'vijf', 'zes', 'zeven', 'acht', 'negen', 'tien', 'elf'];
const nog = () => { const L = D24 ? D24.mist : [], n = L.length; return !D24 ? '' : !n ? '<p class="heel">✦ Je kompas is compleet ✦</p>' : '<div class="nog"><h3>Je kompas kan nog rijker</h3><p>' + (n === 1 ? 'Er ligt nog één cadeau dat er iets aan toevoegt. Open het' : 'Er liggen nog ' + TEL[n] + ' cadeaus die er iets aan toevoegen. Open ze') + ' wanneer jij wilt, je kompas groeit vanzelf mee.</p>' + L.slice(0, 3).map(([d, t]) => '<button type="button" data-cadeau="' + d + '"><i>✦</i><span>' + esc(t) + '</span><i>›</i></button>').join('') + '</div>'; };
function maak() {
  const V = VERDIEPING(), al = (t, eigen) => '<div class="b ' + (eigen ? 'p" data-b="Persoonlijk, geschreven door AI' : 'v" data-b="Nieuwe vaste tekst') + '">' + t.map(x => '<p class="lo">' + esc(x) + '</p>').join('') + '</div>';
  const kop = (t, i) => '<div class="mot" data-v="' + VORM[i] + '"></div><h2>' + t + '</h2>';
  pag = [
    { t: 'Mijn kompas', c: 'een', h: '<h2>Mijn kompas voor 2027</h2><img class="roos" id="roosbeeld" alt="Jouw kompasroos"><div class="int">' + (HAAR.intentie ? v('<p class="kl">Mijn intentie</p>') + j(15, cit(HAAR.intentie)) : '') + '</div>' + nog() + '<ol class="acht">' + KOMPAS().filter(x => x[2]).map(x => '<li><button type="button" data-ga="V' + x[3] + '"><span class="nrr">✦</span><span><b>' + x[1] + '</b>' + j(x[0], '<span class="a">' + esc(begin(x[2])) + '</span>') + '</span></button></li>').join('') + '</ol><button type="button" class="knop bew">Bewaar mijn kompas</button><button type="button" class="omlaag" data-ga="1" aria-label="Verder naar beneden"><i></i></button>' },
    ...V.map((p, i) => { const eigen = p.eigen && persoonlijk; return { n: p.n, t: p.t, c: 'dp', h: kop(p.t, p.n) + '<div class="fts">' + p.ant.map(feit).join('') + '</div>' + al(eigen ? p.ai : p.vast, eigen) + '<div class="zo">' + v('<p>' + esc(p.zo) + '</p>') + '</div>' + (p.eigen && !i && !D24 ? '<div class="soort proef"><span>Alleen in deze preview:</span><button type="button" data-pv="1" aria-pressed="' + persoonlijk + '">Persoonlijk</button><button type="button" data-pv="0" aria-pressed="' + !persoonlijk + '">Vaste tekst</button></div>' : '') }; }),
    ...(V.length ? [{ t: INZETTEN.t, c: 'dp', h: kop(INZETTEN.t, 5) + al(INZETTEN.tekst) }] : []),
    { t: 'Van jou, voor jou', c: 'kaft', h: '<div class="krans"><div class="mot" data-v="ring"></div>' + (HAAR.kaart ? j(5, '<p class="hs">' + esc(HAAR.kaart) + '</p>') : '') + '</div>' + v('<p class="kl">Fijn dat je er bent!</p><img class="hand" src="img/handtekening-goud.png" alt="Kirsten">') + '<button type="button" class="knop bew">Bewaar mijn kompas</button><p class="dank">Muziek gemaakt met klanken van Salamander Grand Piano (Alexander Holm) en tonejs-instruments (Nicholaus Brosowsky), CC BY 3.0</p>' }
  ];
  pag.forEach((p, i) => p.h = p.h.replace(/data-ga="V(\d)"/g, (_, n) => 'data-ga="' + pag.findIndex(q => q.n === +n) + '"'));
  q('#blad').innerHTML = pag.map(p => '<section class="pg ' + p.c + '" aria-label="' + p.t + '"><div class="in">' + p.h + '</div></section>').join('');
  q('#draad').innerHTML = '<b></b>' + pag.map((p, i) => '<button type="button" data-ga="' + i + '" aria-label="' + p.t + '"></button>').join('');
  /* tekst komt zacht op zodra je hem tegenkomt */
  if (kijk) kijk.disconnect(); kijk = 'IntersectionObserver' in window ? new IntersectionObserver(r => r.forEach(e => { if (e.isIntersecting) { e.target.classList.add('op'); kijk.unobserve(e.target); } }), { root: B, rootMargin: '0px 0px -9% 0px' }) : null;
  B.querySelectorAll('.in>*:not(.mot), .fts>*, .dp .lo, .acht li').forEach(e => { if (e.matches('.fts, .acht') || e.querySelector(':scope>.lo')) return; e.classList.add('kom'); kijk ? kijk.observe(e) : e.classList.add('op'); });
}
let kijk = null; const B = q('#blad'), zacht = !matchMedia('(prefers-reduced-motion:reduce)').matches;
const ga = i => { const p = B.children[i]; if (p) B.scrollTo({ top: i ? p.offsetTop + 8 : 0, behavior: zacht ? 'smooth' : 'auto' }); };
/* de gouden draad rechts: het sterretje loopt met je mee, en elk stipje is een deel */
function stand() { const D = q('#draad'), h = D.clientHeight, t = B.scrollTop, st = [...B.children].map(p => p.offsetTop), n = st.length; let i = 0; while (i < n - 1 && t + B.clientHeight * .45 >= st[i + 1]) i++; const eind = B.scrollHeight - B.clientHeight, deel = k => k / (n - 1); let u = 0; for (let k = 0; k < n - 1; k++) { const a = st[k], z = k === n - 2 ? Math.min(st[k + 1], eind) : st[k + 1]; if (t >= a) u = deel(k) + deel(1) * Math.min(1, (t - a) / Math.max(1, z - a)); } D.style.setProperty('--u', Math.min(1, u).toFixed(4)); D.querySelectorAll('button').forEach((x, k) => { x.style.top = deel(k) * 100 + '%'; x.classList.toggle('hier', k <= i); }); }
B.addEventListener('scroll', stand, { passive: true }); addEventListener('resize', () => { if (q('#boek').classList.contains('aan')) { stof.maat(); stand(); } });
q('#boek').addEventListener('click', e => { const b = e.target.closest('[data-ga]'); if (b) ga(+b.dataset.ga); if (e.target.closest('.bew')) window.__bewaar(); const cd = e.target.closest('[data-cadeau]'); if (cd && D24) { D24.open(+cd.dataset.cadeau); return; } const p = e.target.closest('[data-pv]'); if (p) { persoonlijk = p.dataset.pv === '1'; const y = B.scrollTop, src = q('#roosbeeld').src; maak(); q('#roosbeeld').src = src; B.scrollTop = y; stand(); } });
if (q('#herkomst')) q('#herkomst').onclick = () => { const a = q('#boek').classList.toggle('bron'); q('#herkomst').setAttribute('aria-pressed', a); stand(); };
q('#bdicht').onclick = () => { q('#boek').classList.remove('aan'); stof.uit(); };

/* ---------- goudstof dat van beeld naar beeld vliegt ---------- */
const stof = (() => {
  const c = q('#goud'), g = c.getContext('2d'), N = 760, TAU = Math.PI * 2; let W = 0, H = 0, loopt = 0, nu = 0, vorig = 0, vorm = '', cache = {};
  const bol = ['255,240,200', '255,214,140', '214,170,255'].map(k => { const a = document.createElement('canvas'); a.width = a.height = 32; const x = a.getContext('2d'), r = x.createRadialGradient(16, 16, 0, 16, 16, 16); r.addColorStop(0, 'rgba(' + k + ',1)'); r.addColorStop(.2, 'rgba(' + k + ',.8)'); r.addColorStop(.45, 'rgba(' + k + ',.22)'); r.addColorStop(1, 'rgba(' + k + ',0)'); x.fillStyle = r; x.fillRect(0, 0, 32, 32); return a; });
  const P = [...Array(N)].map((_, i) => ({ x: Math.random() * 400, y: Math.random() * 800, vx: 0, vy: 0, a: 0, s: .5 + Math.random() * Math.random() * 1.3, p: Math.random() * 6.3, k: .5 + Math.random(), c: i % 9 === 0 ? 2 : i % 3 ? 1 : 0, los: i % 8 === 0 }));
  const uitTekening = f => { const n = 240, a = document.createElement('canvas'); a.width = a.height = n; const x = a.getContext('2d', { willReadFrequently: true }); x.fillStyle = '#fff'; f(x, n); const d = x.getImageData(0, 0, n, n).data, r = []; for (let y = 0; y < n; y += 2) for (let z = 0; z < n; z += 2) if (d[(y * n + z) * 4 + 3] > 120) r.push([z / n * 2 - 1, y / n * 2 - 1]); for (let i = r.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [r[i], r[j]] = [r[j], r[i]]; } return r; };
  const R = Math.random, vormen = {
    berg: () => uitTekening((x, n) => { const s = n / 134; x.setTransform(s, 0, 0, s, -36 * s, n / 2 - 58 * s); BERG_DELEN.forEach(d => x.fill(new Path2D(d[1]))); x.fill(new Path2D(BERG_GOUD)); x.fill(new Path2D(BERG_GOUD)); }),
    spiraal: () => [...Array(N)].map(() => { const u = Math.pow(R(), .5), a = 21.69 + 15.93 * u, r = Math.exp(.17 * a - .251) / 463 * 1.12 + (R() + R() - 1) * .035 * (.3 + u); return [Math.cos(a) * r - .12, Math.sin(a) * r + .16, u]; }),
    /* een baljurk: lijfje met hartvormige hals, smalle taille, en een wijde rok met plooien en een golvende zoom */
    jurk: () => {
      const uit = [], bz = (p, t) => { const u = 1 - t; return [0, 1].map(k => u * u * u * p[0][k] + 3 * u * u * t * p[1][k] + 3 * u * t * t * p[2][k] + t * t * t * p[3][k]); }, lijn = (n, p, sp) => { for (let i = 0; i < n; i++) { const [x, y] = bz(p, (i + R() * .8) / n), d = sp || .012; uit.push([x + (R() + R() - 1) * d, y + (R() + R() - 1) * d, y]); } };
      [-1, 1].forEach(s => {
        lijn(26, [[0, -.80], [s * .05, -.90], [s * .17, -.90], [s * .20, -.78]]); lijn(34, [[s * .20, -.78], [s * .20, -.62], [s * .12, -.52], [s * .105, -.40]]);
        lijn(78, [[s * .105, -.40], [s * .22, -.18], [s * .62, .12], [s * .84, .80]], .014); lijn(40, [[s * .085, -.38], [s * .15, -.10], [s * .38, .28], [s * .50, .84]], .02); lijn(36, [[s * .05, -.38], [s * .07, -.05], [s * .17, .38], [s * .20, .88]], .02); lijn(22, [[s * .10, -.40], [s * .20, -.12], [s * .52, .24], [s * .68, .80]], .022);
        lijn(9, [[s * .09, -.80], [s * .10, -.65], [s * .07, -.52], [s * .06, -.42]], .01);
      });
      for (let i = 0; i < 118; i++) { const t = (i + R()) / 118, x = -.84 + 1.68 * t; uit.push([x, .80 + .10 * Math.sin(Math.PI * t) + .028 * Math.sin(t * TAU * 5.5), .9]); }
      lijn(24, [[-.105, -.40], [-.04, -.375], [.04, -.375], [.105, -.40]], .016);
      for (let i = 0; i < 46; i++) { const a = R() * TAU, r = Math.sqrt(R()) * .055, s = i % 2 ? 1 : -1; uit.push([.13 + s * .06 + Math.cos(a) * r * 1.2, -.40 + Math.sin(a) * r * .8 + .01, 0]); }
      while (uit.length < N * .92) { const y = -.35 + 1.15 * Math.sqrt(R()), w = .10 + .72 * Math.pow((y + .4) / 1.2, .82); uit.push([(R() * 2 - 1) * w, y, y]); }
      for (let i = uit.length - 1; i > 0; i--) { const j = R() * (i + 1) | 0; [uit[i], uit[j]] = [uit[j], uit[i]]; } return uit;
    },
    water: () => [...Array(N)].map((_, i) => { const r = [.16, .38, .62, .9][i % 10 < 1 ? 0 : i % 10 < 3 ? 1 : i % 10 < 6 ? 2 : 3] + (R() - .5) * .03, a = R() * TAU; return [Math.cos(a) * r * 1.12, Math.sin(a) * r * .42 + .12, r]; }),
    ster: () => uitTekening((x, n) => { x.translate(n / 2, n / 2); for (let i = 0; i < 8; i++) { const a = i * TAU / 8 - Math.PI / 2, l = (i % 2 ? .60 : .96) * n / 2, b = .17 * n / 2; x.beginPath(); x.moveTo(Math.cos(a) * l, Math.sin(a) * l); x.lineTo(Math.cos(a + .39) * b * 1.9, Math.sin(a + .39) * b * 1.9); x.lineTo(0, 0); x.closePath(); x.fill(); x.globalAlpha = 1; x.lineWidth = 2; x.strokeStyle = '#fff'; x.beginPath(); x.moveTo(Math.cos(a) * l, Math.sin(a) * l); x.lineTo(Math.cos(a - .39) * b * 1.9, Math.sin(a - .39) * b * 1.9); x.stroke(); } }),
    ring: () => [...Array(N)].map(() => { const a = R() * TAU, r = .96 + (R() + R() - 1) * .05; return [Math.cos(a) * r, Math.sin(a) * r, a]; })
  };
  const haal = v => cache[v] || (cache[v] = vormen[v]());
  function maat() { const d = Math.min(2, devicePixelRatio || 1); W = c.clientWidth; H = c.clientHeight; c.width = W * d; c.height = H * d; g.setTransform(d, 0, 0, d, 0, 0); }
  function stap(t) {
    if (!loopt) return; requestAnimationFrame(stap); if (document.hidden || q('#bewaar').classList.contains('aan') || q('#invul') && q('#invul').classList.contains('aan')) return;
    const dt = Math.min(.05, (t - vorig) / 1000 || .016); vorig = t; nu += dt; const top = c.getBoundingClientRect().top; let beste = null, zicht = 0;
    B.querySelectorAll('.mot').forEach(m => { const r = m.getBoundingClientRect(), y = r.top - top, z = Math.min(H, y + r.height) - Math.max(0, y); if (z > zicht && z > r.height * .34) { zicht = z; beste = { v: m.dataset.v, x: r.left - c.getBoundingClientRect().left + r.width / 2, y: y + r.height / 2, s: Math.min(r.width * (m.dataset.v === 'ring' ? .47 : .43), r.height * .46) }; } });
    const nieuw = beste ? beste.v : ''; if (nieuw !== vorm) { vorm = nieuw; if (!vorm) P.forEach(p => { p.vx += (R() - .5) * 90; p.vy += (R() - .5) * 90; }); }
    g.clearRect(0, 0, W, H); g.globalCompositeOperation = 'lighter'; const V = vorm && haal(vorm), dm = Math.pow(.02, dt), dv = Math.pow(.35, dt);
    P.forEach((p, i) => {
      let doel = .0, s = p.s;
      if (V && !p.los) {
        let [x, y, u] = V[i % V.length]; if (vorm === 'spiraal') { const f = nu * -.10, a = x + .12, b = y - .16; x = a * Math.cos(f) - b * Math.sin(f); y = a * Math.sin(f) + b * Math.cos(f); } else if (vorm === 'ring') { const a = u + nu * .06, r = Math.hypot(x, y); x = Math.cos(a) * r; y = Math.sin(a) * r; } else if (vorm === 'water') { const k = 1 + .05 * Math.sin(nu * 1.6 - u * 7); x *= k; y = (y - .12) * k + .12 - .035 * Math.sin(nu * 1.6 - u * 7); } else if (vorm === 'jurk') x += Math.sin(nu * .9 + y * 1.6) * .05 * Math.pow(Math.max(0, y + .4), 1.6);
        const tx = beste.x + x * beste.s, ty = beste.y + y * beste.s; p.vx += (tx - p.x) * 30 * p.k * dt; p.vy += (ty - p.y) * 30 * p.k * dt; p.vx *= dm; p.vy *= dm; doel = .5 + .5 * Math.pow(.5 + .5 * Math.sin(nu * (1 + p.k) + p.p * 5), 2);
      } else { p.vx += Math.sin(nu * .5 + p.p) * 6 * dt; p.vy += (Math.cos(nu * .4 + p.p * 2) * 5 - 3) * dt; p.vx *= dv; p.vy *= dv; if (p.y < -12) { p.y = H + 10; p.x = R() * W; } if (p.y > H + 12) p.y = -10; if (p.x < -12) p.x = W + 10; if (p.x > W + 12) p.x = -10; doel = i % 8 === 0 ? .34 : i % 8 === 1 ? .16 : 0; }
      p.x += p.vx * dt; p.y += p.vy * dt; p.a += (doel - p.a) * Math.min(1, dt * (doel > p.a ? 3 : 2)); if (p.a < .02) return; const z = 6.6 * s; g.globalAlpha = p.a; g.drawImage(bol[p.c], p.x - z / 2, p.y - z / 2, z, z);
    }); g.globalAlpha = 1;
  }
  let sy = 0; B.addEventListener('scroll', () => { const d = B.scrollTop - sy; sy = B.scrollTop; if (Math.abs(d) < 400) P.forEach(p => { p.y -= d * (vorm && !p.los ? 1 : .35 + p.k * .35); }); }, { passive: true });
  return { maat, aan() { maat(); sy = B.scrollTop; if (!loopt) { loopt = 1; vorig = performance.now(); requestAnimationFrame(stap); } }, uit() { loopt = 0; } };
})();
window.Boek = { open(roos) { maak(); if (roos) q('#roosbeeld').src = roos; q('#boek').classList.add('aan'); B.scrollTop = 0; stof.aan(); stand(); } };

/* ---------- zelf invullen (alleen in de preview) ---------- */
const F = q('#velden'); if (F) {
function velden() {
  let dag = 0; F.innerHTML = VRAGEN.map(([d, k, l, w, s]) => {
    const x = esc(EIGEN[k] != null ? EIGEN[k] : w), id = 'v-' + k; let inv;
    if (s === 'lang') inv = '<textarea id="' + id + '" rows="' + (/\n/.test(w) ? 6 : 2) + '">' + x + '</textarea>';
    else if (s === 'kaart' || s === 'stof' || s === 'dress') inv = '<select id="' + id + '">' + (s === 'kaart' ? Object.keys(KAARTEN).map(a => [a, a]) : s === 'dress' ? DRESS.map(a => [a[0], a[0]]) : STOFFEN.map(a => [a.k, a.naam])).map(a => '<option value="' + a[0] + '"' + (a[0] === x ? ' selected' : '') + '>' + a[1] + '</option>').join('') + '</select>';
    else if (s === 'wiel') inv = '<div class="sl" id="' + id + '">' + GEBIED.map((g, i) => '<label>' + g[0] + '<input type="range" min="1" max="10" id="w-' + i + '" value="' + x.split(',')[i] + '"></label>').join('') + '</div>';
    else inv = '<input id="' + id + '" value="' + x + '"' + (s === 'getal' ? ' inputmode="decimal"' : '') + '>';
    if (MAX[k]) inv = inv.replace(/^<(input|textarea)/, '<$1 maxlength="' + MAX[k] + '"');
    const kop = d !== dag ? '<h3>Dag ' + d + '</h3>' : ''; dag = d; return kop + '<label for="' + id + '">' + l + '</label>' + inv;
  }).join('');
}
const bewaar = () => { VRAGEN.forEach(([, k, , , s]) => { EIGEN[k] = s === 'wiel' ? GEBIED.map((g, i) => q('#w-' + i).value).join(',') : q('#v-' + k).value; }); try { localStorage.setItem('dag24-antwoorden', JSON.stringify(EIGEN)); } catch (e) { } };
F.addEventListener('input', bewaar);
document.querySelectorAll('.invul').forEach(b => b.onclick = () => { velden(); q('#invul').classList.add('aan'); q('#invul').scrollTop = 0; });
q('#idicht').onclick = () => q('#invul').classList.remove('aan');
const langKnop = () => { q('#lang').textContent = lang ? 'Preview: korte antwoorden' : 'Preview: lange antwoorden'; }; langKnop();
q('#lang').onclick = e => { e.stopPropagation(); lang = !lang; try { localStorage.setItem('dag24-lang', lang ? '1' : ''); } catch (f) { } langKnop(); leesIn(); window.__nieuw(); };
const opnieuw = () => { lang = false; try { localStorage.setItem('dag24-lang', ''); } catch (f) { } langKnop(); leesIn(); window.__nieuw(); q('#invul').classList.remove('aan'); q('#boek').classList.remove('aan'); stof.uit(); };
q('#speel').onclick = () => { bewaar(); opnieuw(); };
q('#naarboek').onclick = () => { bewaar(); lang = false; langKnop(); leesIn(); window.__nieuw(true); q('#invul').classList.remove('aan'); };
q('#terugzet').onclick = () => { EIGEN = {}; try { localStorage.removeItem('dag24-antwoorden'); } catch (e) { } velden(); };
}
}
