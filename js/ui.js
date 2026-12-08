/* Oberflächen-Helfer: DOM, Bewegung, Ton, Ring, Partikel, Icons. */
export const $ = (s, w = document) => w.querySelector(s);
export const $$ = (s, w = document) => [...w.querySelectorAll(s)];
export const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const warte = ms => new Promise(r => setTimeout(r, ms));

const sysRuhig = matchMedia('(prefers-reduced-motion: reduce)');
let wahl = localStorage.getItem('mw-bewegung') || 'auto';   // auto | ruhig | voll
export const ruhig = () => wahl === 'ruhig' || (wahl === 'auto' && sysRuhig.matches);
export function bewegungSetzen(w) {
  if (w) { wahl = w; localStorage.setItem('mw-bewegung', w); }
  document.documentElement.classList.toggle('ruhig', ruhig());
  return wahl;
}
sysRuhig.addEventListener?.('change', () => bewegungSetzen());

export function haptik(muster = 12) { try { if (navigator.userActivation?.hasBeenActive !== false) navigator.vibrate?.(muster); } catch { /* iOS kennt vibrate nicht */ } }

export function toast(t, ms = 2800) {
  const el = $('#toast'); el.textContent = t; el.classList.add('an');
  clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('an'), ms);
}

/* Seitenwechsel mit Richtung */
export function wechsle(fn, richtung = 'vor') {
  if (!document.startViewTransition || ruhig()) return fn();
  document.documentElement.dataset.richtung = richtung;
  const t = document.startViewTransition(fn);
  t.ready.catch(() => { }); t.finished.catch(() => { });
  return t.updateCallbackDone.catch(e => { console.error(e); });
}

/* ---------- Ton ---------- */
let ctx;
export function audioCtx() {
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === 'suspended') ctx.resume().catch(() => { });
  return ctx;
}
const puffer = new Map();
export async function ladeTon(name) {
  if (puffer.has(name)) return puffer.get(name);
  const r = await fetch(`audio/${name}.m4a`);
  if (!r.ok) throw new Error('Ton fehlt: ' + name);
  const buf = await audioCtx().decodeAudioData(await r.arrayBuffer());
  puffer.set(name, buf);
  return buf;
}
let quelle = null;
export function stopp() { if (quelle) { try { quelle.stop(); } catch { /* schon zu Ende */ } quelle = null; } }
export function abspielen(buf, rate = 1) {
  return new Promise(res => {
    stopp();
    const q = audioCtx().createBufferSource(); q.buffer = buf; q.playbackRate.value = rate;
    q.connect(audioCtx().destination);
    const zeit = setTimeout(res, buf.duration / rate * 1000 + 600);   // falls iOS onended verschluckt
    q.onended = () => { clearTimeout(zeit); if (quelle === q) quelle = null; res(); };
    quelle = q; q.start();
  });
}
export async function sage(name, rate = 1, knopf) {
  knopf?.classList.add('spielt');
  try { await abspielen(await ladeTon(name), rate); }
  catch (e) { console.warn(e); toast('Ton ging nicht'); }
  knopf?.classList.remove('spielt');
}

/* ---------- Ringe, Zähler, Partikel ---------- */
export function ringSVG(klasse = '') {
  return `<svg class="ring ${klasse}" viewBox="0 0 120 120" aria-hidden="true">
    <circle class="r-hg" cx="60" cy="60" r="50"/><circle class="r-a" cx="60" cy="60" r="50" pathLength="100"/>
    <circle class="r-b-hg" cx="60" cy="60" r="36"/><circle class="r-b" cx="60" cy="60" r="36" pathLength="100"/></svg>`;
}
export function ringFuellen(svg, a, b) {
  requestAnimationFrame(() => requestAnimationFrame(() => {
    if (a !== undefined) $('.r-a', svg).style.strokeDashoffset = 100 - 100 * a;
    if (b !== undefined) $('.r-b', svg).style.strokeDashoffset = 100 - 100 * b;
  }));
}
export function zaehle(el, ziel, nach = '', dauer = 900) {
  if (ruhig()) { el.textContent = ziel.toLocaleString('de-DE') + nach; return; }
  const t0 = performance.now();
  const f = t => { const p = Math.min(1, (t - t0) / dauer); el.textContent = Math.round(ziel * (1 - (1 - p) ** 3)).toLocaleString('de-DE') + nach; if (p < 1) requestAnimationFrame(f); };
  requestAnimationFrame(f);
}
/* Glas-Splitter */
export function splitter(menge = 40, x = innerWidth / 2, y = innerHeight * 0.4) {
  if (ruhig()) return;
  const farben = ['#4fb3ff', '#9fd6ff', '#3ddc84', '#ffc542', '#ffffff'];
  for (let i = 0; i < menge; i++) {
    const k = document.createElement('i'); k.className = 'splitter';
    k.style.cssText = `left:${x}px;top:${y}px;background:${farben[i % farben.length]};--dx:${(Math.random() - .5) * innerWidth}px;--dy:${(Math.random() - .65) * innerHeight * .7}px;--r:${Math.random() * 900 - 450}deg;--s:${.6 + Math.random()};animation-delay:${Math.random() * 90}ms`;
    document.body.appendChild(k); setTimeout(() => k.remove(), 1900);
  }
}

const P = {
  play: '<path d="M7 5v14l12-7z"/>', langsam: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  mikro: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
  tausch: '<path d="M4 7h13l-3-3M20 17H7l3 3"/>', zu: '<path d="M6 6l12 12M18 6L6 18"/>', pfeil: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  zurueck: '<path d="M15 5l-7 7 7 7"/>', haken: '<path d="M5 12l4.5 4.5L19 7"/>', schloss: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  teller: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/>', buch: '<path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/><path d="M5 17a3 3 0 0 1 3-3h11"/>',
  falle: '<path d="M12 3l9 16H3z"/><path d="M12 10v4M12 17h.01"/>', runter: '<path d="M12 4v12M7 11l5 5 5-5M5 20h14"/>', hoch: '<path d="M12 16V4M7 9l5-5 5 5M5 20h14"/>',
  flagge: '<path d="M5 21V4M5 4h12l-2 4 2 4H5"/>', teilen: '<path d="M12 15V3M8 7l4-4 4 4"/><path d="M6 11H5v9h14v-9h-1"/>', plus: '<path d="M12 5v14M5 12h14"/>'
};
export const icon = n => `<svg viewBox="0 0 24 24" aria-hidden="true">${P[n]}</svg>`;
