/* Mundwerk Gerätetest v0.1.3 – Sprechübungen + Gerätetests */
'use strict';
const VERSION = 'v0.1.3';
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const RUHIG = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------------- Sätze ---------------- */
const SAETZE = [
  { en: 'Could I have the menu, please?', de: 'Könnte ich bitte die Speisekarte haben?', tipp: '<b>Tipp:</b> „Could I“ klingt wie <i>kʊd‿aɪ</i> – zusammengezogen. Am Ende die Stimme leicht heben, das macht es höflich.' },
  { en: "I'd like a cup of tea with milk.", de: 'Ich hätte gern eine Tasse Tee mit Milch.', tipp: '<b>Tipp:</b> „with“ endet mit dem weichen <i>th</i>: Zungenspitze leicht zwischen die Zähne, nicht „wiz“ oder „wis“.' },
  { en: 'Is there a table for two?', de: 'Gibt es einen Tisch für zwei?', tipp: '<b>Tipp:</b> „there“ beginnt mit stimmhaftem <i>th</i> (ð), nicht „dere“. „table“: das <i>a</i> wie in „Mais“ ohne M.' },
  { en: 'Can we have the bill, please?', de: 'Können wir bitte die Rechnung haben?', tipp: '<b>Tipp:</b> Britisch „bill“ = Rechnung (amerikanisch „check“). Das <i>w</i> in „we“ mit runden Lippen, kein deutsches „W“.' },
  { en: 'I think three is enough.', de: 'Ich glaube, drei reichen.', tipp: '<b>Typischer Fehler Deutschsprachiger:</b> „think“ und „three“ mit stimmlosem <i>th</i> (θ) – nicht „sink“ und „sree“. Zunge sichtbar zwischen die Zähne!' },
  { en: "The weather is lovely today, isn't it?", de: 'Das Wetter ist heute herrlich, nicht wahr?', tipp: '<b>Tipp:</b> „isn\'t it?“ am Ende mit fallender Stimme = Smalltalk, keine echte Frage. „weather“ mit weichem <i>th</i>.' }
];

/* ---------------- Logbuch ---------------- */
const LOG_KEY = 'sp-log';
function log(text, fehler = false) {
  const l = JSON.parse(localStorage.getItem(LOG_KEY) || '[]');
  l.unshift({ t: new Date().toISOString(), text: String(text).slice(0, 500), f: fehler });
  localStorage.setItem(LOG_KEY, JSON.stringify(l.slice(0, 300)));
  zeigeLog();
}
function zeigeLog() {
  const l = JSON.parse(localStorage.getItem(LOG_KEY) || '[]');
  $('#logliste').innerHTML = l.map(e => `<li class="${e.f ? 'f' : ''}"><span class="zeit">${new Date(e.t).toLocaleString('de-DE', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' })}</span>${esc(e.text)}</li>`).join('') || '<li class="dim">Noch leer.</li>';
}
const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
window.addEventListener('error', e => log('Fehler: ' + e.message, true));
window.addEventListener('unhandledrejection', e => log('Fehler: ' + (e.reason && e.reason.message || e.reason), true));

function toast(t, ms = 2600) {
  const el = $('#toast'); el.textContent = t; el.classList.add('an');
  clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('an'), ms);
}

/* ---------------- Navigation ---------------- */
function zeigerSetzen() {
  const b = $('#leiste button.an'), z = $('#zeiger');
  z.style.left = b.offsetLeft + 'px'; z.style.width = b.offsetWidth + 'px';
}
$$('#leiste button').forEach(b => b.addEventListener('click', () => {
  if (b.classList.contains('an')) return;
  const wechsel = () => {
    $$('#leiste button').forEach(x => x.classList.toggle('an', x === b));
    $$('.seite').forEach(s => s.classList.toggle('an', s.id === 's-' + b.dataset.seite));
    $('#titel').textContent = b.dataset.titel;
    zeigerSetzen();
  };
  if (document.startViewTransition && !RUHIG) document.startViewTransition(wechsel); else wechsel();
}));
window.addEventListener('resize', zeigerSetzen);

function netzStatus() {
  const on = navigator.onLine; $('#netz').classList.toggle('aus', !on); $('#netz span').textContent = on ? 'online' : 'offline';
}
addEventListener('online', netzStatus); addEventListener('offline', netzStatus);

