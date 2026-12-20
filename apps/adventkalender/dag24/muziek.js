/* De wals van dag 24: een eigen compositie in D, vooraf opgenomen met echte instrumentklanken. Drie lagen lopen gelijk op: piano, harp met celli, en strijkorkest.
   Klanken: Salamander Grand Piano (Alexander Holm) en tonejs-instruments (Nicholaus Brosowsky), beide CC BY 3.0. */
const Muziek = (() => {
  const LUS = 57.9653514739229, LAGEN = ['piano', 'harp', 'orkest'], VOL = { piano: [.66, .78, .82, .84, .88], harp: [.22, .6, .75, .85, .95], orkest: [0, .06, .38, .68, 1] };
  let ac, uit, aan = true, niveau = 0, tik = null, t0 = 0; const gain = {};
  const bytes = b => { const s = atob(b), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u.buffer; };
  const haal = async k => { for (let i = 0; i < 300 && !(window.KLANK && KLANK[k]); i++) await new Promise(r => setTimeout(r, 100)); const b = KLANK[k]; return new Promise((ja, nee) => { const p = ac.decodeAudioData(bytes(b), ja, nee); if (p && p.catch) p.catch(nee); }); };
  async function laag(k) {
    const buf = await haal(k); delete KLANK[k]; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = buf; s.loop = true; s.loopStart = .6; s.loopEnd = .6 + LUS; g.gain.value = 0; s.connect(g); g.connect(uit); gain[k] = g;
    if (!t0) { t0 = ac.currentTime + .08; s.start(t0, 0); } else { /* later geladen: stap in op hetzelfde moment in de muziek */ const w = ac.currentTime + .15; let p = w - t0; while (p >= .6 + LUS) p -= LUS; s.start(w, p); }
    g.gain.setTargetAtTime(VOL[k][niveau], ac.currentTime + .1, k === 'piano' ? .5 : 1.6);
  }
  const speel = (van, duur, v) => { if (!ac || !tik) return; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = tik; g.gain.value = v; s.connect(g); g.connect(uit); s.start(ac.currentTime + .01, van, duur); };
  const wind = (f0, f1, t1, v, duur) => { const t = ac.currentTime, n = ac.sampleRate * duur | 0, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; f.type = 'bandpass'; f.Q.value = .8; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + t1); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + duur * .35); g.gain.linearRampToValueAtTime(0, t + duur); s.connect(f); f.connect(g); g.connect(uit); s.start(t); };
  return {
    start() {
      if (ac) return; try {
        ac = new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); const c = ac.createDynamicsCompressor(); c.threshold.value = -14; c.ratio.value = 3; c.attack.value = .02; c.release.value = .3; uit = ac.createGain(); uit.gain.value = aan ? 1.25 : 0; uit.connect(c); c.connect(ac.destination);
        (async () => { tik = await haal('tik'); for (const k of LAGEN) await laag(k); })().catch(() => { });
      } catch (e) { ac = null; }
    },
    niveau(n) { niveau = Math.max(0, Math.min(4, n)); for (const k in gain) gain[k].gain.setTargetAtTime(VOL[k][niveau], ac.currentTime, 1.3); },
    bel(i, v) { speel((i % 9) * 2.2, 2.15, (v || .09) * 3.4); },
    veeg() { if (ac) wind(900, 3600, .55, .035, .9); },
    zwiep() { speel(9 * 2.2, 3.9, .75); if (ac) wind(200, 1900, 1.7, .045, 3); },
    wissel() { aan = !aan; if (ac) uit.gain.setTargetAtTime(aan ? 1.25 : 0, ac.currentTime, .08); return aan; },
    slaap(z) { if (ac) z ? ac.suspend() : ac.resume(); },
    get stand() { return { t: ac && ac.currentTime, lagen: Object.keys(gain), tik: !!tik, v: Object.fromEntries(Object.entries(gain).map(([k, g]) => [k, +g.gain.value.toFixed(2)])) }; }
  };
})();
