{
/* De acht punten van het kompas zijn acht dagen uit de kalender, in de volgorde waarin zij ze opende: [dag, titel, antwoord, ondertitel]. */
const maakStreek = () => KOMPAS().map(x => [String(x[0]), x[1], x[2] || '']);
const LETTERS = ['N', '✦', 'O', '✦', 'Z', '✦', 'W', '✦'];
let STREEK = maakStreek();

const D24 = window.DAG24 || null, FILMS = D24 ? D24.films : 'film/', zet = (s, c, a) => { const e = document.querySelector(s); if (e) e.classList.toggle(c, a); };
const $ = s => document.querySelector(s), T = $('#toneel'), rust = matchMedia('(prefers-reduced-motion:reduce)').matches;
const TAU = Math.PI * 2, kl = (x, a, b) => Math.max(a, Math.min(b, x)), gl = (a, b, x) => { x = kl((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, mix = (a, b, k) => a + (b - a) * k;
const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
let W = 390, H = 800, nu = 0, FW = 390, ZK = .32, CK = .18;

/* ---------- goudstof ---------- */
const sc = $('#stof'), g = sc.getContext('2d'), N = 1500, P = [];
const glans = [['255,236,186', '235,190,104'], ['255,250,232', '246,220,160'], ['226,196,255', '150,90,215']].map(([a, b]) => { const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'), r = x.createRadialGradient(16, 16, 0, 16, 16, 16); r.addColorStop(0, 'rgba(' + a + ',1)'); r.addColorStop(.18, 'rgba(' + a + ',.85)'); r.addColorStop(.42, 'rgba(' + b + ',.26)'); r.addColorStop(1, 'rgba(' + b + ',0)'); x.fillStyle = r; x.fillRect(0, 0, 32, 32); return c; });
for (let i = 0; i < N; i++) P.push({ x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0, s: 1, ph: Math.random() * TAU, a: 0, ta: 0, los: true, k: 1, g: i % 11 ? (i % 3 ? 0 : 1) : 2 });
function strooi(a, deel) { P.forEach((p, i) => { p.los = true; p.ta = i < N * (deel || .22) ? a * (.3 + Math.random() * .7) : 0; p.s = 1 + Math.random() * 1.5; }); }
function knal(x, y, v, n) { P.forEach((p, i) => { if (n && i >= n) return; const r = Math.random() * TAU, s = v * (.15 + Math.random()); p.x = x; p.y = y; p.vx = Math.cos(r) * s; p.vy = Math.sin(r) * s - v * .15; p.a = 1; }); }
function blaas(v) { P.forEach(p => { const dx = p.x - W / 2, dy = p.y - H * .42, d = Math.hypot(dx, dy) + 20; p.vx += dx / d * v * Math.random() + (Math.random() - .5) * v; p.vy += dy / d * v * Math.random() + (Math.random() - .5) * v; }); }
function vorm(pt, s) { if (!pt.length) return; P.forEach((p, i) => { const q = pt[Math.floor(i * pt.length / N)]; p.los = false; p.tx = q[0]; p.ty = q[1]; p.ta = .55 + Math.random() * .45; p.s = (s || 1) * (.75 + Math.random() * .6); p.k = .6 + Math.random() * .8; }); }
function schud(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; }
function puntenVan(teken) { const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d', { willReadFrequently: true }); teken(x); const d = x.getImageData(0, 0, c.width, c.height).data, uit = []; for (let y = 0; y < c.height; y += 2) for (let q = 0; q < c.width; q += 2) if (d[(y * c.width + q) * 4 + 3] > 130) uit.push([q + Math.random(), y + Math.random()]); return schud(uit); }
function woord(t, y, max) { return puntenVan(x => { let s = max || 170; const f = () => x.font = '600 ' + s + 'px "Playfair Display",Georgia,serif'; f(); while (s > 30 && x.measureText(t).width > W * .84) { s -= 4; f(); } x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, W / 2, y); }); }
function tekenStof(dt) {
  g.clearRect(0, 0, W, H); g.globalCompositeOperation = 'lighter';
  const dm = Math.pow(.045, dt), dv = Math.pow(.25, dt);
  if (draaiwiel) { const w = draaiwiel; w.t += dt; const f = kl(w.t / 5.6, 0, 1), e = 1 - Math.pow(1 - f, 2.4), h = (1 - e) * -9.5 + w.eind, c = Math.cos(h), q = Math.sin(h); let laagst = 0; w.V.forEach(v => laagst = Math.max(laagst, v[0] * q + v[1] * c)); const cx = mix(-W * .45, W / 2, e), cy = w.grond - laagst; { const r10 = W * .34; g.globalAlpha = .5 * kl((w.t - 5.4) / 1.4, 0, 1); g.strokeStyle = '#EBCF92'; g.lineWidth = 1.2; g.setLineDash([2, 7]); g.beginPath(); g.arc(W / 2, cy, r10, 0, TAU); g.stroke(); g.setLineDash([]); } P.forEach(p => { p.tx = cx + p.rx * c - p.ry * q; p.ty = cy + p.rx * q + p.ry * c; if (w.t > 6.6 && p.dicht) { p.s = 1.7 + .5 * Math.sin(nu * 5 + p.ph); p.ta = 1; } if (f < 1) { p.x += (p.tx - p.x) * .55; p.y += (p.ty - p.y) * .55; p.vx = p.vy = 0; } }); }
  if (halo) {
    halo.t += dt; const { x, y, R } = halo, v = kl(halo.t / 2.2, 0, 1);
    P.forEach((p, i) => { const a = p.ha + halo.t * p.hv, q = R * p.hr; p.tx = x + Math.cos(a) * q; p.ty = y + Math.sin(a) * q; });
    g.strokeStyle = '#EBCF92'; g.lineWidth = 1; g.globalAlpha = .55 * v; g.beginPath(); g.arc(x, y, R, -Math.PI / 2, -Math.PI / 2 + TAU * v); g.stroke(); g.globalAlpha = .28 * v; g.beginPath(); g.arc(x, y, R * .93, -Math.PI / 2, -Math.PI / 2 - TAU * v, true); g.stroke();
    for (let k = 0; k < 2; k++) { const a = -Math.PI / 2 + halo.t * .55 + k * Math.PI, z = 46 + 8 * Math.sin(nu * 3 + k); g.globalAlpha = .95 * v; g.drawImage(glans[1], x + Math.cos(a) * R - z / 2, y + Math.sin(a) * R - z / 2, z, z); } g.globalAlpha = 1;
  }
  if (groei) { groei.t += dt; const n = Math.min(N, Math.pow(1.02, kl(groei.t - .6, 0, 7) / 7 * 369)); for (let i = groei.n; i < n; i++) { const p = P[i]; p.ta = .45 + Math.random() * .55; p.a = 1; } groei.n = Math.max(groei.n, Math.ceil(n)); }
  if (klok) {
    const z = nu - klok.t, f = kl((z - .9) / 4.4, 0, 1), sec = klok.m * (1 - Math.pow(1 - f, 1.6)), x = W / 2, y = H * .33, R = Math.min(W * .36, H * .235), a = s => -Math.PI / 2 + s / 60 * TAU, in1 = kl(z / .9, 0, 1);
    g.globalAlpha = in1; for (let i = 0; i < 60; i++) { const L = i % 5 ? 7 : 15, vol = i <= Math.min(sec, 60); g.strokeStyle = vol ? '#FFE9B4' : 'rgba(235,207,146,.32)'; g.lineWidth = i % 5 ? 1.3 : 2.6; g.beginPath(); g.moveTo(x + Math.cos(a(i)) * R, y + Math.sin(a(i)) * R); g.lineTo(x + Math.cos(a(i)) * (R - L), y + Math.sin(a(i)) * (R - L)); g.stroke(); }
    g.lineCap = 'round'; g.lineWidth = 4; g.strokeStyle = '#EBCF92'; g.beginPath(); g.arc(x, y, R + 9, a(0), a(Math.min(sec, 60))); g.stroke(); if (sec > 60) { g.strokeStyle = '#C79BFF'; g.beginPath(); g.arc(x, y, R + 18, a(60), a(sec)); g.stroke(); }
    const px = x + Math.cos(a(sec)) * (R + (sec > 60 ? 18 : 9)), py = y + Math.sin(a(sec)) * (R + (sec > 60 ? 18 : 9)); g.drawImage(glans[1], px - 22, py - 22, 44, 44); g.globalAlpha = 1;
    if (!klok.klaar) { g.globalCompositeOperation = 'source-over'; g.fillStyle = '#EBCF92'; g.globalAlpha = in1; g.font = '600 74px "Playfair Display",Georgia,serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(Math.round(sec), x, y); g.globalAlpha = 1; g.globalCompositeOperation = 'lighter'; }
    if (f >= 1 && !klok.klaar) { klok.klaar = true; Muziek.bel(7, .15); Muziek.bel(4, .1); tril(25); knal(px, py, 560); vorm(woord(String(klok.m), y, Math.min(150, R * 1.15)), .95); }
  }
  if (spiraal) spiraalStap(dt);
  if (water) waterStap(dt);
  if (lijn) lijnStap(dt);
  if (ringen) { const z = nu - ringen.t; for (let i = 0; i < 5; i++) { const f = (z - i * .9) / 4.5; if (f <= 0 || f >= 1) continue; g.globalAlpha = (1 - f) * .75; g.strokeStyle = '#EBCF92'; g.lineWidth = 2.2 * (1 - f) + .4; g.beginPath(); const q = ringen.r || 1; g.ellipse(ringen.x || W / 2, ringen.y || H * .60, W * .75 * f * q, W * .22 * f * q * (ringen.r ? 2 : 1), 0, 0, TAU); g.stroke(); } }
  for (const p of P) {
    if (gloed && p.ta && p.los) p.vy -= 46 * dt;
    if (p.vl) p.tx = p.bx + Math.sin(nu * 3.1 + p.vl * 2.2) * 5.5 * (p.vl - 1) + Math.sin(nu * 7.7) * 1.6 * (p.vl - 1);
    if (p.los) { p.vx += Math.sin(nu * .6 + p.ph) * 9 * dt; p.vy += (Math.cos(nu * .5 + p.ph * 2) * 7 + 5) * dt; p.vx *= dv; p.vy *= dv; if (p.x < -20) p.x = W + 18; if (p.x > W + 20) p.x = -18; if (p.y > H + 20) p.y = -18; if (p.y < -60) p.y = H; }
    else { p.vx += (p.tx - p.x) * 34 * p.k * dt; p.vy += (p.ty - p.y) * 34 * p.k * dt; p.vx *= dm; p.vy *= dm; }
    p.x += p.vx * dt; p.y += p.vy * dt; p.a += (p.ta - p.a) * Math.min(1, dt * 2.6);
    if (p.a < .02) continue; const s = p.s * (p.los ? 7 : 6.2); g.globalAlpha = p.a * (.72 + .28 * Math.sin(nu * 4 + p.ph * 9)); g.drawImage(glans[p.g], p.x - s / 2, p.y - s / 2, s, s);
  }
  if (lampjes) lampjes.forEach(l => { if (l.t > nu) return; const k = Math.min(1, (nu - l.t) * 3), s = 34 + 60 * Math.max(0, 1 - (nu - l.t) * 2) + 5 * Math.sin(nu * 3 + l.x); g.globalAlpha = k * .95; g.drawImage(glans[0], l.x - s / 2, l.y - s / 2, s, s); g.globalAlpha = k * .8; g.drawImage(glans[1], l.x - s / 4, l.y - s / 4, s / 2, s / 2); });
  g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
}
/* Eerst één ster. Dan vonkelt er een bij, en nog een, steeds sneller, tot de hemel vol staat. De basis is de eerste versie (elke ster een gouden hoek verder dan de vorige), maar dan los en zonder rand. In de volle hemel stralen de sterren op Kirstens Timebending®-spiraal feller. */
let lijn = null; const A0 = 21.69, A1 = 37.62, RM = Math.exp(.17 * A1 - .251);
const opSpiraal = (r, a) => { if (r < .02) return 0; let best = 0; const l = (Math.log(r * RM) + .251) / .17, k = Math.round((l - a) / TAU); for (let q = k - 1; q <= k + 1; q++) { const t = a + q * TAU; if (t < A0 || t > A1 + .05) continue; const r0 = Math.exp(.17 * t - .251) / RM, u = (t - A0) / (A1 - A0); best = Math.max(best, Math.exp(-Math.pow((r - r0) / (.016 + .062 * r0), 2)) * Math.min(1, (1 - u) * 8 + .25)); } return best; };
const HEMEL = (() => {
  const R = Math.random, uit = [{ r: 0, a: 0, b: 1, w: 0, s: 1, p: 0, c: 0, f: false }];
  for (let i = 1; i < 3000; i++) { const g0 = i < 2350, r0 = g0 ? Math.sqrt(i / 1500) : 1 + R() * 1.5; if (r0 > .86 && g0 && R() < (r0 - .86) * 1.5) continue; const x = Math.cos(i * 2.39996) * r0 + (R() - .5) * .062, y = Math.sin(i * 2.39996) * r0 + (R() - .5) * .062, r = Math.hypot(x, y), a = Math.atan2(y, x); uit.push({ r, a, b: opSpiraal(r, a), s: .42 + R() * R() * R() * 1.7, p: R() * 6.3, c: R() < .15 ? 2 : R() < .45 ? 1 : 0, f: R() < .20 }); }
  for (let i = 0; i < 560; i++) { const u = Math.pow(R(), .45), t = mix(A0, A1, u), r0 = Math.exp(.17 * t - .251) / RM, r = r0 + (R() + R() + R() - 1.5) * (.012 + .055 * r0); uit.push({ sp: true, r, a: t, b: opSpiraal(r, Math.atan2(Math.sin(t), Math.cos(t))), s: .45 + R() * R() * 1.0, p: R() * 6.3, c: R() < .5 ? 1 : 0, f: R() < .16 }); }
  /* de volgorde is grillig: wat dichter bij de eerste ster staat komt iets vaker eerst, maar er groeit nooit een rand */
  uit.forEach((l, i) => l.w = i ? R() * .74 + Math.min(1.6, l.r) * .16 : -1); return uit.sort((a, b) => a.w - b.w);
})();
/* alleen de spiraal draait, naar buiten open; de hemel zelf staat stil en licht op waar hij langskomt */
const slag = t => { const u = Math.max(0, t - 2.2); return .16 * u * u / (u + 2.2); };
const hemelPlek = (l, t) => { const a = l.a - (l.sp ? slag(t) : 0), r = l.r * Math.min(W * .45, H * .245); return [W / 2 + Math.cos(a) * r, H * .305 + Math.sin(a) * r]; };
function lijnStap(dt) {
  const z = lijn; z.t += dt; if (z.weg != null && (z.weg -= dt / 1.2) <= 0) { lijn = null; return; }
  const al = z.weg != null ? z.weg : 1, t = z.t, NN = HEMEL.length, f = kl((t - 1.5) / 6.6, 0, 1), n = Math.min(NN, 1 + .45 * (Math.pow(NN, f) - 1) + .55 * NN * Math.pow(f, 2.5)), vol = n / NN, spi = gl(.30, 1, f), [cx, cy] = hemelPlek(HEMEL[0], 0);
  { const q = g.createRadialGradient(cx, cy, 0, cx, cy, W * .85); q.addColorStop(0, 'rgba(255,208,140,' + .17 * vol * al + ')'); q.addColorStop(.4, 'rgba(176,104,206,' + .12 * vol * al + ')'); q.addColorStop(1, 'rgba(120,60,170,0)'); g.globalAlpha = 1; g.fillStyle = q; g.fillRect(0, 0, W, H * .75); }
  /* ook als de hemel vol is blijven er steeds sterren opvonken, vaker op de spiraal */
  z.v = (z.v || 0) + dt * 130 * vol; while (z.v > 1) { z.v--; let k = 1 + Math.random() * (n - 1) | 0; for (let q = 0; q < 4 && HEMEL[k] && HEMEL[k].b < .4; q++) if (Math.random() < .45) k = 1 + Math.random() * (n - 1) | 0; const l = HEMEL[k]; if (l && t - (l.geb || 0) > 1.6) l.vk = t; }
  const draai2 = slag(t);
  for (let i = 1; i < n; i++) {
    const l = HEMEL[i]; if (i >= (z.n || 1)) l.vk = null; if (i >= (z.n || 1)) l.geb = t - Math.random() * .12; const [x, y] = hemelPlek(l, t); if (x < -10 || x > W + 10 || y < -10) continue;
    const oud = t - l.geb, oud2 = l.vk != null ? t - l.vk : 9, vonk = Math.max(Math.exp(-oud * 2.1) * Math.min(1, oud * 9), .95 * Math.exp(-oud2 * 2) * Math.min(1, oud2 * 6)), tw = .5 + .5 * Math.sin(nu * (.8 + l.p * .22) + l.p * 5), laag = 1 - .93 * gl(H * .525, H * .60, y), b = (l.sp ? l.b : l.r < 1.1 ? .6 * opSpiraal(l.r, l.a + draai2) : 0) * spi, ver = 1 - .35 * gl(.9, 1.6, l.r);
    const a = Math.min(1, oud * 5) * al * laag * ver * Math.min(1, mix(.42 + .46 * tw * tw, .66 + .34 * tw, b) + vonk), s = 6 * l.s * (1 + .85 * b + vonk * 1.5);
    g.globalAlpha = Math.min(1, a); g.drawImage(glans[b > .35 ? (l.c === 2 ? 0 : l.c) : l.c], x - s / 2, y - s / 2, s, s);
    const k = Math.max(l.f ? Math.pow(tw, 5) * (.55 + .45 * b) : 0, (l.f || i < 500 || i % 3 === 0 || oud2 < 4) ? vonk * .9 : 0); if (k > .05) { const m = 10 + 15 * l.s + 7 * b + vonk * 14; g.globalAlpha = Math.min(1, k * al * laag); g.drawImage(STRAAL, x - m / 2, y - m / 2, m, m); }
  } z.n = Math.max(1, Math.ceil(n));
  { const x = cx, y = cy, op = gl(.2, 1.2, t), puls = 1 + .10 * Math.sin(nu * 1.9), klein = mix(1, .60, gl(2.4, 7.5, t)), m = 124 * op * puls * klein, s = 54 * op * puls * klein, h = 140 * op * klein; g.globalAlpha = al * .34 * op; g.drawImage(glans[0], x - h / 2, y - h / 2, h, h); g.globalAlpha = al * op; g.drawImage(glans[1], x - s / 2, y - s / 2, s, s); g.drawImage(STRAAL, x - m / 2, y - m / 2, m, m); g.save(); g.translate(x, y); g.rotate(Math.PI / 4); g.globalAlpha = al * op * .5; const k = m * .5; g.drawImage(STRAAL, -k / 2, -k / 2, k, k); g.restore(); }
  g.globalAlpha = 1;
}
function lijnLos() { if (!lijn || lijn.weg != null) return; P.forEach((p, i) => { const [x, y] = hemelPlek(HEMEL[i % HEMEL.length], lijn.t); p.x = x; p.y = y; p.vx = p.vy = 0; p.a = i < (lijn.n || 0) ? .5 : 0; p.los = true; }); lijn.weg = 1; }
/* goudstof als wateroppervlak: elke druppel stuurt een rimpeling naar buiten */
let water = null;
function waterStap(dt) {
  const z = water, VAL = .95, OM = 3.8, cx = W / 2, cy = H * .30; z.t += dt; const t = z.t - .5, golven = []; let inslag = false;
  for (let j = 0; j < 12; j++) { const a = t - VAL - j * OM; if (a > 0 && a < 8) golven.push(a); if (a > 0 && j >= z.n) { z.n = j + 1; inslag = true; } }
  if (inslag) { Muziek.bel(z.n % 2 ? 2 : 5, z.n === 1 ? .16 : .06); if (z.n === 1) tril(18); z.spat = [...Array(16)].map(() => ({ x: cx, y: cy, vx: (Math.random() - .5) * 120, vy: -70 - Math.random() * 130, t: 0 })); }
  P.forEach(p => { let h = 0; golven.forEach(a => { const f = a * .23, d = p.r - f; if (d > .16) return; h += Math.exp(-a * .3) * (d > 0 ? Math.exp(-d * d * 260) : Math.exp(d * 5.2)) * Math.cos(d * 46) * 1.2; }); const rand = 1 - gl(.62, 1, p.r); p.tx = cx + p.wx * (1 + h * .02); p.ty = cy + p.wy - h * 17; p.ta = kl((.24 + Math.max(0, h) * 1.1) * rand, 0, 1); p.s = .75 + Math.max(0, h) * 1.15; if (z.t > 1.6) { p.x += (p.tx - p.x) * .5; p.y += (p.ty - p.y) * .5; p.a += (p.ta - p.a) * .35; p.vx = p.vy = 0; } });
  const u = ((t % OM) + OM) % OM; if (t > 0 && u < VAL) { const q = u / VAL, y = mix(-20, cy, q * q), m = 30; g.globalAlpha = .9; g.drawImage(glans[0], cx - m / 2, y - m / 2, m, m); for (let i = 1; i < 9; i++) { const v = Math.max(0, q - i * .022), yy = mix(-20, cy, v * v), k = 16 - i * 1.5; g.globalAlpha = .5 * (1 - i / 9); g.drawImage(glans[1], cx - k / 2, yy - k / 2, k, k); } }
  if (z.spat) z.spat = z.spat.filter(b => { b.t += dt; b.vy += 330 * dt; b.x += b.vx * dt; b.y += b.vy * dt; if (b.y > cy + 6) return false; g.globalAlpha = .85; g.drawImage(glans[1], b.x - 5, b.y - 5, 10, 10); return true; });
  g.globalAlpha = 1;
}
/* De sterrenhemel van de droom, familie van de spiraal van dag 19: één lichtje, dan steeds meer, zonder rand. De armen waaieren uit en lopen over in de sterren eromheen. */
let spiraal = null; const KANT = -1; /* zelfde kant op als dag 19 */
const STERREN = [...Array(2100)].map((_, i) => { const R = Math.random, veld = i > 1780, ver = !veld && i % 6 === 5, r = i ? Math.pow(R(), .62) * (ver ? 1.75 : 1.12) : 0, sp = (R() + R() + R() - 1.5) * (.8 - .3 * Math.min(1, r)) * (ver ? 2.1 : 1); return { veld, r, a: i % 2 * Math.PI + r * 6.2 + sp, vx: R(), vy: R(), s: i ? .4 + R() * R() * 1.7 : 1.7, p: R() * 6.3, c: R() < .2 ? 2 : R() < .3 ? 1 : 0, w: i ? veld ? R() : Math.min(1, r * .5 + R() * .5) : 0, f: i % 7 === 0 }; });
const STRAAL = (() => { const c = document.createElement('canvas'); c.width = c.height = 96; const q = c.getContext('2d'); q.globalCompositeOperation = 'lighter'; [[47, 1.2], [1.2, 47]].forEach(([w, h]) => { q.save(); q.translate(48, 48); q.scale(w, h); const r = q.createRadialGradient(0, 0, 0, 0, 0, 1); r.addColorStop(0, 'rgba(255,252,240,1)'); r.addColorStop(.3, 'rgba(255,236,190,.5)'); r.addColorStop(1, 'rgba(255,220,150,0)'); q.fillStyle = r; q.fillRect(-1, -1, 2, 2); q.restore(); }); return c; })();
const sterPlek = (l, t) => { if (l.veld) return [l.vx * W, l.vy * H * .7]; const a = KANT * (l.a - t / 24), R = W * .50; return [W / 2 + Math.cos(a) * l.r * R, H * .31 + Math.sin(a) * l.r * R * .94]; };
function spiraalStap(dt) {
  const z = spiraal; if (z.t || Rok.S.zij < .05 || (z.wacht += dt) > 2.4) z.t += dt; if (z.weg != null && (z.weg -= dt / 1.3) <= 0) { spiraal = null; return; }
  const al = z.weg != null ? z.weg : 1, f = kl((z.t - 1.1) / 7, 0, 1), open = f * f * (3 - 2 * f) * 1.06, vol = kl(f, 0, 1);
  if (vol > 0) { const R = W * .75, q = g.createRadialGradient(W / 2, H * .31, 0, W / 2, H * .31, R); q.addColorStop(0, 'rgba(255,196,120,' + .24 * vol * al + ')'); q.addColorStop(.45, 'rgba(170,90,190,' + .12 * vol * al + ')'); q.addColorStop(1, 'rgba(120,60,170,0)'); g.globalAlpha = 1; g.fillStyle = q; g.fillRect(0, 0, W, H * .31 + R); }
  STERREN.forEach((l, i) => {
    const oud = i ? (open - l.w) * 7 : z.t; if (oud <= 0) return; const [x, y] = sterPlek(l, z.t); if (x < -20 || x > W + 20 || y < -20) return;
    const nieuw = i ? Math.exp(-oud * 2.6) : 0, tw = Math.pow(.5 + .5 * Math.sin(nu * 1.6 * (.5 + l.p / 7) + l.p * 3), 2), rand = l.veld ? .5 : 1 - .75 * kl((l.r - .75) / .9, 0, 1), laag = 1 - .86 * gl(H * .50, H * .62, y), a = Math.min(1, oud * 2.5) * al * rand * laag, s = (i ? 6.4 : 24 - 8 * vol) * l.s * (1 + nieuw * 1.2);
    g.globalAlpha = Math.min(1, a * (.38 + .62 * tw + nieuw * .5)); g.drawImage(glans[l.c], x - s / 2, y - s / 2, s, s);
    if (!i || l.f) { const k = i ? Math.max(Math.pow(tw, 4), nieuw * .6) : .65 + .35 * tw, m = i ? 13 + l.s * 13 : 64 - 14 * vol; if (k > .05) { g.globalAlpha = Math.min(1, k * a); g.drawImage(STRAAL, x - m / 2, y - m / 2, m, m); } }
  }); g.globalAlpha = 1;
}
/* de sterren worden weer het goudstof waar de kring uit ontstaat */
function sterrenLos() { if (!spiraal || spiraal.weg != null) return; P.forEach((p, i) => { const [x, y] = sterPlek(STERREN[i], spiraal.t); p.x = x; p.y = y; p.vx = p.vy = 0; p.a = spiraal.t > 2 ? .5 : 0; p.los = true; }); spiraal.weg = 1; }
let om = null, klok = null, halo = null, groei = null, opn = 0, draaiwiel = null, ringen = null, lampjes = null, bijt = [], richt = 1; /* 1 = naar rechts, -1 = naar links: de jurk volgt de vinger */

/* ---------- tekst ---------- */
let blad = null; const klokken = [];
const later = (f, ms) => klokken.push(setTimeout(f, rust ? Math.min(ms, 300) : ms));
const stukken = t => { if (t.length <= 115) return [t]; const r = []; let z = ''; (t.match(/[^.!?]+[.!?]+[”"]?\s*|[^.!?]+$/g) || [t]).forEach(q => { if (z && (z + q).length > 115) { r.push(z.trim()); z = ''; } z += q; while (z.length > 130) { const k = Math.max(z.lastIndexOf(', ', 115) + 1, z.lastIndexOf(' ', 115) * (z.lastIndexOf(', ', 115) < 50 ? 1 : 0)); r.push(z.slice(0, k).trim()); z = z.slice(k).trim() + ' '; } }); if (z.trim()) r.push(z.trim()); return r; };
const stuktijd = t => 900 + t.split(/\s+/).length * 330;
/* zoveel seconden langer dan een kort antwoord */
const langer = t => { const a = stukken('“' + t + '”'); return a.length < 2 ? 0 : a.slice(0, -1).reduce((n, q) => n + stuktijd(q) / 1000, 0); };
const woorden = (e, x, n, stap, plus) => { e.textContent = ''; x.split(' ').forEach((w, i, a) => { if (w === '|') { e.append(el('br')); return; } const s = el('span', 'w', w); s.style.transitionDelay = (n++ * stap + plus).toFixed(2) + 's'; e.append(s, i < a.length - 1 ? ' ' : ''); }); return n; };
function vervolg(b, e, rij) { let t = 700; rij.forEach((q, i) => { if (i) later(() => { if (b !== blad) return; e.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 380, fill: 'forwards' }); later(() => { if (b !== blad) return; b.classList.remove('aan'); woorden(e, q, 0, .05, 0); pas(b); void b.offsetWidth; b.classList.add('aan'); e.animate([{ opacity: 1 }, { opacity: 1 }], { duration: 1, fill: 'forwards' }); [...b.children].forEach(c => c !== e && c.querySelectorAll('.w').forEach(w => w.style.transitionDuration = '0s')); }, 400); }, t); t += stuktijd(q); }); }
/* een lang antwoord loopt als één geheel over de stof, van beneden naar boven, tot alles geweest is */
function rol(naam, sub, t) {
  const oud = blad; if (oud) { oud.classList.remove('aan'); setTimeout(() => oud.remove(), 500); }
  blad = el('div', 'sc rol aan'); const d = el('div', ''); d.append(el('h2', 'naam', naam), el('p', '', sub), el('p', 'cit', t)); blad.append(d); $('#vak').append(blad);
  const h = d.offsetHeight, van = H * .70, naarY = Math.min(H * .40 - h, H * .16), T9 = Math.max(9, (van - naarY) / 32) * 1000; duur = loopt + T9 / 1000 + .1; blad.animate([{ opacity: 0 }, { opacity: 1, offset: 900 / T9 }, { opacity: 1, offset: 1 - 1500 / T9 }, { opacity: 0 }], { duration: T9, fill: 'both' });
  d.animate([{ transform: 'translateY(' + van + 'px)' }, { transform: 'translateY(' + naarY + 'px)' }], { duration: T9, easing: 'linear', fill: 'both' });
}
function toon(klas, delen, wacht) {
  const oud = blad; if (oud) { oud.classList.remove('aan'); setTimeout(() => oud.remove(), 500); }
  blad = el('div', 'sc ' + klas); let n = 0;
  let rest = null; delen.forEach(([t, k, x]) => { const e = el(t, k), q = klas && !klas.includes('heel') && k === 'cit' && x.trim() ? stukken(x) : [x]; if (q.length > 1) rest = [e, q]; n = woorden(e, q[0], n, klas === 'kring' ? .16 : .07, t === 'h2' ? 0 : .25); blad.append(e); });
  $('#vak').append(blad); const b = blad; pas(b); later(() => { pas(b); b.classList.add('aan'); if (rest) vervolg(b, ...rest); }, wacht || 60);
}
/* Telefoons met grotere letters: de tekst blijft altijd onder het beeld. Past het niet, dan wordt de zin iets kleiner. */
function pas(b, plek) {
  const kring = b.classList.contains('kring'); if (b.dataset.plek) plek = +b.dataset.plek; if (!plek && !kring && !b.classList.contains('on')) return;
  const kind = [...b.children]; if (!kind.length) return; let z = 1; const st = getComputedStyle(b);
  const ruimte = plek || (kring ? halo.R * 1.5 : H - parseFloat(st.paddingBottom) - (jurkAan && draai == null ? Rok.midden()[1] + Rok.straal() * 1.02 + 10 : H * (is('dress') ? .605 : is('beweeg') ? .49 : .56)));
  const meet = () => { kind.forEach(k => k.style.zoom = z); const a = kind[0].getBoundingClientRect(), c = kind[kind.length - 1].getBoundingClientRect(); return c.bottom - a.top; };
  while (meet() > ruimte && z > .62) z -= .04;
}
/* alles wordt stil, het goud vormt een kring, en daarin verschijnt één zin */
function inzicht(t) {
  sterrenLos(); lijnLos(); water = null; draaiwiel = klok = lampjes = ringen = groei = null; gloed = false; P.forEach(p => { p.vl = 0; p.dicht = false; });
  const R = Math.min(W * .435, H * .35), y = H * .47; halo = { t: 0, x: W / 2, y, R }; T.classList.add('kringt');
  P.forEach((p, i) => { p.los = false; p.ha = Math.random() * TAU; p.hv = (.05 + Math.random() * .12) * (i % 5 ? 1 : -1); const u = Math.random(); p.hr = i % 4 ? 1 + (Math.random() - .5) * .035 : 1 + (u * u) * .16 * (Math.random() < .5 ? -1 : 1); p.ta = i % 4 ? .25 + Math.random() * .6 : .12 + Math.random() * .3; p.s = .55 + Math.random() * .75; p.k = .12 + Math.random() * .22; });
  toon('kring', [['p', 'oog', t]], 1300); if (t.includes('|')) { blad.style.width = 'min(80%,330px)'; blad.firstChild.style.fontSize = 'clamp(23px,6.7vw,30px)'; } blad.style.cssText = 'top:' + (y - R) + 'px;height:' + 2 * R + 'px;bottom:auto'; pas(blad); Muziek.bel(8, .08); later(() => Muziek.bel(5, .05), 900);
}
/* de zin wordt langzaam doorzichtig, terwijl er goudstof uit opstijgt, tot er niets meer staat */
function vervaag(b, duurt) {
  const T0 = T.getBoundingClientRect(), ws = [...b.querySelectorAll('.w')].map(w => w.getBoundingClientRect()), per = Math.floor(620 / Math.max(1, ws.length)); let i = 0;
  b.animate([{ opacity: 1, filter: 'blur(0px)' }, { opacity: .45, filter: 'blur(.6px)', offset: .5 }, { opacity: 0, filter: 'blur(5px)' }], { duration: duurt, fill: 'forwards', easing: 'linear' });
  ws.forEach(q => { const van = i, tot = Math.min(N, i + per); i = tot; for (let k = van; k < tot; k++) later(() => { const p = P[k]; p.los = true; p.x = q.left - T0.left + Math.random() * q.width; p.y = q.top - T0.top + Math.random() * q.height; p.vx = (Math.random() - .4) * 46; p.vy = -20 - Math.random() * 60; p.a = .75; p.ta = k % 8 ? 0 : .5; p.s = .7 + Math.random() * .7; }, Math.random() * duurt * .8); });
  setTimeout(() => b.remove(), duurt + 100);
}
const hint = t => { $('#hint').classList.remove('groot'); $('#hint').textContent = t || ''; $('#hint').classList.toggle('aan', !!t); };
const flits = (a, d) => $('#flits').animate([{ opacity: 0 }, { opacity: a, offset: .25 }, { opacity: 0 }], { duration: d || 1100, easing: 'ease-out' });
const tril = v => { try { navigator.vibrate && navigator.vibrate(v); } catch (e) { } };

/* ---------- de scènes ---------- */
const bergT = f => { const s = W * .9 / 134, ox = W * .05 - 36 * s, oy = H * .38 - 55 * s; return f(s, ox, oy); };
let bergloop = null, tunnel = null, zijde = 0, jurkAan = false, draai = null, kompas = false;
const geopend = window.DAG24 ? DAG24.geopend : 23, over = window.DAG24 ? DAG24.over : [];
const OUD = [
  { in() { strooi(.8, .12); P.forEach(p => { p.x = Math.random() * W; p.y = Math.random() * H; }); $('#post').className = ''; toon('', [['h2', '', 'Het is kerstavond'], ['p', '', 'En er is post voor je.']]); blad.style.paddingTop = '13vh'; hint('Tik op het zegel'); Muziek.niveau(0); } },
  { in() { Muziek.start(); $('#post').className = 'open'; flits(.7); knal(W / 2, H * .53, 520, 500); strooi(.9, .3); tril(20); Muziek.bel(2); later(() => { $('#post').className = 'open om'; }, 1500); later(() => toon('on', [['p', 'cit', HAAR.kaart ? 'Van jou, voor jou.' : 'Voor jou.']]), 2400); blad.classList.remove('aan'); }, min: 2600 },
  { in() { $('#post').className = 'open om weg'; Muziek.niveau(1); P.forEach(p => { p.x = W / 2 + (Math.random() - .5) * 300; p.y = H * .51 + (Math.random() - .5) * 200; p.a = .9; p.vx = (Math.random() - .5) * 240; p.vy = -Math.random() * 260; }); strooi(1, 1); toon('on', [['h2', '', 'Elke ochtend stak je een lichtje aan.'], ...(geopend ? [['p', '', 'Je pakte ' + geopend + ' van de 23 cadeaus uit.']] : []), ['p', '', 'Kijk wat er gebeurt als ze samen gaan stralen.']], 700); if (over.length) blad.style.paddingBottom = '104px'; if (over.length) later(() => $('#vul').classList.add('aan'), 2600); }, uit() { $('#vul').classList.remove('aan'); } },
  { in() {
    strooi(.5, .1); blaas(300); klok = { t: nu, m: HAAR.minuut, klaar: false }; toon('on', [['h2', '', 'Een minuut duurt zo lang als jij hem ervaart.']], 500);
    later(() => { if (is('minuut')) toon('on', [['h2', '', 'Die van jou duurde ' + (HAAR.vaker ? 'gemiddeld ' : '') + HAAR.minuut + ' seconden.'], ...(HAAR.klok ? [['p', 'cit', HAAR.klok[0]], ['p', '', HAAR.klok[1]]] : [])]); }, 6200);
    /* wie de minuut precies raakte, krijgt daar haar eigen moment voor */
    if (HAAR.perfect) later(() => { if (!is('minuut')) return; toon('on', [['h2', '', HAAR.vaker ? 'En ' + (HAAR.perfect === 1 ? 'één keer' : HAAR.perfect + ' keer') + ' raakte je hem precies.' : 'Je raakte hem precies.'], ['p', 'cit', '60,0 seconden'], ['p', '', 'Jouw gevoel en de klok tikten als één.']]); vorm(woord('60', H * .33, Math.min(150, Math.min(W * .36, H * .235) * 1.15)), .95); strooi(1, .8); Muziek.bel(9, .15); tril(30); }, 12200);
  }, uit() { klok = null; } },
  { in() {
    Muziek.niveau(2); blaas(260);
    vorm(bergT((s, ox, oy) => { const a = puntenVan(x => { x.setTransform(s, 0, 0, s, ox, oy); x.fillStyle = '#fff'; BERG_DELEN.forEach(d => x.fill(new Path2D(d[1]))); }), b = puntenVan(x => { x.setTransform(s, 0, 0, s, ox, oy); x.fillStyle = '#fff'; x.fill(new Path2D(BERG_GOUD)); }); return schud(a.slice(0, 900).concat(b.slice(0, 600))); }), .95);
    toon('on', [['h2', '', 'Kijk eens waar jij staat.'], ['p', 'cit', ' ']], 500); const c = blad.querySelector('.cit'); c.style.minHeight = '2.6em'; if (HAAR.berg.some(q => q.length > 45)) { c.style.fontSize = 'clamp(19px,5.4vw,23px)'; c.style.minHeight = '3.9em'; }
    lampjes = []; HAAR.berg.forEach((t, i) => later(() => { if (!is('berg')) return; const q = BERG_PT[Math.floor((.05 + .9 * i / Math.max(1, HAAR.berg.length - 1)) * (BERG_PT.length - 1))]; bergT((s, ox, oy) => lampjes && lampjes.push({ x: q[0] * s + ox, y: q[1] * s + oy, t: nu })); Muziek.bel(i); c.textContent = t; c.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], 350); }, 1700 + HAAR.berg.slice(0, i).reduce((n, q) => n + vlagTijd(q), 0) * 1000));
  }, uit() { lampjes = null; } },
  { in() {
    strooi(.9, .35); blaas(420); const d = $('#tunnel'); d.textContent = ''; d.classList.add('aan');
    /* de foto's komen één voor één van ver achteren, met de maand en haar eigen zin eronder. Elke foto komt één keer langs; daarna sluiten ze achteraan weer aan */
    tunnel = { t0: nu, rij: HAAR.fotos.map(([m, f, zin], i) => { const e = el('figure'), im = el('img'); im.src = /^data:|^\//.test(f) ? f : 'img/' + f + '.jpg'; im.alt = ''; const c = el('figcaption', '', m); if (zin) c.append(el('small', '', zin)); e.append(im, c); e.style.opacity = 0; d.append(e); return { e, i }; }) };
    toon('on', [['h2', '', 'Dit was jouw 2026.']], 700);
  }, uit() { tunnel = null; $('#tunnel').classList.remove('aan'); } },
  { in() { vorm(woord(HAAR.geheugen, H * .33, 160), 1.1); Muziek.bel(5); toon('on', [['h2', '', 'Hier sta jij voor.'], ['p', '', HAAR.zin]], 900); blad.style.paddingBottom = '17vh'; } },
  { in() {
    const st = STOFFEN.find(x => x.k === HAAR.stof) || STOFFEN[6]; zijde = 1; Rok.S.opn = .6; opn = .72; strooi(.35, .05); blaas(500); Muziek.niveau(1); startFilm();
    toon('mid', [['p', '', 'Herken je deze nog?'], ['p', '', 'Strijk er maar eens overheen']], 250); blad.lastChild.querySelectorAll('.w').forEach((w, i) => w.style.transitionDelay = (1.1 + i * .07).toFixed(2) + 's');
    later(() => { if (!is('stof')) return; opn = 1; Muziek.niveau(2); for (let i = 0; i < 6; i++) later(() => Muziek.bel(i, .1), i * 130); tril(20); if (HAAR.stofzin.length > 115) { rol(st.naam, 'Zo mag 2027 voelen.', '“' + HAAR.stofzin + '”'); return; }
      toon('on', [['h2', 'naam', st.naam], ['p', '', 'Zo mag 2027 voelen.']].concat(HAAR.stofzin ? [['p', 'cit', '“' + HAAR.stofzin + '”']] : []), 500); blad.style.paddingBottom = '104px'; }, 3500);
  }, uit() { zijde = 0; }, strijk: true },
  { in() {
    const draaide = wacht => { toon('', [['p', '', 'Jij draaide het om.'], ['p', 'cit', '“' + HAAR.om + '”']], wacht); blad.style.paddingTop = '20vh'; blad.lastChild.style.fontSize = HAAR.om.length > 170 ? 'clamp(21px,6vw,26px)' : HAAR.om.length > 90 ? 'clamp(24px,6.8vw,30px)' : 'clamp(28px,8vw,36px)'; blad.dataset.plek = H * .6; pas(blad); later(() => { if (is('stem')) inzicht('Je hoeft niet door je weerstand heen te duwen. Je mag hem omdraaien.'); }, 5200 + lees1(HAAR.om) * 1000); };
    if (!HAAR.stem) { strooi(.6, .16); loopt = 0; duur = 15.5 + lees1(HAAR.om); draaide(500); return; }
    strooi(.5, .1); toon('', [['p', '', 'Weet je nog, dat stemmetje?'], ['p', 'cit', '“' + HAAR.stem + '”']]); const b = blad; b.style.paddingTop = '20vh'; b.lastChild.style.cssText = 'color:#CFBFE0;font-size:clamp(28px,8vw,36px)'; b.dataset.plek = H * .6; pas(b);
    const n = HAAR.stem.split(/\s+/).length, weg = 3400 + n * 320;
    /* de zin begint te vervagen zodra hij er staat, en op dezelfde plek komt de nieuwe */
    later(() => { if (!is('stem')) return; loopt = 0; duur = weg / 1000 + 15.5 + lees1(HAAR.om); vervaag(b, weg); Muziek.veeg();
      later(() => { Muziek.bel(7, .14); Muziek.bel(4, .08); tril(20); draaide(); }, weg * .78); }, 900);
  }, uit() { om = null; } },
  { in() { spiraal = { t: 0, wacht: 0 }; P.forEach(p => { p.los = true; p.ta = 0; }); Muziek.niveau(2); toon('on', [['h2', '', 'Dit droom jij.'], ['p', 'cit', '“' + HAAR.droom + '”']], 2600); }, uit() { sterrenLos(); } },
  { in() {
    Muziek.niveau(1); $('#foto').className = 'aan'; strooi(.8, .1); blaas(380); const b = FW / 1080, o = H * .54 - FW * .75, ox = (W - FW) / 2;
    const L = [[652,648],[615,1050],[724,890],[402,655],[469,1268],[281,852],[757,1272],[304,1073],[586,686],[847,1055],[537,875],[199,1240],[881,1265],[734,703],[446,1068],[802,846],[334,694],[609,1255],[740,1032],[382,855],[346,1272],[493,685],[230,1020],[659,838]];
    toon('', [['h2', '', 'Al die ochtenden stond zij voor je.']], 500); blad.style.paddingTop = '44px'; lampjes = [];
    L.forEach(([x, y], i) => later(() => { if (!is('foto')) return; lampjes && lampjes.push({ x: x * b + ox, y: y * b + o, t: nu }); Muziek.bel(i % 9, .05); }, 1500 + i * 120));
    later(() => { if (is('foto')) hint('Veeg over de jurk en laat haar draaien'); }, 4400);
  }, uit() { lampjes = null; $('#foto').className = ''; }, veeg: true },
  { in() {
    toon('', []); lampjes = null; $('#foto').className = 'aan'; $('#echt').style.visibility = 'hidden'; strooi(.9, .12); Muziek.niveau(3); tril([30, 60, 30]);
    draai = nu; jurkAan = true; $('#gl').classList.add('nu', 'aan'); Object.assign(Rok.S, { foto: 1, op: 0, diep: 0, vel: 0, rand: 0, roos: 0, wijd: 0, gloed: 0, lag: 0, spin: Math.PI });
    bijt = [
      [.9, () => { $('#foto').className = 'weg'; }],
      [1.6, () => Muziek.zwiep()],
      [2.5, () => { $('#foto').className = ''; Muziek.niveau(4); $('#stralen').classList.add('aan'); }],
      [3.1, () => { P.forEach(p => { const a = Math.random() * TAU, r = FW * (.1 + .36 * Math.random()); p.x = W / 2 + Math.cos(a) * r; p.y = H * (.34 + .38 * Math.random()); p.vx = Math.cos(a) * 330 * Math.random(); p.vy = 60 - 90 * Math.random(); p.a = .9; }); strooi(1, 1); Muziek.bel(7, .12); tril(25); }],
      [3.7, () => { toon('on', [], 100); }],
      [6.15, () => { $('#wijzer').classList.add('aan'); }],
      [6.75, () => { strooi(.8, .28); tril(40); $('#roos').classList.add('aan'); for (let i = 0; i < 8; i++) later(() => Muziek.bel(i, .12), i * 90); toon('on', [['h2', '', 'Al die tijd stond je kompas hier al op je te wachten.']], 500); blad.style.paddingBottom = 'max(66px,12vh)'; }]
    ];
    draaiBeeld(0); if (Rok.ok) Rok.teken(true);
  }, uit() { bijt = []; }, min: 10400 },
  { in() {
    Muziek.niveau(3); strooi(0); /* het kompas staat rustig, zonder band lichtjes */ naald.aan = true; naald.h = Math.PI * 1.15; naald.v = 9; $('#naald').animate([{ opacity: 0 }, { opacity: 1 }], { duration: 500, fill: 'forwards' });
    toon('on', [['h2', '', 'Een kompas wijst naar het noorden. Dat van jou wijst naar jou.']], 1500); blad.style.paddingBottom = 'max(66px,12vh)';
  }, min: 3200 },
  { in() { toon('on', [['p', '', 'De naald is je intentie'], ['p', 'cit', '“' + HAAR.intentie + '”']], 200); blad.style.paddingBottom = 'max(62px,12vh)'; Muziek.bel(6); }, min: 1500 },
  { in() {
    if (!vol.some(Boolean)) { toon('on', [['h2', '', 'Je kompas wacht op jouw woorden.']]); blad.style.paddingBottom = 'max(110px,20vh)'; kompas = true; later(() => $('#knoppen').classList.add('aan'), 1500); return; }
    balkMaak(8); gevonden.forEach(i => balk.children[i].classList.add('b')); Muziek.niveau(2); toon('on', [['h2', '', 'Geef je kompas een zwaai.']]); blad.style.paddingBottom = 'max(62px,12vh)'; kompas = true; $('#tik').setAttribute('aria-label', 'Geef je kompas een zwaai'); } }
];
const gevonden = new Set();
/* ---------- de dagen die er nog bij hoorden ---------- */
const film = document.createElement('video'); film.muted = true; film.loop = true; film.playsInline = true; film.setAttribute('playsinline', ''); film.preload = 'auto';
function laadFilm() { if (!HAAR.stof) return; film.src = FILMS + HAAR.stof + '.mp4'; film.playbackRate = HAAR.stof === 'satijn' ? .6 : .8; Rok.film(film); }
function startFilm() { const p = film.play(); if (p && p.catch) p.catch(() => { }); }
const achter = (src, aan) => { const p = $('#plaatje'); if (src) p.querySelector('img').src = src; p.classList.toggle('aan', aan); };
const NIEUW = {
  kaarten: { in() {
    Muziek.niveau(1); strooi(.8, .16); const d = $('#kaarten'); const rug = '<i></i>', kaart = (n, b, c) => '<div class="kk ' + c + '"><div class="om"><div class="rug">' + rug + '</div><div class="voor"><img src="img/' + (KAARTEN[n] || KAARTEN.Nu)[0] + '.jpg" alt=""><span>' + (b ? '<small>' + b + '</small>' : '') + '<b></b></span></div></div></div>';
    const drie = !!HAAR.k3, een = !!HAAR.woord; d.innerHTML = kaart(HAAR.k1, 'Verleden', 'a') + kaart(HAAR.k2, 'Heden', 'b') + kaart(HAAR.k3, 'Toekomst', 'c') + kaart(HAAR.woord, '', 'd'); [HAAR.k1, HAAR.k2, HAAR.k3, HAAR.woord].forEach((t, i) => d.querySelectorAll('b')[i].textContent = t || ''); d.className = 'aan'; const K = d.querySelectorAll('.kk');
    if (drie) { toon('on', [['h2', '', 'Deze kaarten riepen jou.']], 500); [0, 1, 2].forEach(i => later(() => { K[i].classList.add('open'); Muziek.bel(i * 2, .13); tril(10); const q = K[i].getBoundingClientRect(), t = T.getBoundingClientRect(); P.slice(i * 90, i * 90 + 90).forEach(p => { p.x = q.left - t.left + Math.random() * q.width; p.y = q.top - t.top + Math.random() * q.height; p.vx = (Math.random() - .5) * 260; p.vy = -Math.random() * 220; p.a = 1; }); }, 1900 + i * 1250)); }
    if (een) { const t0 = drie ? 8600 : 300; if (!drie) [0, 1, 2].forEach(i => K[i].style.display = 'none'); later(() => { d.classList.add('een'); toon('on', [['p', '', drie ? 'En dit werd jouw woord voor 2027.' : 'Dit werd jouw woord voor 2027.']], 500); }, t0); later(() => { K[3].classList.add('open'); Muziek.bel(8, .14); flits(.35); tril(20); }, t0 + 1500); }
  }, uit() { $('#kaarten').className = ''; } },
  wiel: { in() {
    Muziek.niveau(2); const n = HAAR.wiel.length, R = W * .034, V = HAAR.wiel.map((v, i) => { const a = i / n * TAU; return [Math.cos(a) * v * R, Math.sin(a) * v * R]; }), pt = [];
    for (let i = 0; i < N; i++) { const z = Math.random(); if (z < .62) { const k = Math.random() * n | 0, f = Math.random(), A = V[k], B = V[(k + 1) % n]; pt.push([mix(A[0], B[0], f), mix(A[1], B[1], f), k + f]); } else if (z < .92) { const k = Math.random() * n | 0, f = Math.random(); pt.push([V[k][0] * f, V[k][1] * f, k]); } else { const a = Math.random() * TAU; pt.push([Math.cos(a) * 7 * Math.random(), Math.sin(a) * 7 * Math.random(), -9]); } }
    const laag = HAAR.laag; P.forEach((p, i) => { const q = pt[i]; p.los = false; p.rx = q[0]; p.ry = q[1]; p.ta = .5 + Math.random() * .5; p.s = .9 + Math.random() * .6; p.k = 2.4; p.x = -W * .5 + q[0]; p.y = H * .36 + q[1]; p.vx = p.vy = 0; p.dicht = Math.abs(q[2] - laag) < .45 || q[2] > n - .45 && laag === 0; });
    draaiwiel = { t: 0, V, grond: H * .36 + 10 * R, eind: Math.random() * TAU }; /* het wiel rolt binnen en stopt waar het stopt; het laagste gebied licht op, waar dat ook zit */
    toon('on', [['h2', '', 'Zo rolde jouw wiel.']], 500);
    later(() => { if (!is('wiel')) return; toon('on', [['p', '', 'Hier mag het in 2027 ronder worden:'], ['h2', 'naam', HAAR.aandacht]]); Muziek.bel(5, .13); tril(15); }, 6600);
  }, uit() { draaiwiel = null; P.forEach(p => p.dicht = false); } },
  twee: { in() {
    Muziek.niveau(1); P.forEach(p => { p.los = true; p.ta = 0; }); lijn = { t: 0 }; toon('on', [['h2', '', 'Het begint met één lichtje.']], 700); for (let i = 0; i < 7; i++) later(() => Muziek.bel(i, .05 + i * .01), 1400 + i * 850);
    later(() => { if (is('twee')) toon('on', [['p', '', 'Dit is jouw eerste 2%:'], ['p', 'cit', '“' + HAAR.twee + '”']]); }, 5400);
  }, uit() { lijnLos(); } },
  vuur: { in() {
    Muziek.niveau(0); achter('img/vuur.jpg', true); gloed = true; strooi(.9, .12); toon('on', [['p', '', 'Op de langste nacht werd het stil bij het vuur.']], 900); later(() => { if (is('vuur')) { toon('on', [['p', '', 'En toen kwam dit boven:'], ['p', 'cit', '“' + HAAR.stil + '”']]); Muziek.bel(3, .12); } }, 5600);
  }, uit() { achter('', false); gloed = false; } },
  kaars: { in() {
    Muziek.niveau(0); const cx = W / 2, top = H * .30, pt = []; for (let i = 0; i < N; i++) { const z = Math.random(); if (z < .42) { const f = Math.random(), b = Math.sin(Math.PI * Math.pow(f, .62)) * 25 * (1 - f * .28); pt.push([cx + (Math.random() * 2 - 1) * b, top + 8 - f * 92, 1 + f]); } else { const y = Math.random(), k = Math.random(); pt.push([cx + (k < .5 ? -1 : 1) * (15 - Math.pow(Math.random(), 3) * 15), top + 22 + y * H * .25, 0]); } }
    vorm(pt, .95); P.forEach((p, i) => { const q = pt[Math.floor(i * pt.length / N)]; p.vl = q[2]; p.bx = q[0]; }); toon('on', [['h2', '', 'Op ' + HAAR.jarig + ' brandt dit kaarsje voor jou.'], ['p', '', 'Dan krijg je post van iemand die er elke dag bij was.']], 900); Muziek.bel(6, .1);
  }, uit() { P.forEach(p => p.vl = 0); } },
  stap: { in() {
    Muziek.niveau(1); P.forEach(p => { p.ta = 0; p.los = true; });
    const n = 6, per = Math.floor(N / n), L = Math.min(76, H * .115), pad = f => [W * .5 + Math.sin(f * 2.6 - .7) * W * .10, H * .50 - f * H * .34];
    /* a over de breedte, b van de tenen (0) naar de hak (1), in voetlengtes; de binnenkant van de voet is a<0 */
    const bal = (a, b, k) => Math.pow((a - .012 + (b - .3) * .10) / (.185 * k), 2) + Math.pow((b - .29) / (.29 * k), 2) < 1, hak = (a, b, k) => Math.pow((a + .02) / (.135 * k), 2) + Math.pow((b - .84) / (.155 * k), 2) < 1;
    const zool = (a, b) => bal(a, b, 1) && (!bal(a, b, .8) || Math.random() < .42) || hak(a, b, 1) && (!hak(a, b, .74) || Math.random() < .42);
    for (let k = 0; k < n; k++) {
      const f = k / (n - 1), [x, y] = pad(f), [x2, y2] = pad(f + .02), h = Math.atan2(x2 - x, y - y2), z = k % 2 ? 1 : -1, d = h + z * .13, ox = x + Math.cos(h) * z * L * .24, oy = y + Math.sin(h) * z * L * .24, laatst = k === n - 1, v = []; while (v.length < per) { const a = Math.random() * .5 - .25, b = Math.random(); if (zool(a, b)) v.push([a, b]); }
      later(() => { if (!is('stap') || halo) return; v.forEach(([a, b], i) => { const p = P[k * per + i], u = a * L * z, w = (b - .5) * L; later(() => { p.los = false; p.tx = ox + Math.cos(d) * u - Math.sin(d) * w; p.ty = oy + Math.sin(d) * u + Math.cos(d) * w; p.x = p.tx + (Math.random() - .5) * 5; p.y = p.ty - 7; p.vx = p.vy = 0; p.a = 0; p.ta = .6 + Math.random() * .4; p.s = laatst ? .92 : .8; p.k = 1.5; }, (1 - b) * 260); }); /* de stap erachter dooft langzaam, zodat je haar ziet lopen */
        for (let q = 0; q < k; q++) for (let i = 0; i < per; i++) P[q * per + i].ta = Math.max(.2, .62 - (k - q) * .09); Muziek.bel(k % 2 ? 1 : 0, laatst ? .13 : .05); tril(laatst ? 25 : 9); if (laatst) ringen = { t: nu, x: ox, y: oy, r: .5 }; }, 500 + k * 620);
    }
    toon('on', [['h2', '', 'Je eerste stap in januari.']], 900); later(() => { if (is('stap')) { toon('on', [['p', '', 'Je eerste stap in januari:'], ['p', 'cit', '“' + HAAR.stap + '”']]); Muziek.bel(6, .12); } }, 5600);
  }, uit() { ringen = null; } },
  dress: { in() {
    Muziek.niveau(2); strooi(.8, .16); blaas(700); const k = Math.max(0, DRESS.findIndex(d => d[0] === HAAR.dress)), d = $('#rek'); d.innerHTML = '<div class="stang"></div><div class="rij">' + [...DRESS.filter((x, i) => i !== k).slice(0, 3), DRESS[k], ...DRESS.filter((x, i) => i !== k).slice(3)].map((x, i) => '<img src="img/k-' + x[1] + '.webp" alt="" class="' + (i === 3 ? 'mijn' : '') + '" style="--d:' + (i * .13 % .9).toFixed(2) + 's">').join('') + '</div>'; d.className = ''; /* pas tonen als alle kleding er echt hangt */
    const rij = d.querySelector('.rij'), doel = d.querySelector('.mijn'); rij.style.transform = 'translateX(40px)'; Promise.all([...d.querySelectorAll('img')].map(i => i.decode ? i.decode().catch(() => { }) : 0)).then(() => { if (!is('dress')) return; d.classList.add('aan'); const x = doel.offsetLeft + doel.offsetWidth / 2 - W / 2; rij.animate([{ transform: 'translateX(40px)' }, { transform: 'translateX(' + -x + 'px)' }], { duration: rust ? 10 : 7600, easing: 'cubic-bezier(.35,.05,.3,1)', fill: 'forwards' }); });
    toon('on', [['p', '', 'Weet je al wat je aandoet?']], 500); later(() => { if (!is('dress')) return; d.classList.add('gekozen'); toon('on', [['p', '', 'Jouw dresscode'], ['h2', 'naam', HAAR.dress]]); Muziek.bel(7, .14); Muziek.bel(4, .1); tril(20); knalZacht(W / 2, H * .36); }, 7900);
  }, uit() { $('#rek').className = ''; } },
  /* haar antwoord op dag 18 krijgt een eigen scherm: de druppel valt, en het goud gaat bewegen */
  beweeg: { in() {
    if (!HAAR.beweging) { later(() => inzicht(OOGOPENER.beweeg[1]()), 200); return; }
    Muziek.niveau(2); water = { t: 0, n: 0 }; const R = Math.max(W * .66, 250); P.forEach((p, i) => { const a = i * 2.39996; p.r = Math.sqrt((i + .5) / N); p.wx = Math.cos(a) * p.r * R; p.wy = Math.sin(a) * p.r * R * .36; p.los = false; p.k = 1 + Math.random() * .6; p.s = .7 + Math.random() * .5; });
    const n = HAAR.beweging.length; toon('on heel', [['p', '', 'En dit breng jij in 2027 in beweging:'], ['p', 'cit', '“' + HAAR.beweging + '”']], 1500); blad.lastChild.style.fontSize = n > 130 ? 'clamp(22px,6.2vw,27px)' : n > 70 ? 'clamp(25px,7vw,31px)' : 'clamp(30px,8.6vw,38px)'; if (n > 100) blad.lastChild.style.maxWidth = 'none';
  }, uit() { water = null; } }
};
/* de kleding staat al klaar voordat het rek in beeld komt */
const KLEDING = DRESS.map(x => { const i = new Image(); i.src = 'img/k-' + x[1] + '.webp'; if (i.decode) i.decode().catch(() => { }); return i; });
let gloed = false;
const knalZacht = (x, y) => P.slice(0, 260).forEach(p => { const a = Math.random() * TAU, v = 60 + Math.random() * 300; p.x = x; p.y = y; p.vx = Math.cos(a) * v; p.vy = Math.sin(a) * v; p.a = 1; p.los = true; p.ta = Math.random() < .3 ? .6 : 0; });
/* volgorde van de avond: haar jaar, haar droom, haar droom in het nu, haar eerste stap, de jurk, het kompas. Achter elk scherm de rustige kijktijd in seconden. */
const lees1 = (...t) => t.join(' ').split(/\s+/).length * .42;
const vlagTijd = t => Math.max(1.15, .55 + t.split(/\s+/).length * .24), bergTijd = () => HAAR.berg.reduce((n, t) => n + vlagTijd(t), 1.15);
const KRING_LOS = ['berg', 'fotos', 'waarden', 'droom', 'beweeg', 'vuur', 'kaars', 'stap'];
const RIJ = [
  ['post', OUD[0], () => 0], ['open', OUD[1], () => 6.5 + lees1(HAAR.kaart || '')], ['licht', OUD[2], () => over.length ? 18 : 13], ['minuut', OUD[3], () => 11.5], ['berg', OUD[4], () => 4.4 + bergTijd()], ['fotos', OUD[5], fotoTijd],
  ['waarden', OUD[6], () => 7 + lees1(HAAR.zin)], ['kaarten', NIEUW.kaarten, () => HAAR.k3 && HAAR.woord ? 15 : 9], ['wiel', NIEUW.wiel, () => 13], ['stof', OUD[7], () => HAAR.stofzin.length > 115 ? 60 : 11.5 + lees1(HAAR.stofzin)], ['droom', OUD[9], () => 8 + lees1(HAAR.droom)],
  ['stem', OUD[8], () => HAAR.stem ? 0 : 15.5 + lees1(HAAR.om)], ['dress', NIEUW.dress, () => 12], ['beweeg', NIEUW.beweeg, () => 8], ['twee', NIEUW.twee, () => 13], ['vuur', NIEUW.vuur, () => 12 + lees1(HAAR.stil)], ['kaars', NIEUW.kaars, () => 11], ['stap', NIEUW.stap, () => 12 + lees1(HAAR.stap)],
  ['foto', OUD[10], () => 16], ['draai', OUD[11], () => 17], ['naald', OUD[12], () => 11], ['intentie', OUD[13], () => 8.5 + lees1(HAAR.intentie)], ['kompas', OUD[14], () => 0]
]
/* vulde zij een luikje niet in, dan valt haar eigen scherm weg. De gouden kring met de zin van de kalender blijft, behalve waar die zonder haar antwoord nergens op slaat. */
  .map(x => D24 && D24.heeft[x[0]] === false && KRING_LOS.includes(x[0]) ? [x[0], { in() { later(() => inzicht(OOGOPENER[x[0]][1]()), 200); } }, () => 6.4 + lees1(OOGOPENER[x[0]][1]())] : x)
  .filter(x => !D24 || D24.heeft[x[0]] !== false || KRING_LOS.includes(x[0]));
const SC = RIJ.map(x => x[1]), DUUR = RIJ.map(x => x[2]), ix = n => RIJ.findIndex(x => x[0] === n), is = n => bezig >= 0 && RIJ[bezig][0] === n;
const PLEK = D24 ? D24.plek : 'dag24-plek'; let bezig = -1, sinds = 0;
/* Rustig vanzelf verder. Elk scherm krijgt leestijd, en een langere zin krijgt meer tijd. Vinger vasthouden = langer kijken, tikken = zelf verder. */
let loopt = 0, duur = 0;
/* er komt iets bij: een inzicht dat past bij wat zij invulde */
function extra(n) {
  halo = null; T.classList.remove('kringt');
  const o = OOGOPENER[n]; if (o && !(D24 && D24.heeft[n] === false)) { const na = (n === 'kaarten' && !(HAAR.k3 && HAAR.woord) ? (HAAR.k3 ? 8.5 : 7) : n === 'berg' ? 1.45 + bergTijd() : typeof o[0] === 'function' ? o[0]() : o[0]) + ({ droom: langer(HAAR.droom), beweeg: lees1(HAAR.beweging), twee: langer(HAAR.twee), vuur: langer(HAAR.stil), stap: langer(HAAR.stap) }[n] || 0), t = o[1](); duur = Math.max(duur, na + 5.2 + lees1(t)); later(() => { if (!is(n) || !blad) return; inzicht(t); }, na * 1000); }
  const D = { minuut: 1, berg: 3, fotos: 4, waarden: 7, kaarten: 8, wiel: 10, stof: 11, droom: 12, stem: 16, dress: 18, beweeg: 18, twee: 19, vuur: 21, kaars: 22, stap: 23 }[n];
  $('#slot').classList.toggle('aan', !!D);
  try { if (bezig > 2) localStorage.setItem(PLEK, bezig >= ix('naald') ? 'kompas' : n); } catch (e) { }
}
/* terugkomen zonder opnieuw te hoeven beginnen */
function naarKompas() {
  Muziek.start(); strooi(0); Object.assign(Rok.S, { foto: 0, op: 1, wijd: 1, roos: 1, kijk: Math.PI / 2, spin: Math.PI, lag: 0, gloed: 0 }); draai = null; jurkAan = true; ['#gl', '#stralen', '#roos', '#wijzer'].forEach(x => $(x).classList.add('aan')); naald.aan = true; naald.h = 2; naald.v = 4; $('#naald').animate([{ opacity: 0 }, { opacity: 1 }], { duration: 500, fill: 'forwards' }); $('#terug').classList.remove('aan'); naar(ix('kompas')); $('#knoppen').classList.add('aan');
}
/* de cadeaus die ze nog niet uitpakte, opgelicht in de jurk. Na elk cadeau komt ze hier terug. Na het laatste begint de wrap opnieuw, zodat alles wat ze net invulde erin zit. */
const DOOS = {1:[616,572,685,721],2:[544,942,677,1099],3:[687,831,757,911],4:[363,565,444,721],5:[438,1180,499,1313],6:[218,765,337,906],7:[708,1205,797,1311],8:[274,1025,337,1094],9:[545,622,622,721],10:[790,984,889,1091],11:[440,737,627,913],12:[131,1125,286,1301],13:[795,1175,950,1299],14:[680,664,780,721],15:[341,992,547,1099],16:[745,763,844,906],17:[300,639,368,719],18:[506,1115,707,1315],19:[676,927,792,1096],20:[335,772,437,911],21:[278,1157,430,1311],22:[440,582,544,721],23:[185,915,282,1089],24:[623,744,691,911]};
function overKaart() {
  const n = over.length, plaat = $('#over .jurk');
  $('#over h2').textContent = n === 1 ? 'Dit cadeau wacht nog op jou' : 'Deze cadeaus wachten nog op jou'; $('#over p').textContent = n === 1 ? 'Tik erop en pak het uit. Daarna begint je terugblik opnieuw, helemaal compleet.' : 'Tik er een aan en pak het uit. Daarna sta je vanzelf weer hier.';
  $('#overdicht').textContent = n === 1 ? 'Verder kijken zonder dit cadeau' : 'Verder kijken zonder deze cadeaus';
  plaat.querySelectorAll('button').forEach(b => b.remove());
  over.forEach((d, i) => { const [x, y, r, o] = DOOS[d], w = r - x, h = o - y, b = el('button'); b.type = 'button'; b.setAttribute('aria-label', 'Cadeau ' + d); b.style.cssText = 'left:' + x / 10.8 + '%;top:' + y / 16.2 + '%;width:' + w / 10.8 + '%;height:' + h / 16.2 + '%;animation-delay:' + (.3 + i * .12) + 's'; const v = el('i'); v.style.cssText = 'background-size:' + 1080 / w * 100 + '% auto;background-position:' + x / (1080 - w) * 100 + '% ' + y / (1620 - h) * 100 + '%'; b.append(v); b.onclick = () => { Muziek.bel(5, .12); D24.open(d, true); }; plaat.append(b); });
  $('#over').classList.add('aan'); $('#weg').classList.add('aan');
}
$('#vul').onclick = () => { Muziek.start(); overKaart(); };
$('#overdicht').onclick = () => { Muziek.start(); $('#over').classList.remove('aan'); naar(D24 && D24.ronde ? 0 : ix('licht') + 1); };
function welkomTerug() {
  if (D24 && D24.ronde) { if (over.length) overKaart(); else naar(0); return true; }
  let n = ''; try { n = localStorage.getItem(PLEK) || ''; } catch (e) { } if (!n || (n !== 'kompas' && ix(n) < 3)) return false;
  $('#terug h2').textContent = n === 'kompas' ? 'Je kompas ligt klaar' : 'Fijn dat je er weer bent'; $('#tv').hidden = n === 'kompas'; $('#terug').classList.add('aan');
  $('#tv').onclick = () => { Muziek.start(); strooi(.5, .3); $('#terug').classList.remove('aan'); naar(ix(n)); }; $('#tk').onclick = naarKompas; $('#to').onclick = () => { $('#terug').classList.remove('aan'); naar(0); }; return true;
}
function vanzelf(dt) {
  if (!duur || bezig < 1 || (neer && !SC[bezig].strijk) || kompas || document.hidden || ['#boek', '#invul', '#bewaar', '#over'].some(x => $(x) && $(x).classList.contains('aan'))) return;
  loopt += dt; const b = balk.children[bezig]; if (b) b.style.setProperty('--v', Math.min(1, loopt / duur).toFixed(3));
  if (loopt >= duur) { duur = 0; if (is('foto')) richt = 1; naar(bezig + 1); }
}
const balk = $('#balk'), balkMaak = n => { balk.textContent = ''; for (let i = 0; i < n; i++) balk.append(el('i')); }; balkMaak(ix('kompas'));
function naar(i) {
  if (i < 0 || i >= SC.length) return; halo = null; T.classList.remove('kringt'); klokken.splice(0).forEach(clearTimeout); if (bezig >= 0 && SC[bezig].uit) SC[bezig].uit(); hint('');
  if (i < 2) document.documentElement.classList.remove('stil'); if (i < 2) $('#post').className = ''; else $('#post').className = 'open om weg';
  bezig = i; sinds = performance.now(); zet('#kiezen', 'aan', i === 0); zet('#weg', 'aan', i > 0 && i < ix('kompas')); zet('#uit', 'aan', i === 0 || i === ix('kompas')); if (D24 && i === ix('kompas')) D24.klaar(); if (i === 0 || i >= ix('kompas')) Wakker.uit(); else Wakker.aan(); zet('#lang', 'aan', i === 0); $('#nav').className = (i > 0 ? 'aan' : '') + (i === ix('kompas') ? ' k' : ''); loopt = 0; duur = DUUR[i](); if (i < ix('kompas') && balk.children.length !== ix('kompas')) balkMaak(ix('kompas')); [...balk.children].forEach((b, k) => { b.classList.toggle('b', k < i); b.style.setProperty('--v', 0); }); SC[i].in(); extra(RIJ[i][0]);
}

/* ---------- kompas ---------- */
const naald = { aan: false, h: 0, v: 0 }, roos = $('#roos');
/* kan een telefoon of browser de draaiende jurk niet tekenen, dan staat de kompasster er als plaatje */
let sterP = null;
STREEK.forEach((s, i) => roos.append(el('b', i % 2 ? 'k' : '', LETTERS[i])));
const RAND = (() => { let s = '<circle r="96" fill="rgba(30,8,50,.55)" stroke="#EBCF92" stroke-width="1"/><circle r="83" fill="none" stroke="#C9A052" stroke-width=".6"/><circle r="60" fill="none" stroke="#C9A052" stroke-width=".4" stroke-dasharray=".6 2.4"/>'; for (let i = 0; i < 72; i++) s += '<path d="M0 -' + (i % 9 ? (i % 3 ? 92 : 90) : 87) + 'V-96" stroke="#EBCF92" stroke-width="' + (i % 3 ? .5 : .9) + '" transform="rotate(' + i * 5 + ')"/>'; return s; })(); $('#wijzer').innerHTML = RAND; if (!Rok.ok) { $('#wijzer').insertAdjacentHTML('beforeend', '<image href="img/roos-ster.webp" x="-130.6" y="-130.6" width="261.2" height="261.2" style="opacity:0;transition:opacity 2s"/>'); sterP = $('#wijzer image'); }
let doel = null, dv = 0, pak = null, stil = true, laatste = -1, vak8 = 0, gezwaaid = false;
let vol = STREEK.map(s => !!s[2]); [...roos.children].forEach((b, i) => b.classList.toggle('leeg', !vol[i]));
const onder = () => ((Math.round(Rok.S.spin / (TAU / 8)) % 8) + 8) % 8; /* streek i hangt op -i*45 graden, dus hij staat onderaan als spin = i*45 */
const kort = (t, max) => { if (t.length <= max + 15) return t; const p = t.slice(0, max).search(/[.!?][^.!?]*$/); if (p > 35) return t.slice(0, p + 1); return t.slice(0, max).replace(/[\s,;]+\S*$/, '') + '…'; };
function lees(i) {
  if (blad) { blad.classList.remove('aan'); blad.style.visibility = 'hidden'; }
  const d = $('#lees').firstElementChild, s = STREEK[i]; d.textContent = ''; d.append(el('h3', '', s[1]), el('p', s[2].length > 90 ? 'lang' : '', '“' + kort(s[2], 105) + '”')); pas(d, $('#knoppen').getBoundingClientRect().top - $('#lees').getBoundingClientRect().top - 12);
  $('#lees').classList.add('aan'); Muziek.bel(i, .13); Muziek.bel((i + 2) % 9, .08); tril(18); const [x, y] = Rok.midden(); const r = Rok.straal() * 1.2; P.slice(0, 160).forEach((p, i) => { const a = (Math.random() - .5) * 1; p.x = x + Math.sin(a) * r; p.y = y + Math.cos(a) * r; p.vx = Math.sin(a) * 160 * Math.random(); p.vy = 130 * Math.random(); p.a = .8; p.ta = i % 6 ? 0 : .5; p.los = true; });
}
function zwaai(v) { if (!vol.some(Boolean)) return; doel = null; dv = v; stil = false; pak = null; $('#lees').classList.remove('aan'); hint(''); if (!gezwaaid) { gezwaaid = true; if (blad) blad.classList.remove('aan'); } Muziek.niveau(3); }
function hoek(e) { const r = T.getBoundingClientRect(), [x, y] = Rok.midden(); return Math.atan2(e.clientX - r.left - x, e.clientY - r.top - y); }

/* ---------- vingers ---------- */
const tik = $('#tik'); let neer = null;
tik.addEventListener('pointerdown', e => { neer = { x: e.clientX, y: e.clientY, t: performance.now(), px: e.clientX }; try { tik.setPointerCapture(e.pointerId); } catch (x) { } if (kompas) { pak = { h: hoek(e), t: performance.now(), v: 0 }; dv = 0; } });
tik.addEventListener('pointermove', e => {
  if (!neer) return;
  if (kompas && pak) { const h = hoek(e), t = performance.now(); let d = h - pak.h; d = Math.atan2(Math.sin(d), Math.cos(d)); if (Math.abs(d) > .002) { Rok.S.spin += d; const dt = Math.max(8, t - pak.t) / 1000; pak.v = mix(pak.v, d / dt, .45); pak.h = h; pak.t = t; stil = false; if (Math.hypot(e.clientX - neer.x, e.clientY - neer.y) > 12) { $('#lees').classList.remove('aan'); hint(''); } } }
  else if (SC[bezig].strijk) { const q = T.getBoundingClientRect(); Rok.S.vx = (e.clientX - q.left) / W; Rok.S.vy = 1 - (e.clientY - q.top) / H; Rok.S.vz = 1; hint(''); }
  else if (SC[bezig].veeg && Math.hypot(e.clientX - neer.x, e.clientY - neer.y) > 46) { const dx = e.clientX - neer.x; richt = dx < 0 ? -1 : 1; neer = null; zelf = true; setTimeout(() => zelf = false, 400); naar(ix('draai')); }
});
let zelf = false;
const los = e => {
  if (!neer) return; const n = neer, ver = Math.hypot(e.clientX - n.x, e.clientY - n.y); neer = null; zelf = true; setTimeout(() => zelf = false, 60);
  if (kompas) { const oud = performance.now() - pak.t > 90 ? 0 : pak.v; pak = null; if (ver < 10) zwaai((Math.random() < .5 ? -1 : 1) * (9 + Math.random() * 7)); else zwaai(kl(Math.abs(oud) < 1.5 ? oud : oud * 1.25, -22, 22)); return; }
  if (performance.now() - n.t > 450 || (ver > 30 && !SC[bezig].veeg)) return; /* vasthouden is kijken, loslaten gaat rustig door */ stapje(e.clientX - T.getBoundingClientRect().left < W * .33 && bezig > 0 && bezig < ix('draai') ? -1 : 1);
};
/* terugbladeren: met de pijltjes, links op het scherm, of met je vinger over de gouden lijn bovenaan. Wie terugkijkt, houdt zelf het tempo. */
function spring(i) { if (i < 0 || i === bezig) return; Muziek.start(); if (bezig >= ix('draai')) i > ix('draai') ? draaiAf() : uitKompas(); om = null; naar(i); }
/* doortikken terwijl de jurk nog draait: dan staat het kompas er meteen */
function draaiAf() { if (draai == null) return; draai = null; jurkAan = true; Object.assign(Rok.S, { foto: 0, op: 1, wijd: 1, roos: 1, kijk: Math.PI / 2, spin: Math.PI, lag: 0, gloed: 0 }); $('#foto').className = ''; ['#gl', '#stralen', '#roos', '#wijzer'].forEach(x => $(x).classList.add('aan')); }
function terug() { spring(kompas ? ix('stap') : bezig >= ix('draai') ? ix('foto') : bezig - 1); }
$('#nt').onclick = terug; $('#nv').onclick = () => { if (is('foto')) richt = 1; spring(bezig + 1); };
{ const g = $('#greep'); let k = -1; const waar = e => { const r = balk.getBoundingClientRect(); return kl(Math.floor((e.clientX - r.left) / r.width * balk.children.length), 0, ix('foto')); }, wijs = i => [...balk.children].forEach((b, j) => b.classList.toggle('hier', j === i));
  g.addEventListener('pointerdown', e => { if (kompas) return; k = waar(e); wijs(k); try { g.setPointerCapture(e.pointerId); } catch (x) { } }); g.addEventListener('pointermove', e => { if (k < 0) return; k = waar(e); wijs(k); });
  g.addEventListener('pointerup', () => { if (k < 0) return; const i = k; k = -1; wijs(-1); spring(i); }); g.addEventListener('pointercancel', () => { k = -1; wijs(-1); }); }
function stapje(d) { if (d < 0) { terug(); return; } if (om && d > 0) { if (performance.now() - sinds > 900) { hint(''); om(); } return; } if (is('foto')) richt = 1; if (performance.now() - sinds < (SC[bezig].min || 650)) return; Muziek.start(); naar(bezig + d); }
tik.addEventListener('pointerup', los); tik.addEventListener('pointercancel', () => { neer = null; if (kompas && pak) { pak = null; zwaai(0); } });
tik.addEventListener('click', () => { if (zelf) return; kompas ? zwaai(12 + Math.random() * 6) : stapje(1); });
/* het scherm blijft aan zolang de wrap loopt, ook als je alleen kijkt; bij het kompas mag de telefoon weer gewoon slapen */
const Wakker = (() => {
  let slot = null, v = null, bezigMet = false, wil = false;
  const film2 = () => { if (!v) { v = document.createElement('video'); v.src = 'film/wakker.mp4'; v.playsInline = true; v.setAttribute('playsinline', ''); v.setAttribute('aria-hidden', 'true'); v.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:.01;pointer-events:none;z-index:0'; v.onended = () => { if (wil) { v.currentTime = 0; v.play().catch(() => { }); } }; T.prepend(v); } if (v.paused) v.play().catch(() => { }); };
  async function aan() { wil = true; if (slot || bezigMet || document.hidden) return; if (!navigator.wakeLock) { film2(); return; } bezigMet = true; try { slot = await navigator.wakeLock.request('screen'); slot.addEventListener('release', () => slot = null); if (!wil) uit(); } catch (e) { film2(); } bezigMet = false; }
  function uit() { wil = false; if (slot) slot.release().catch(() => { }); slot = null; if (v) v.pause(); }
  return { aan, uit, staat: () => slot ? 'slot' : v && !v.paused ? 'film' : 'uit' };
})();
const wakkerNu = () => { if (bezig > 0 && !kompas) Wakker.aan(); };
addEventListener('pointerup', () => setTimeout(wakkerNu, 0)); document.addEventListener('visibilitychange', () => { if (!document.hidden) wakkerNu(); });
addEventListener('keydown', e => { if ($('#boek').classList.contains('aan') || $('#invul') && $('#invul').classList.contains('aan')) return; if (e.key === 'ArrowRight' && !kompas) stapje(1); if (e.key === 'ArrowLeft' && bezig > 0) stapje(-1); });
$('#geluid').addEventListener('click', () => { Muziek.start(); $('#geluid').classList.toggle('uit', !Muziek.wissel()); });
document.addEventListener('visibilitychange', () => Muziek.slaap(document.hidden));
const uitKompas = () => { kompas = jurkAan = naald.aan = gezwaaid = false; draai = null; stil = true; laatste = -1; Rok.S.gloed = 0; ['#gl', '#stralen', '#roos', '#wijzer', '#lees', '#knoppen', '#terug'].forEach(s => $(s).classList.remove('aan')); $('#naald').animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, fill: 'forwards' }); balkMaak(ix('kompas')); tik.setAttribute('aria-label', 'Verder'); $('#foto').className = ''; $('#echt').style.visibility = ''; $('#gl').classList.remove('nu'); Rok.S.foto = 0; };
const herstart = () => { gevonden.clear(); delete $('#open').dataset.af; $('#open').textContent = 'Open mijn kompas'; uitKompas(); naar(0); };
$('#opn').addEventListener('click', herstart);
window.__nieuw = boek => { STREEK = maakStreek(); vol = STREEK.map(s => !!s[2]); kaarttekst(); Rok.zijde('img/' + (HAAR.stof || 'zijde') + '.jpg'); laadFilm(); boek ? Boek.open(roosbeeld(false)) : herstart(); };

/* ---------- bewaren: het kompas op één pagina ---------- */
const roosbeeld = (licht, nr) => { if (!Rok.ok) return 'img/roos-' + (licht ? 'licht' : 'donker') + '.webp'; const S = Object.assign({}, Rok.S), c = document.createElement('canvas'), n = 1300; c.width = c.height = n; const x = c.getContext('2d'), r = .345 * n; x.translate(n / 2, n / 2); x.save(); x.scale(r * 1.11 / 100, r * 1.11 / 100); x.strokeStyle = licht ? '#9a6f1c' : '#EBCF92'; x.fillStyle = licht ? '#fbf6ea' : 'rgba(30,8,50,.5)'; x.beginPath(); x.arc(0, 0, 96, 0, TAU); x.fill(); x.stroke(); x.lineWidth = .5; x.beginPath(); x.arc(0, 0, 83, 0, TAU); x.stroke(); for (let i = 0; i < 72; i++) { x.rotate(TAU / 72); x.beginPath(); x.moveTo(0, -(i % 3 === 2 ? 89 : 92)); x.lineTo(0, -96); x.stroke(); } x.restore(); Object.assign(Rok.S, { foto: 0, wijd: 1, roos: 1, kijk: Math.PI / 2, spin: Math.PI, lag: 0, gloed: 0, zoom: .69, cy: 0 }); Rok.maat(n, n, 1); Rok.teken(true); x.drawImage(Rok.cv, -n / 2, -n / 2); Object.assign(Rok.S, S); Rok.maat(W, H); Rok.teken(jurkAan); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#FFF6DC'; x.shadowColor = '#2a0a44'; x.shadowBlur = 12; LETTERS.forEach((l, i) => { const a = Math.PI - i * TAU / 8, q = r * (i % 2 ? .6 : .83), k = n / 1300; x.font = '600 ' + (i % 2 ? 46 : 66) * k + 'px "Playfair Display",Georgia,serif'; x.fillStyle = i % 2 ? '#3a1456' : '#FFF6DC'; x.shadowBlur = i % 2 ? 0 : 12; x.fillText(l, Math.sin(a) * q, Math.cos(a) * q); }); return c.toDataURL('image/png'); };
$('#open').addEventListener('click', () => { Muziek.niveau(0); Boek.open(roosbeeld(false)); });
$('#bdicht').addEventListener('click', () => Muziek.niveau(2));
const bewaarBeeld = async l => { $('#plaat').src = await plaat(l); $('#donker').setAttribute('aria-pressed', !l); $('#licht').setAttribute('aria-pressed', l); $('#vel').scrollTop = 0; };
/* twee keuzes: het kompas op één bladzijde, of het hele kompas zoals het uit de printer komt */
let schim = null;
async function keus(heel) {
  $('#k1').setAttribute('aria-selected', !heel); $('#k2').setAttribute('aria-selected', heel); $('#plaat').hidden = heel; $('#heel').hidden = !heel; $('#kleur').hidden = heel; $('#print').hidden = !heel; $('#vel').scrollTop = 0;
  $('#uitleg').textContent = heel ? 'Je hele kompas, met alles wat je net hebt gelezen.' : 'Houd je vinger op je kompas om het te bewaren.'; if (!heel) return;
  const h = $('#heel'), blad1 = await plaat(true); if (!schim) schim = h.attachShadow({ mode: 'open' }); const z = h.clientWidth * .92 / 793.7;
  schim.innerHTML = '<style>' + PAPIER_CSS.replace(':root', ':host').replace(/body\{[^}]*\}/, '') + '.rol{width:210mm;zoom:' + z.toFixed(4) + ';margin:0 auto;color:var(--i);font:11.5pt/1.6 Inter,Arial,sans-serif}.bl{background:#fff;margin:0 0 9mm;box-shadow:0 3mm 9mm rgba(0,0,0,.5)}:host{display:block}</style><div class="rol">' + papierBladen(blad1) + '</div>'; papierPas(schim);
}
window.__bewaar = async () => { Muziek.niveau(0); await bewaarBeeld(false); $('#bewaar').classList.add('aan'); const t = document.createElement('div'); t.innerHTML = papierBladen(''); $('#aantal').textContent = 'Alle ' + t.children.length + ' bladzijden'; keus(false); };
$('#k1').onclick = () => keus(false); $('#k2').onclick = () => keus(true); $('#print').onclick = () => { if (D24) { $('#uitleg').textContent = 'Je kompas wordt klaargezet…'; plaat(true).then(b => D24.print(papierBladen(b))).then(() => { $('#uitleg').textContent = 'Kies in het volgende scherm je printer, of bewaren als pdf.'; }, () => { $('#uitleg').textContent = 'Dat lukte niet. Probeer het nog een keer.'; }); return; } $('#uitleg').textContent = 'Deze knop werkt straks in je kalender. In deze preview kan printen nog niet.'; };
$('#donker').onclick = () => bewaarBeeld(false); $('#licht').onclick = () => bewaarBeeld(true);
$('#dicht').addEventListener('click', () => { $('#bewaar').classList.remove('aan'); });
const beeldVan = src => new Promise(k => { const i = new Image(); i.onload = () => k(i); i.onerror = () => k(null); i.src = src; });
/* het kompas op één pagina: A4, donker voor op de telefoon of licht om te printen */
async function plaat(licht) {
  const S2 = 2.4, B = 1000, M = 1414, c = document.createElement('canvas'), x = c.getContext('2d'); c.width = B * S2; c.height = M * S2; x.scale(S2, S2);
  const [rs, ht] = await Promise.all([beeldVan(roosbeeld(licht, true)), beeldVan('img/handtekening-goud.png')]), KOP = '"Playfair Display",Georgia,serif', LIJF = 'Inter,Arial,sans-serif', GOUD = licht ? '#94691A' : '#EBCF92', TXT = licht ? '#2E1840' : '#F7EEDB', ZACHT = licht ? '#6A5A76' : '#CDB9DF';
  const regels = (t, b) => { const r = []; let z = ''; t.split(' ').forEach(w => { if (z && x.measureText(z + ' ' + w).width > b) { r.push(z); z = w; } else z = z ? z + ' ' + w : w; }); r.push(z); return r; };
  const passend = (t, b, stijl, gr, max, klein) => { let r; do { x.font = stijl + ' ' + gr + 'px ' + KOP; r = regels(t, b); gr -= 1; } while (r.length > max && gr > klein); return [r, gr + 1]; };
  if (licht) { x.fillStyle = '#FFFFFF'; x.fillRect(0, 0, B, M); } else { let q = x.createLinearGradient(0, 0, 0, M); q.addColorStop(0, '#431660'); q.addColorStop(.45, '#250e3d'); q.addColorStop(1, '#16071f'); x.fillStyle = q; x.fillRect(0, 0, B, M); q = x.createRadialGradient(500, 345, 30, 500, 345, 380); q.addColorStop(0, 'rgba(255,214,140,.42)'); q.addColorStop(.6, 'rgba(150,70,200,.18)'); q.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = q; x.fillRect(0, 0, B, 760); for (let i = 0; i < 220; i++) { const s = 3 + Math.random() * 9; x.globalAlpha = Math.random() * .6; x.drawImage(glans[i % 2], 45 + Math.random() * 910, 45 + Math.pow(Math.random(), 1.6) * 800, s, s); } x.globalAlpha = 1; }
  x.strokeStyle = GOUD; x.lineWidth = 1.6; x.strokeRect(34, 34, B - 68, M - 68); x.lineWidth = .7; x.strokeRect(42, 42, B - 84, M - 84);
  const ster = (X, Y, r) => { x.beginPath(); for (let i = 0; i < 8; i++) { const a = i * TAU / 8 - Math.PI / 2, q = i % 2 ? r * .3 : r; x.lineTo(X + Math.cos(a) * q, Y + Math.sin(a) * q); } x.closePath(); x.fill(); };
  [[38, 38], [B - 38, 38], [38, M - 38], [B - 38, M - 38]].forEach(([a, b]) => { x.fillStyle = licht ? '#FFFFFF' : (b < 100 ? '#431660' : '#16071f'); x.beginPath(); x.arc(a, b, 15, 0, TAU); x.fill(); x.fillStyle = GOUD; ster(a, b, 14); });
  x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.fillStyle = licht ? '#4A1A66' : GOUD; x.font = '600 50px ' + KOP; x.fillText('Mijn kompas voor 2027', 500, 122);
  const vol8 = STREEK.filter(s => s[2]), per = Math.ceil(vol8.length / 2), BR = 334, ONDER = 1292;
  const meet = (ro, f, knip) => { const [int, fi] = passend(HAAR.intentie, 800, 'italic 500', ro > .95 ? 35 : 30, ro > .95 ? 2 : 4, 22), cy = 140 + 205 * ro, yi = cy + 250 * ro - 11 + (1 - ro) * 34, y0 = yi + 42 + int.length * fi * 1.24 + 14; x.font = '500 ' + f + 'px ' + KOP; const c = vol8.map(s => regels(knip ? kort(s[2], knip) : s[2], BR)), rij = []; for (let k = 0; k < per; k++) rij.push(Math.max(c[k].length, (c[k + per] || []).length)); const nodig = rij.reduce((n, q) => n + 72 + q * f * 1.22, 0); return { ro, f, int, fi, cy, yi, y0, c, rij, nodig, past: y0 + nodig <= ONDER }; };
  let L = null; for (const [ro, f, k] of [[1, 24], [1, 22], [1, 20], [.88, 20], [.78, 20], [.7, 19], [.64, 18], [.6, 17], [.6, 17, 220], [.6, 17, 170], [.6, 17, 130], [.6, 16, 100]]) { L = meet(ro, f, k); if (L.past) break; }
  if (rs) x.drawImage(rs, 500 - 250 * L.ro, L.cy - 250 * L.ro, 500 * L.ro, 500 * L.ro);
  x.fillStyle = ZACHT; x.font = '500 16px ' + LIJF; if (HAAR.intentie) x.fillText('Mijn intentie', 500, L.yi); x.font = 'italic 500 ' + L.fi + 'px ' + KOP; x.fillStyle = TXT; L.int.forEach((t, i) => x.fillText(t, 500, L.yi + 10 + (i + 1) * L.fi * 1.24 - L.fi * .04));
  /* acht antwoorden, links en rechts van boven naar beneden in de volgorde van de kalender */
  x.textAlign = 'left'; const lucht = Math.min(46, (ONDER - L.y0 - L.nodig) / per), top = []; L.rij.reduce((y, q, k) => { top[k] = y; return y + 72 + q * L.f * 1.22 + lucht; }, L.y0 + Math.min(20, lucht * .4));
  vol8.forEach((s, i) => { const X = 88 + (i < per ? 0 : 432), Y = top[i % per]; x.strokeStyle = GOUD; x.globalAlpha = .5; x.lineWidth = .8; x.beginPath(); x.moveTo(X, Y); x.lineTo(X + 392, Y); x.stroke(); x.globalAlpha = 1; x.fillStyle = licht ? '#4A1A66' : GOUD; x.beginPath(); x.arc(X + 22, Y + 36, 20, 0, TAU); x.fill(); x.fillStyle = licht ? '#FFF6DC' : '#3A1456'; ster(X + 22, Y + 36, 12.5); x.fillStyle = GOUD; x.font = '600 21px ' + KOP; x.fillText(s[1], X + 58, Y + 40); x.font = '500 ' + L.f + 'px ' + KOP; x.fillStyle = TXT; L.c[i].forEach((t, j) => x.fillText(t, X + 58, Y + 48 + (j + 1) * L.f * 1.22 - L.f * .12)); });
  x.textAlign = 'center'; if (ht) { if (licht) x.filter = 'brightness(.55) saturate(1.3)'; { const w = 104, h = w * ht.height / ht.width; x.drawImage(ht, 500 - w / 2, M - 78 - h, w, h); } x.filter = 'none'; } x.fillStyle = ZACHT; x.font = '500 13px ' + LIJF; x.fillText('Timebending® Adventkalender', 500, M - 60);
  return c.toDataURL('image/jpeg', .92);
}

/* ---------- de klok van alles ---------- */
let vorige = performance.now(), vspin = 0, fps = [];
function maat() { const r = T.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); W = Math.round(r.width); H = Math.round(r.height); sc.width = W * d; sc.height = H * d; g.setTransform(d, 0, 0, d, 0, 0); if (Rok.ok) Rok.maat(W, H);
  FW = Math.min(W, (H - 130) / 1.5); document.querySelectorAll('#foto img').forEach(i => i.style.width = FW + 'px'); document.querySelectorAll('#foto img').forEach(i => i.style.left = (W - FW) / 2 + 'px');
  ZK = Math.min(.69 * W / H, .385); const R = 1.34 * ZK * H / 2, y = Math.min(H * .41, R + 52); CK = 1 - 2 * y / H; $('#lees').style.cssText = 'top:' + (y + R + 10) + 'px;height:auto'; }
function beeld(t) {
  requestAnimationFrame(beeld); if ($('#boek').classList.contains('aan')) { vorige = t; return; } const echt = Math.min(.3, (t - vorige) / 1000), dt = Math.min(.04, echt); vorige = t; nu += dt; stapTijd(dt); vanzelf(is('draai') ? dt : echt);
}
const DRAAI = 10.15;
function draaiBeeld(tijd, dt) {
  const S = Rok.S, D = rust ? 1.4 : DRAAI, q = rust ? tijd / D * 7.8 : tijd < 2.7 ? tijd : (x => 2.7 + x - .0398 * x * x)(Math.min(tijd, D) - 2.7) /* het begin even vlot, en dan steeds rustiger */, k = kl(tijd / D, 0, 1), zk = ZK, u0 = FW * 1.5 * 556 / 1620 * 2 / H, yw = H * .54 - FW * .75 + 390 / 1620 * FW * 1.5, c0 = 1 - 2 * yw / H;
  const e = q < 3 ? .045 * q * q * (q / 3 * .55 + .45) : (() => { const r = (q - 3) / 4.8, x = kl(r, 0, 1), v0 = .405 * 4.8 * .72; return .405 + (1 - .405) * (x * x * (3 - 2 * x)) + v0 * x * (1 - x) * (1 - x); })(), s0 = S.spin; S.spin = Math.PI + richt * TAU * 6 * e; if (dt) vspin = (S.spin - s0) / Math.max(.004, dt);
  S.diep = gl(.1, 1.5, q); S.rand = gl(.2, 1.2, q); S.vel = kl(Math.abs(vspin), 0, 9); S.op = q < 2.6 ? 0 : gl(2.6, 4.2, q) * .995 + .005; if (q > 5.15) S.foto = 0; while (bijt.length && q >= bijt[0][0]) bijt.shift()[1]();
  S.wijd = gl(3.1, 5.8, q); S.kijk = mix(0, Math.PI / 2, gl(3.3, 6.5, q)) + .16 * gl(.8, 2.2, q) * (1 - gl(3.4, 4.6, q)); S.roos = gl(4.75, 7.3, q); /* de punten groeien al uit de zoom terwijl je nog naar boven beweegt */
  const m = gl(3, 6.6, q); S.zoom = mix(u0, zk, m) * (1 - .14 * Math.sin(Math.PI * m)) * (1 - .06 * gl(0, 2.4, q) * (1 - m)); S.cy = mix(c0, CK, m);
}
function stapTijd(dt) {
  const S = Rok.S; S.t = nu; S.zij += (zijde - S.zij) * Math.min(1, dt * 2.4); S.opn = (S.opn || 0) + (opn - (S.opn || 0)) * Math.min(1, dt * 1.5); S.vz = (S.vz || 0) * Math.pow(.18, dt); if (!zijde && S.zij < .01 && !film.paused) film.pause(); if (S.zij > .003 && !jurkAan) $('#gl').classList.add('aan'); else if (!jurkAan) $('#gl').classList.remove('aan');
  if (jurkAan) {
    const zk = ZK, c1 = CK;
    if (draai != null) { draaiBeeld(nu - draai, dt); if (nu - draai >= (rust ? 1.4 : DRAAI)) { draai = null; vspin = 0; S.foto = 0; } } else {
      S.zoom = zk; S.cy = c1;
      if (kompas && !pak && !stil) {
        S.spin += dv * dt; dv *= Math.pow(.34, dt);
        if (doel !== null || Math.abs(dv) < 1.8) { if (doel === null) { let b = Math.round((S.spin + dv * .35) / (TAU / 8)), n = 0; const stapk = dv < 0 ? -1 : 1; const id = q => ((q % 8) + 8) % 8; while (!vol[id(b)] && n++ < 8) b += stapk; /* ligt er vlakbij een antwoord dat ze nog niet zag, dan draait hij daarnaartoe */ for (let k = 0; k <= 3; k++) if (vol[id(b + k * stapk)] && !gevonden.has(id(b + k * stapk))) { b += k * stapk; break; } doel = b; } const b = doel, d = b * TAU / 8 - S.spin; dv += d * 20 * dt; dv *= Math.pow(.04, dt); if (Math.abs(d) < .006 && Math.abs(dv) < .03) { S.spin = b * TAU / 8; dv = 0; stil = true; laatste = onder(); gevonden.add(laatste); balk.children[laatste].classList.add('b'); if (gevonden.size === vol.filter(Boolean).length && !$('#open').dataset.af) { $('#open').dataset.af = 1; $('#open').textContent = 'Kompas compleet'; later(() => { flits(.5, 1500); Muziek.niveau(4); knal(...Rok.midden(), 620); strooi(.9, .35); for (let i = 0; i < 8; i++) later(() => Muziek.bel(i, .12), i * 90); }, 700); } hint(''); lees(laatste); Muziek.niveau(2); $('#knoppen').classList.add('aan'); } }
      }
      vspin = pak ? pak.v : dv; const o = onder(); if (kompas && o !== vak8) { vak8 = o; if (!stil) { hint(STREEK[o][1]); $('#hint').classList.add('groot'); } Muziek.bel(o, .05); naald.v += kl(vspin, -6, 6) * .22; tril(4); }
      S.kies = (8 - o) % 8; S.gloed += ((kompas && stil && laatste >= 0 ? 1 : 0) - S.gloed) * Math.min(1, dt * 4);
    }
    S.lag += (kl(vspin * .14, -1.5, 1.5) * (draai == null ? 1 : S.op) - S.lag) * Math.min(1, dt * 7);
    if (roos.classList.contains('aan')) { const [x, y] = Rok.midden(), r = Rok.straal(); [...roos.children].forEach((b, i) => { const a = S.spin - i * TAU / 8 - S.lag * .5; b.style.transform = 'translate(' + (x + Math.sin(a) * r * (i % 2 ? .6 : .83)).toFixed(1) + 'px,' + (y + Math.cos(a) * r * (i % 2 ? .6 : .83)).toFixed(1) + 'px)' + (b.classList.contains('nr') ? '' : ' rotate(' + (-a).toFixed(3) + 'rad)'); }); }
    { const [x, y] = Rok.midden(); $('#wijzer').style.transform = 'translate(' + x + 'px,' + y + 'px) scale(' + (Rok.straal() * 1.11 / 100).toFixed(4) + ')'; if (sterP) { sterP.style.opacity = roos.classList.contains('aan') ? 1 : 0; sterP.setAttribute('transform', 'rotate(' + ((Math.PI - S.spin) * 180 / Math.PI).toFixed(2) + ')'); } }
    if (naald.aan) { naald.v += -naald.h * 26 * dt; naald.v *= Math.pow(.16, dt); naald.h += naald.v * dt; const [x, y] = Rok.midden(), s = Rok.straal() / 205; $('#naald').style.transform = 'translate(' + x + 'px,' + y + 'px) rotate(' + naald.h + 'rad) scale(' + s.toFixed(3) + ')'; }
  }
  if (Rok.ok && (jurkAan || S.zij > .003)) Rok.teken(jurkAan);
  if (tunnel) { const n = tunnel.rij.length, R = FOTO_REIS, G = fotoGat(n), ronde = n * G, t = nu - tunnel.t0;
    tunnel.rij.forEach(({ e, i }) => { let f = -1; for (let k = 0; k < 3; k++) { const s = t - i * G - k * Math.max(ronde, R + G); if (s >= 0 && s < R) { f = s / R; break; } }
      if (f < 0) { e.style.opacity = 0; return; }
      const z = -1600 + f * 2050, a = i * 2.4, x = Math.cos(a) * W * .14 * f, y = (Math.sin(a) * .05 - .06) * H * f;
      e.style.zIndex = Math.round(f * 100); e.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,' + z.toFixed(0) + 'px) rotateY(' + (Math.cos(a) * -12 * f).toFixed(1) + 'deg) rotateZ(' + (Math.sin(a * 2) * 4).toFixed(1) + 'deg)';
      e.style.opacity = Math.min(1, f * 6, (1 - f) * 6).toFixed(2); }); }
  tekenStof(dt);
}
function kaarttekst() { $('#kaarttekst').textContent = HAAR.kaart || 'Fijn dat je er bent!'; $('#kaarttekst').style.fontSize = HAAR.kaart.length > 130 ? '18px' : HAAR.kaart.length > 70 ? '22px' : ''; } kaarttekst(); Rok.zijde('img/' + (HAAR.stof || 'zijde') + '.jpg'); laadFilm();
maat(); addEventListener('resize', maat);
$('#slot').addEventListener('click', () => { Muziek.start(); naar(ix('foto')); });
const begin = () => { if (bezig < 0 && !welkomTerug()) naar(0); }; if (document.fonts && document.fonts.load) Promise.race([Promise.all([document.fonts.load('600 80px "Playfair Display"'), document.fonts.load('600 27px "Dancing Script"')]), new Promise(r => setTimeout(r, 1500))]).then(begin, begin); else begin();
requestAnimationFrame(beeld); window.__f = { rij: () => RIJ.map(x => x[0]), roos: roosbeeld, plaat, ix, naam: () => RIJ[bezig] && RIJ[bezig][0], naar, Rok, zwaai, get bezig() { return bezig; } };
}