/* ---------------- Audio-Grundlagen ---------------- */
let ctx;
function audioCtx() {
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}
const vorlagenPuffer = {};
async function vorlage(i) {
  if (vorlagenPuffer[i]) return vorlagenPuffer[i];
  const r = await fetch(`audio/s${i + 1}.m4a`);
  const buf = await audioCtx().decodeAudioData(await r.arrayBuffer());
  return (vorlagenPuffer[i] = buf);
}
let laufendeQuelle = null;
function abspielen(buf, rate = 1) {
  return new Promise(res => {
    if (laufendeQuelle) try { laufendeQuelle.stop(); } catch { }
    const q = audioCtx().createBufferSource(); q.buffer = buf; q.playbackRate.value = rate;
    q.connect(audioCtx().destination); q.onended = () => { if (laufendeQuelle === q) laufendeQuelle = null; res(); };
    laufendeQuelle = q; q.start();
  });
}
async function knopfSpielt(btn, fn) {
  btn.classList.add('spielt');
  try { await fn(); } catch (e) { log('Wiedergabe: ' + e.message, true); toast('Wiedergabe ging nicht'); }
  btn.classList.remove('spielt');
}

/* ---------------- Satzmelodie (Tonhöhe) ---------------- */
function tonhoehe(buf) {
  const roh = buf.getChannelData(0), sr = buf.sampleRate;
  const f = Math.max(1, Math.round(sr / 12000)), s = sr / f;
  const d = new Float32Array(Math.floor(roh.length / f));
  for (let i = 0; i < d.length; i++) { let a = 0; for (let k = 0; k < f; k++) a += roh[i * f + k]; d[i] = a / f; }
  const fenster = Math.round(s * 0.04), schritt = Math.round(s * 0.01);
  const minL = Math.floor(s / 400), maxL = Math.ceil(s / 70);
  let maxRms = 0; const frames = [];
  for (let p = 0; p + fenster + maxL < d.length; p += schritt) {
    let e = 0; for (let i = 0; i < fenster; i++) e += d[p + i] * d[p + i];
    const rms = Math.sqrt(e / fenster); maxRms = Math.max(maxRms, rms);
    let best = 0, bestL = 0;
    for (let L = minL; L <= maxL; L++) {
      let c = 0, e2 = 0; for (let i = 0; i < fenster; i++) { c += d[p + i] * d[p + i + L]; e2 += d[p + i + L] * d[p + i + L]; }
      const n = c / Math.sqrt(e * e2 + 1e-12); if (n > best) { best = n; bestL = L; }
    }
    frames.push({ rms, hz: best > 0.6 && bestL ? s / bestL : 0 });
  }
  const pkt = frames.map(fr => fr.rms > maxRms * 0.12 && fr.hz ? 12 * Math.log2(fr.hz / 100) : null);
  const idx = pkt.map((v, i) => v === null ? -1 : i).filter(i => i >= 0);
  if (idx.length < 5) return [];
  const a = idx[0], b = idx[idx.length - 1];
  const werte = idx.map(i => pkt[i]).sort((x, y) => x - y), median = werte[Math.floor(werte.length / 2)];
  const out = [];
  for (let i = a; i <= b; i++) out.push(pkt[i] === null ? null : { x: (i - a) / Math.max(1, b - a), y: pkt[i] - median });
  // Ausreißer glätten (Oktavsprünge)
  return out.map((p, i) => { if (!p) return p; const n = [out[i - 1], out[i + 1]].filter(Boolean); if (n.length && Math.abs(p.y - n.reduce((s, q) => s + q.y, 0) / n.length) > 7) return null; return p; });
}
let kurveVorlage = [], kurveIch = [];
function kurveZeichnen(anim = true) {
  const c = $('#kurve'), dpr = devicePixelRatio || 1;
  c.width = c.clientWidth * dpr; c.height = c.clientHeight * dpr;
  const g = c.getContext('2d'), W = c.width, H = c.height;
  const zeichne = (pkte, farbe, fort) => {
    g.strokeStyle = farbe; g.lineWidth = 3 * dpr; g.lineCap = 'round'; g.lineJoin = 'round';
    g.shadowColor = farbe; g.shadowBlur = 8 * dpr; g.beginPath(); let an = false;
    for (const p of pkte) {
      if (!p || p.x > fort) { an = false; continue; }
      const x = 10 * dpr + p.x * (W - 20 * dpr), y = H / 2 - Math.max(-9, Math.min(9, p.y)) * (H / 22);
      an ? g.lineTo(x, y) : g.moveTo(x, y); an = true;
    }
    g.stroke(); g.shadowBlur = 0;
  };
  const start = performance.now(), dauer = anim && !RUHIG ? 700 : 0;
  const bild = t => {
    const fort = dauer ? Math.min(1, (t - start) / dauer) : 1;
    g.clearRect(0, 0, W, H);
    g.strokeStyle = '#ffffff12'; g.lineWidth = 1 * dpr; g.beginPath(); g.moveTo(0, H / 2); g.lineTo(W, H / 2); g.stroke();
    zeichne(kurveVorlage, '#4fb3ff', fort); zeichne(kurveIch, '#3ddc84', fort);
    if (fort < 1) requestAnimationFrame(bild);
  };
  requestAnimationFrame(bild);
}

/* ---------------- Wortvergleich ---------------- */
const ZAHLEN = { '1': 'one', '2': 'two', '3': 'three', '4': 'four', '5': 'five', '6': 'six', '7': 'seven', '8': 'eight', '9': 'nine', '10': 'ten', to: 'two', too: 'two' };
const woerter = t => t.toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(Boolean);
const norm = w => ZAHLEN[w] || w;
function vergleiche(ziel, gehoert) {
  const a = woerter(ziel), b = woerter(gehoert).map(norm), an = a.map(norm);
  const L = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--)
    L[i][j] = an[i] === b[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const ok = new Array(a.length).fill(false); let i = 0, j = 0;
  while (i < a.length && j < b.length) { if (an[i] === b[j]) { ok[i] = true; i++; j++; } else if (L[i + 1][j] >= L[i][j + 1]) i++; else j++; }
  const orig = ziel.replace(/[^A-Za-z0-9'’\s]/g, '').split(/\s+/).filter(Boolean);
  return { woerter: orig.map((w, k) => ({ w, ok: ok[k] })), quote: ok.filter(Boolean).length / Math.max(1, a.length) };
}

/* ---------------- Ergebnis-Anzeige ---------------- */
function zeigeErgebnis({ quote = null, wortliste = null, gehoert = '', selbst = false, titel, text }) {
  const box = $('#ergebnis'); box.hidden = false;
  box.classList.remove('einblenden'); void box.offsetWidth; box.classList.add('einblenden');
  const pct = quote === null ? null : Math.round(quote * 100);
  const ring = $('#ring-vg');
  ring.style.strokeDashoffset = 314.16;
  ring.style.stroke = pct === null ? 'var(--blau)' : pct >= 85 ? 'var(--gruen)' : pct >= 60 ? 'var(--gelb)' : 'var(--rot)';
  requestAnimationFrame(() => requestAnimationFrame(() => { ring.style.strokeDashoffset = 314.16 * (1 - (pct === null ? 1 : pct / 100)); }));
  zaehleHoch($('#ring-zahl'), pct);
  $('#erg-titel').textContent = titel || (pct === null ? 'Jetzt vergleichen' : pct >= 85 ? 'Sehr gut!' : pct >= 60 ? 'Fast!' : 'Nochmal versuchen');
  $('#erg-text').textContent = text || '';
  $('#woerter').innerHTML = wortliste ? wortliste.map((x, k) => `<span class="${x.ok ? 'ok' : 'fehlt'}" style="animation-delay:${k * 60}ms">${esc(x.w)}</span>`).join('') + (gehoert ? `<span class="gehoert">Gehört: „${esc(gehoert)}“</span>` : '') : '';
  $('#selbst-bewertung').hidden = !selbst;
  if (pct !== null && pct >= 85) konfetti();
  setTimeout(() => box.scrollIntoView({ behavior: RUHIG ? 'auto' : 'smooth', block: 'nearest' }), 100);
}
function zaehleHoch(el, ziel) {
  if (ziel === null) { el.textContent = '–'; return; }
  if (RUHIG) { el.textContent = ziel + '%'; return; }
  const t0 = performance.now();
  const f = t => { const p = Math.min(1, (t - t0) / 1000), e = 1 - Math.pow(1 - p, 3); el.textContent = Math.round(ziel * e) + '%'; if (p < 1) requestAnimationFrame(f); };
  requestAnimationFrame(f);
}
function konfetti() {
  if (RUHIG) return;
  const farben = ['#4fb3ff', '#3ddc84', '#ffc542', '#ff6fb5', '#ffffff'];
  for (let i = 0; i < 36; i++) {
    const k = document.createElement('i'); k.className = 'konfetti';
    k.style.left = innerWidth / 2 + 'px'; k.style.top = innerHeight * 0.55 + 'px';
    k.style.background = farben[i % farben.length];
    k.style.setProperty('--dx', (Math.random() - 0.5) * innerWidth * 0.9 + 'px');
    k.style.setProperty('--dy', (-Math.random() * innerHeight * 0.5 + innerHeight * 0.15) + 'px');
    k.style.setProperty('--r', Math.random() * 720 + 'deg');
    document.body.appendChild(k); setTimeout(() => k.remove(), 1500);
  }
}

/* ---------------- Sprechen: Satzwahl ---------------- */
let satz = 0, modus = localStorage.getItem('sp-modus') || 'selbst', meinePuffer = null;
const geschafft = new Set(JSON.parse(localStorage.getItem('sp-geschafft') || '[]'));
function satzZeigen(anim = true) {
  const s = SAETZE[satz];
  $('#satz-en').textContent = s.en; $('#satz-de').textContent = s.de; $('#tipp').innerHTML = s.tipp;
  $('#satz-nr').textContent = satz + 1; $('#satz-max').textContent = SAETZE.length;
  $('#punkte').innerHTML = SAETZE.map((_, i) => `<i class="${i === satz ? 'an' : geschafft.has(i) ? 'fertig' : ''}"></i>`).join('');
  if (anim) ['#satz-en', '#satz-de'].forEach(q => { const e = $(q); e.classList.remove('wechsel'); void e.offsetWidth; e.classList.add('wechsel'); });
  meinePuffer = null; kurveIch = []; $('#ich').disabled = $('#abwechselnd').disabled = true; $('#ergebnis').hidden = true;
  kurveVorlage = []; kurveZeichnen(false);
}
$('#zurueck').onclick = () => { satz = (satz + SAETZE.length - 1) % SAETZE.length; satzZeigen(); };
$('#weiter').onclick = () => { satz = (satz + 1) % SAETZE.length; satzZeigen(); };
function vorsprechen(i, rate = 1) {
  return new Promise((res, rej) => {
    if (!window.speechSynthesis) return rej(new Error('Keine Vorlesestimme vorhanden'));
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(SAETZE[i].en);
    u.lang = 'en-GB'; u.rate = rate * 0.95;
    const gb = speechSynthesis.getVoices().filter(v => /en[-_]GB/i.test(v.lang));
    const v = gb.find(x => /Daniel|Kate|Serena|Stephanie|Martha|Arthur/i.test(x.name)) || gb[0];
    if (v) u.voice = v;
    u.onend = () => res(); u.onerror = e => rej(new Error('Vorlesen: ' + e.error));
    speechSynthesis.speak(u);
  });
}
$('#vorlage').onclick = e => knopfSpielt(e.currentTarget, () => vorsprechen(satz));
$('#langsam').onclick = e => knopfSpielt(e.currentTarget, () => vorsprechen(satz, 0.7));
$('#ich').onclick = e => meinePuffer && knopfSpielt(e.currentTarget, () => abspielen(meinePuffer));
$('#abwechselnd').onclick = e => meinePuffer && knopfSpielt(e.currentTarget, async () => { await vorsprechen(satz); await new Promise(r => setTimeout(r, 350)); await abspielen(meinePuffer); });

function modusSetzen(m) {
  modus = m; localStorage.setItem('sp-modus', m);
  $$('.modus').forEach(b => b.classList.toggle('an', b.dataset.modus === m));
  $('#modus-info').textContent = { selbst: 'Aufnahme + Ohr', apple: 'Live, braucht Internet', whisper: 'läuft auf dem Gerät' }[m];
}
$$('.modus').forEach(b => b.onclick = () => modusSetzen(b.dataset.modus));
$$('#selbst-bewertung button').forEach(b => b.onclick = () => {
  const w = +b.dataset.b; log(`Selbstbewertung Satz ${satz + 1}: ${w}/3`);
  if (w >= 2) { geschafft.add(satz); localStorage.setItem('sp-geschafft', JSON.stringify([...geschafft])); }
  toast(w === 3 ? 'Klasse! Weiter zum nächsten Satz.' : w === 2 ? 'Gut – noch einmal festigen hilft.' : 'Hör dir die Vorlage langsam an und versuch es nochmal.');
  if (w === 3) { konfetti(); setTimeout(() => $('#weiter').click(), 900); }
});

/* ---------------- Aufnahme ---------------- */
let rec = null, strom = null, pegelTimer = null, aufnahmeStopp = null;
function mimeWahl() {
  if (!window.MediaRecorder) return null;
  return ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm', 'audio/ogg'].find(t => MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(t)) || '';
}
async function aufnehmen(maxMs = 7000) {
  strom = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
  const mime = mimeWahl(); const teile = [];
  rec = new MediaRecorder(strom, mime ? { mimeType: mime } : undefined);
  rec.ondataavailable = e => e.data.size && teile.push(e.data);
  const quelle = audioCtx().createMediaStreamSource(strom), an = audioCtx().createAnalyser(); an.fftSize = 512; quelle.connect(an);
  const daten = new Uint8Array(an.frequencyBinCount), balken = $$('#pegel i'); $('#pegel').classList.add('an');
  pegelTimer = setInterval(() => { an.getByteTimeDomainData(daten); let m = 0; for (const v of daten) m = Math.max(m, Math.abs(v - 128)); balken.forEach((b, k) => b.style.height = Math.max(4, Math.min(26, m / 128 * 60 * (0.6 + 0.4 * Math.sin(k + performance.now() / 120)))) + 'px'); }, 60);
  return new Promise((res, rej) => {
    rec.onstop = async () => {
      clearInterval(pegelTimer); $('#pegel').classList.remove('an'); $$('#pegel i').forEach(b => b.style.height = '4px');
      strom.getTracks().forEach(t => t.stop()); quelle.disconnect();
      try { const blob = new Blob(teile, { type: rec.mimeType || mime }); const buf = await audioCtx().decodeAudioData(await blob.arrayBuffer()); res({ buf, mime: rec.mimeType || mime, groesse: blob.size }); }
      catch (e) { rej(e); }
    };
    rec.start(); aufnahmeStopp = setTimeout(() => rec && rec.state === 'recording' && rec.stop(), maxMs);
  });
}
function aufnahmeBeenden() { clearTimeout(aufnahmeStopp); if (rec && rec.state === 'recording') rec.stop(); }

/* ---------------- Apple-/Browser-Erkennung ---------------- */
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
let erkenner = null;
function erkennen(maxMs = 8000) {
  return new Promise((res, rej) => {
    if (!SR) return rej(new Error('Spracherkennung wird hier nicht unterstützt'));
    const r = new SR(); erkenner = r; r.lang = 'en-GB'; r.interimResults = true; r.maxAlternatives = 3; r.continuous = false;
    let text = '', fertig = false; const t0 = performance.now();
    const ende = () => { if (fertig) return; fertig = true; clearTimeout(to); res({ text: text.trim(), ms: Math.round(performance.now() - t0) }); };
    r.onresult = e => { text = [...e.results].map(x => x[0].transcript).join(' '); $('#mikro-hinweis').textContent = '„' + text + '“'; };
    r.onerror = e => { if (fertig) return; fertig = true; clearTimeout(to); rej(new Error('Erkennung: ' + e.error)); };
    r.onend = ende;
    const to = setTimeout(() => { try { r.stop(); } catch { } }, maxMs);
    r.start();
  });
}

/* ---------------- Whisper auf dem Gerät ---------------- */
let whisper = null, whisperLaedt = null;
async function whisperLaden(fortschritt) {
  if (whisper) return whisper;
  if (whisperLaedt) return whisperLaedt;
  whisperLaedt = (async () => {
    const t0 = performance.now();
    const tf = await import('https://cdn.jsdelivr.net/npm/@huggingface/transformers@3');
    tf.env.allowLocalModels = false;
    const p = await tf.pipeline('automatic-speech-recognition', 'onnx-community/whisper-tiny.en', {
      dtype: 'q8', device: 'wasm',
      progress_callback: d => { if (d.status === 'progress' && fortschritt) fortschritt(Math.round(d.progress || 0), d.file); }
    });
    log(`Whisper geladen in ${((performance.now() - t0) / 1000).toFixed(1)} s`);
    return (whisper = p);
  })();
  try { return await whisperLaedt; } finally { whisperLaedt = null; }
}
async function auf16k(buf) {
  const n = Math.ceil(buf.duration * 16000);
  const off = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, n, 16000);
  const q = off.createBufferSource(); q.buffer = buf; q.connect(off.destination); q.start();
  return (await off.startRendering()).getChannelData(0);
}
async function whisperErkennen(buf, fortschritt) {
  const p = await whisperLaden(fortschritt);
  const t0 = performance.now();
  const r = await p(await auf16k(buf));
  return { text: (r.text || '').trim(), ms: Math.round(performance.now() - t0) };
}

/* ---------------- Mikrofon-Knopf ---------------- */
let mikroAktiv = false;
$('#mikro').onclick = async () => {
  const m = $('#mikro'), hin = $('#mikro-hinweis');
  audioCtx();
  if (mikroAktiv) { if (modus === 'apple') { try { erkenner && erkenner.stop(); } catch { } } else aufnahmeBeenden(); return; }
  mikroAktiv = true; m.classList.add('nimmt');
  try {
    if (modus === 'apple') {
      hin.textContent = 'Ich höre zu …';
      const r = await erkennen();
      m.classList.remove('nimmt');
      testSetzen('erkennung', r.text ? 'ok' : 'teil', `Live-Erkennung im Sprechen-Reiter: „${r.text}“ (${r.ms} ms)`);
      if (!r.text) { hin.textContent = 'Nichts erkannt – nochmal?'; return; }
      const v = vergleiche(SAETZE[satz].en, r.text);
      zeigeErgebnis({ quote: v.quote, wortliste: v.woerter, gehoert: r.text, text: 'Erkannt von der Apple-Spracherkennung (en-GB).' });
      hin.textContent = 'Tippen für einen neuen Versuch.';
      if (v.quote >= 0.85) merkeGeschafft();
      return;
    }
    hin.textContent = 'Aufnahme läuft … zum Beenden tippen';
    const a = await aufnehmen();
    m.classList.remove('nimmt');
    meinePuffer = a.buf; kurveIch = tonhoehe(a.buf); kurveZeichnen();
    $('#ich').disabled = $('#abwechselnd').disabled = false;
    testSetzen('aufnahme', 'ok', `Aufnahme im Sprechen-Reiter: ${a.mime || 'Standardformat'}, ${a.buf.duration.toFixed(1)} s, ${Math.round(a.groesse / 1024)} KB`);
    log(`Aufnahme Satz ${satz + 1}: ${a.buf.duration.toFixed(1)} s (${a.mime})`);
    if (modus === 'selbst') {
      hin.textContent = 'Hör dir beides an und vergleiche.';
      zeigeErgebnis({ selbst: true, titel: 'Wie klang es?', text: 'Spiel „Vorlage → Ich“ ab und achte auf die Melodie (Kurven oben) und die markierten Laute im Tipp.' });
      return;
    }
    m.classList.add('denkt'); hin.textContent = 'Whisper hört nach …';
    const r = await whisperErkennen(a.buf, (p, f) => hin.textContent = `Lade Sprachmodell (einmalig) … ${p} %`);
    const v = vergleiche(SAETZE[satz].en, r.text);
    testSetzen('whisper', 'ok', `Whisper im Sprechen-Reiter: „${r.text}“ in ${r.ms} ms`);
    zeigeErgebnis({ quote: v.quote, wortliste: v.woerter, gehoert: r.text, text: `Erkannt direkt auf deinem Gerät (Whisper, ${(r.ms / 1000).toFixed(1)} s). Dein Ton verlässt das Gerät nicht.` });
    hin.textContent = 'Tippen für einen neuen Versuch.';
    if (v.quote >= 0.85) merkeGeschafft();
  } catch (e) {
    log('Sprechen: ' + e.message, true);
    hin.textContent = fehlerText(e);
    if (modus === 'apple') testSetzen('erkennung', 'nein', e.message);
    else if (modus === 'whisper' && meinePuffer) testSetzen('whisper', 'nein', e.message);
    else testSetzen('aufnahme', 'nein', e.message);
  } finally { mikroAktiv = false; m.classList.remove('nimmt', 'denkt'); }
};
function merkeGeschafft() { geschafft.add(satz); localStorage.setItem('sp-geschafft', JSON.stringify([...geschafft])); satzPunkte(); }
function satzPunkte() { $('#punkte').innerHTML = SAETZE.map((_, i) => `<i class="${i === satz ? 'an' : geschafft.has(i) ? 'fertig' : ''}"></i>`).join(''); }
function fehlerText(e) {
  const m = (e && (e.name + ' ' + e.message)) || '';
  if (/NotAllowed|not-allowed|Permission/i.test(m)) return 'Mikrofon nicht erlaubt – in den Einstellungen freigeben.';
  if (/network/i.test(m)) return 'Erkennung braucht Internet.';
  if (/no-speech/i.test(m)) return 'Nichts gehört – etwas lauter, näher ans Mikro.';
  if (/nicht unterstützt|not supported/i.test(m)) return 'Diese Prüfart geht hier nicht – „Selbst vergleichen“ nehmen.';
  return 'Ging nicht: ' + (e.message || e);
}

/* ---------------- Gerätetests ---------------- */
const TESTS = [
  { id: 'aufnahme', titel: '1 · Aufnahme', text: 'Mikrofon aufnehmen und wieder abspielen (Grundlage aller Sprechübungen).', knopf: 'Test starten (2 s sprechen)' },
  { id: 'erkennung', titel: '2 · Apple-Spracherkennung', text: 'Live-Erkennung in der installierten App. Sag nach dem Tippen: „Hello, how are you?“', knopf: 'Test starten' },
  { id: 'whisper', titel: '3 · Whisper auf dem Gerät', text: 'Sprachmodell (ca. 40 MB, einmalig aus dem Netz) erkennt deinen Satz. Misst, wie schnell dein Gerät ist.', knopf: 'Modell laden + testen' },
  { id: 'push', titel: '4 · Benachrichtigung / Push', text: 'Erlaubnis, Test-Mitteilung und Push-Anmeldung. Geht auf dem iPhone nur aus der installierten App.', knopf: 'Test starten' },
  { id: 'audio', titel: '5 · Audio offline', text: 'Die britische Stimme des Geräts liest die Vorlage vor. Für den echten Test: Flugmodus an, dann nochmal tippen.', knopf: 'Test starten' },
  { id: 'speicher', titel: '6 · Dauerhafter Speicher', text: 'Darf die App ihren Lernstand dauerhaft behalten? Zählt die Starts – nach einigen Tagen nochmal testen.', knopf: 'Test starten' }
];
const ERG_KEY = 'sp-tests';
let ergebnisse = JSON.parse(localStorage.getItem(ERG_KEY) || '{}');
function testSetzen(id, status, info) {
  ergebnisse[id] = { status, info: String(info || '').slice(0, 800), zeit: new Date().toISOString() };
  localStorage.setItem(ERG_KEY, JSON.stringify(ergebnisse));
  zeigeTests(); log(`Test ${id}: ${status} – ${info}`, status === 'nein');
}
const MARKE = { ok: 'geht', teil: 'teilweise', nein: 'geht nicht', laeuft: 'läuft …' };
function zeigeTests() {
  $('#testliste').innerHTML = TESTS.map((t, k) => {
    const e = ergebnisse[t.id] || {};
    return `<div class="glas test einblenden" style="--v:${k}"><h3>${t.titel}</h3><span class="marke ${e.status || ''}">${MARKE[e.status] || 'offen'}</span><p>${t.text}</p><div class="info">${esc(e.info || '')}</div><div class="knopfreihe"><button class="knopf" data-test="${t.id}">${t.knopf}</button></div></div>`;
  }).join('');
  $$('[data-test]').forEach(b => b.onclick = () => testStarten(b.dataset.test, b));
}
async function testStarten(id, btn) {
  audioCtx(); btn.disabled = true;
  ergebnisse[id] = { ...(ergebnisse[id] || {}), status: 'laeuft' }; const alt = btn.textContent;
  const m = btn.closest('.test').querySelector('.marke'); m.className = 'marke laeuft'; m.textContent = MARKE.laeuft;
  try { await TESTFN[id](btn); } catch (e) { testSetzen(id, 'nein', (e.name ? e.name + ': ' : '') + e.message); }
  finally { const b = $(`[data-test="${id}"]`); if (b) { b.disabled = false; } }
}
const TESTFN = {
  async aufnahme(btn) {
    btn.textContent = 'Sprich jetzt …';
    const a = await aufnehmen(2200);
    const d = a.buf.getChannelData(0); let e = 0; for (const v of d) e += v * v; const rms = Math.sqrt(e / d.length);
    await abspielen(a.buf);
    testSetzen('aufnahme', a.buf.duration > 1 && rms > 0.002 ? 'ok' : 'teil', `Format ${a.mime || 'Standard'}, ${a.buf.duration.toFixed(1)} s, Pegel ${rms.toFixed(4)}, ${a.buf.sampleRate} Hz`);
  },
  async erkennung() {
    if (!SR) return testSetzen('erkennung', 'nein', 'Keine SpeechRecognition-Schnittstelle vorhanden');
    const r = await erkennen(7000);
    const v = vergleiche('Hello how are you', r.text);
    testSetzen('erkennung', r.text ? (v.quote >= 0.75 ? 'ok' : 'teil') : 'teil', `Gehört: „${r.text}“ · Treffer ${Math.round(v.quote * 100)} % · ${r.ms} ms · Modus ${istInstalliert() ? 'installiert' : 'Browser'}`);
  },
  async whisper(btn) {
    const t0 = performance.now();
    await whisperLaden(p => btn.textContent = `Lade … ${p} %`);
    const ladeS = ((performance.now() - t0) / 1000).toFixed(1);
    btn.textContent = 'Sag: „Could I have the menu, please?“';
    const auf = await aufnehmen(4500);
    btn.textContent = 'Erkenne …';
    const r = await whisperErkennen(auf.buf);
    const v = vergleiche(SAETZE[0].en, r.text);
    testSetzen('whisper', v.quote >= 0.8 ? 'ok' : 'teil', `Gehört: „${r.text}“ · Treffer ${Math.round(v.quote * 100)} % · Laden ${ladeS} s · Erkennen ${(r.ms / 1000).toFixed(1)} s`);
  },
  async push() {
    const teile = [], inst = istInstalliert();
    teile.push(`installiert: ${inst ? 'ja' : 'nein'}`);
    if (!('serviceWorker' in navigator)) return testSetzen('push', 'nein', 'Kein Service Worker');
    if (!('Notification' in window)) return testSetzen('push', 'nein', teile.concat('Keine Notification-Schnittstelle (auf dem iPhone nur in der installierten App)').join(' · '));
    const erl = await Notification.requestPermission(); teile.push('Erlaubnis: ' + erl);
    if (erl !== 'granted') return testSetzen('push', 'nein', teile.join(' · '));
    const reg = await navigator.serviceWorker.ready;
    await reg.showNotification('Mundwerk', { body: 'Test-Mitteilung: So sieht deine Abend-Erinnerung aus. 🇬🇧', icon: 'icon-192.png', tag: 'test' });
    teile.push('Test-Mitteilung gezeigt');
    let abo = false;
    if (reg.pushManager) {
      try {
        const k = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign']);
        const roh = new Uint8Array(await crypto.subtle.exportKey('raw', k.publicKey));
        const s = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: roh });
        abo = true; teile.push('Push-Anmeldung ok (' + new URL(s.endpoint).host + ')');
        await s.unsubscribe();
      } catch (e) { teile.push('Push-Anmeldung: ' + e.message); }
    } else teile.push('kein pushManager');
    testSetzen('push', abo ? 'ok' : 'teil', teile.join(' · '));
  },
  async audio() {
    const off = !navigator.onLine;
    await vorsprechen(0);
    const n = speechSynthesis.getVoices().filter(v => /en[-_]GB/i.test(v.lang)).length;
    testSetzen('audio', off ? 'ok' : 'teil', `Vorlage gesprochen, ${n} britische Stimmen, Netz: ${off ? 'AUS (echter Offline-Test)' : 'an – für den echten Test Flugmodus einschalten'}`);
  },
  async speicher() {
    const teile = [];
    let pers = false;
    if (navigator.storage && navigator.storage.persist) { pers = await navigator.storage.persisted() || await navigator.storage.persist(); teile.push('dauerhaft: ' + (pers ? 'ja' : 'nein')); } else teile.push('persist() fehlt');
    if (navigator.storage && navigator.storage.estimate) { const e = await navigator.storage.estimate(); teile.push(`belegt ${(e.usage / 1048576).toFixed(1)} MB von ${(e.quota / 1048576 / 1024).toFixed(1)} GB`); }
    const st = await idbStarts();
    teile.push(`IndexedDB ok · Starts ${st.starts} · erster Start ${new Date(st.erster).toLocaleDateString('de-DE')} (vor ${Math.floor((Date.now() - st.erster) / 864e5)} Tagen)`);
    testSetzen('speicher', pers ? 'ok' : 'teil', teile.join(' · '));
  }
};
function idb() {
  return new Promise((res, rej) => { const r = indexedDB.open('sprachpilot', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
}
async function idbStarts(zaehlen = false) {
  const db = await idb();
  const get = k => new Promise(r => { const q = db.transaction('kv').objectStore('kv').get(k); q.onsuccess = () => r(q.result); q.onerror = () => r(undefined); });
  const set = (k, v) => new Promise(r => { const t = db.transaction('kv', 'readwrite'); t.objectStore('kv').put(v, k); t.oncomplete = r; t.onerror = r; });
  let st = await get('starts') || { starts: 0, erster: Date.now() };
  if (zaehlen) { st.starts++; st.letzter = Date.now(); await set('starts', st); }
  return st;
}

/* ---------------- Gerät + Senden ---------------- */
const istInstalliert = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
function geraetInfo() {
  const ua = navigator.userAgent, ios = /OS (\d+[_\d]*) like Mac/.exec(ua);
  return {
    version: VERSION, installiert: istInstalliert(), ios: ios ? ios[1].replace(/_/g, '.') : null, ua,
    bildschirm: `${screen.width}×${screen.height} @${devicePixelRatio}x`, sprache: navigator.language,
    mediaRecorder: !!window.MediaRecorder, mime: mimeWahl(), speechRecognition: !!SR, notification: 'Notification' in window,
    pushManager: 'PushManager' in window, webgpu: 'gpu' in navigator, cpu: navigator.hardwareConcurrency || null
  };
}
function zeigeGeraet() {
  const g = geraetInfo();
  $('#geraet').innerHTML = `${g.ios ? 'iOS ' + g.ios : esc(navigator.platform || '')} · ${g.installiert ? '<span style="color:var(--gruen)">installiert</span>' : 'im Browser'} · ${g.bildschirm}<br>Aufnahme: ${g.mediaRecorder ? 'ja (' + (g.mime || 'Standard') + ')' : 'nein'} · Erkennung: ${g.speechRecognition ? 'ja' : 'nein'} · Push: ${g.pushManager ? 'ja' : 'nein'} · WebGPU: ${g.webgpu ? 'ja' : 'nein'}`;
  $('#installiert-hinweis').hidden = g.installiert;
}
function bericht() { return { gesendet: new Date().toISOString(), geraet: geraetInfo(), tests: ergebnisse, log: JSON.parse(localStorage.getItem(LOG_KEY) || '[]').slice(0, 80) }; }
$('#senden').onclick = async () => {
  try {
    const r = await fetch('/api/ergebnis', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(bericht()) });
    if (!r.ok) throw new Error('Server ' + r.status);
    const j = await r.json(); toast('An den Mac geschickt ✓'); log('Ergebnis gesendet: ' + j.datei); konfetti();
  } catch (e) { toast('Bitte „Kopieren“ tippen und in den Chat einfügen'); log('Senden: ' + e.message, true); }
};
$('#kopieren').onclick = async () => {
  const txt = JSON.stringify(bericht(), null, 1);
  try { await navigator.clipboard.writeText(txt); toast('Kopiert ✓'); } catch { toast('Kopieren nicht erlaubt'); }
};
$('#log-leeren').onclick = () => { localStorage.removeItem(LOG_KEY); zeigeLog(); };

/* ---------------- Start ---------------- */
(async function start() {
  $('#version').textContent = VERSION;
  netzStatus(); zeigeLog(); zeigeTests(); zeigeGeraet(); modusSetzen(modus); satzZeigen(false);
  requestAnimationFrame(zeigerSetzen);
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(e => log('Service Worker: ' + e.message, true));
  try { const st = await idbStarts(true); log(`Start ${st.starts} · ${istInstalliert() ? 'installiert' : 'Browser'} · ${VERSION}`); } catch (e) { log('IndexedDB: ' + e.message, true); }
  if (!SR) $$('.modus')[1].title = 'Hier nicht verfügbar';
})();
