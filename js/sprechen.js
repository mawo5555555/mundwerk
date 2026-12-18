/* Sprechübung: Vorlage hören, aufnehmen, vergleichen, Satzmelodie, wahlweise Whisper (Gerät) oder Apple-Erkennung.
   Übernommen aus dem Gerätetest und als einsetzbare Komponente umgebaut. */
import { $, $$, esc, icon, audioCtx, ladeTon, abspielen, stopp, sage, ruhig, ringSVG, ringFuellen, zaehle, haptik } from './ui.js';
import { log, einstellung, merke } from './db.js';

/* ---------- Satzmelodie (Tonhöhe per Autokorrelation) ---------- */
export function tonhoehe(buf) {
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
  return out.map((p, i) => { if (!p) return p; const n = [out[i - 1], out[i + 1]].filter(Boolean); if (n.length && Math.abs(p.y - n.reduce((s, q) => s + q.y, 0) / n.length) > 7) return null; return p; });
}

function kurveZeichnen(c, vorlage, ich) {
  if (!c.isConnected || !c.clientWidth) return;
  const dpr = devicePixelRatio || 1;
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
  const start = performance.now(), dauer = ruhig() ? 0 : 700;
  const bild = t => {
    const fort = dauer ? Math.max(0, Math.min(1, (t - start) / dauer)) : 1;
    g.clearRect(0, 0, W, H);
    g.strokeStyle = '#ffffff12'; g.lineWidth = dpr; g.beginPath(); g.moveTo(0, H / 2); g.lineTo(W, H / 2); g.stroke();
    zeichne(vorlage, '#4fb3ff', fort); zeichne(ich, '#3ddc84', fort);
    if (fort < 1) requestAnimationFrame(bild);
  };
  requestAnimationFrame(bild);
}

/* ---------- Wortvergleich (längste gemeinsame Folge) ---------- */
const ZAHLEN = { '1': 'one', '2': 'two', '3': 'three', '4': 'four', '5': 'five', '6': 'six', '7': 'seven', '8': 'eight', '9': 'nine', '10': 'ten', to: 'two', too: 'two' };
const woerter = t => t.toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(Boolean);
const norm = w => ZAHLEN[w] || w;
export function vergleiche(ziel, gehoert) {
  const a = woerter(ziel).map(norm), b = woerter(gehoert).map(norm);
  const L = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--)
    L[i][j] = a[i] === b[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const ok = new Array(a.length).fill(false); let i = 0, j = 0;
  while (i < a.length && j < b.length) { if (a[i] === b[j]) { ok[i] = true; i++; j++; } else if (L[i + 1][j] >= L[i][j + 1]) i++; else j++; }
  const orig = ziel.replace(/[^A-Za-z0-9'’\s]/g, '').split(/\s+/).filter(Boolean);
  return { woerter: orig.map((w, k) => ({ w, ok: ok[k] })), quote: ok.filter(Boolean).length / Math.max(1, a.length) };
}

/* ---------- Aufnahme ---------- */
function mimeWahl() {
  if (!window.MediaRecorder) return null;
  return ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm', 'audio/ogg'].find(t => MediaRecorder.isTypeSupported?.(t)) || '';
}
let rec = null, aufnahmeStopp = null;
export function aufnahmeBeenden() { clearTimeout(aufnahmeStopp); if (rec && rec.state === 'recording') rec.stop(); }

async function aufnehmen(balken, welle, maxMs = 8000) {
  if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) throw new Error('Aufnahme wird hier nicht unterstützt');
  const strom = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
  const mime = mimeWahl(), teile = [];
  rec = new MediaRecorder(strom, mime ? { mimeType: mime } : undefined);
  rec.ondataavailable = e => e.data.size && teile.push(e.data);
  const quelle = audioCtx().createMediaStreamSource(strom), an = audioCtx().createAnalyser();
  an.fftSize = 512; quelle.connect(an);
  const daten = new Uint8Array(an.frequencyBinCount);
  welle.classList.add('an');
  const takt = setInterval(() => {
    an.getByteTimeDomainData(daten); let m = 0; for (const v of daten) m = Math.max(m, Math.abs(v - 128));
    balken.forEach((b, k) => b.style.height = Math.max(4, Math.min(34, m / 128 * 80 * (0.55 + 0.45 * Math.abs(Math.sin(k * .8 + performance.now() / 140))))) + 'px');
  }, 60);
  return new Promise((res, rej) => {
    const r = rec;
    r.onstop = async () => {
      clearInterval(takt); welle.classList.remove('an'); balken.forEach(b => b.style.height = '4px');
      strom.getTracks().forEach(t => t.stop()); quelle.disconnect();
      try { const blob = new Blob(teile, { type: r.mimeType || mime }); res(await audioCtx().decodeAudioData(await blob.arrayBuffer())); }
      catch (e) { rej(e); }
    };
    r.start(); aufnahmeStopp = setTimeout(aufnahmeBeenden, maxMs);
  });
}

/* ---------- Apple-/Browser-Erkennung ---------- */
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
let erkenner = null;
function erkennen(anzeige, maxMs = 8000) {
  return new Promise((res, rej) => {
    if (!SR) return rej(new Error('Spracherkennung wird hier nicht unterstützt'));
    const r = new SR(); erkenner = r; r.lang = 'en-GB'; r.interimResults = true; r.continuous = false;
    let text = '', fertig = false;
    const ende = () => { if (fertig) return; fertig = true; clearTimeout(to); res(text.trim()); };
    r.onresult = e => { text = [...e.results].map(x => x[0].transcript).join(' '); anzeige.textContent = '„' + text + '“'; };
    r.onerror = e => { if (fertig) return; fertig = true; clearTimeout(to); rej(new Error('Erkennung: ' + e.error)); };
    r.onend = ende;
    const to = setTimeout(() => { try { r.stop(); } catch { /* egal */ } }, maxMs);
    r.start();
  });
}

/* ---------- Whisper auf dem Gerät ---------- */
let whisper = null, whisperLaedt = null;
function whisperLaden(fortschritt) {
  if (whisper) return Promise.resolve(whisper);
  return whisperLaedt ||= (async () => {
    const tf = await import('https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1');
    tf.env.allowLocalModels = false;
    whisper = await tf.pipeline('automatic-speech-recognition', 'onnx-community/whisper-tiny.en', {
      dtype: 'q8', device: 'wasm',
      progress_callback: d => { if (d.status === 'progress') fortschritt?.(Math.round(d.progress || 0)); }
    });
    log('Whisper geladen');
    return whisper;
  })().finally(() => { whisperLaedt = null; });
}
async function whisperErkennen(buf, fortschritt) {
  const p = await whisperLaden(fortschritt);
  const off = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, Math.ceil(buf.duration * 16000), 16000);
  const q = off.createBufferSource(); q.buffer = buf; q.connect(off.destination); q.start();
  const r = await p((await off.startRendering()).getChannelData(0));
  return (r.text || '').trim();
}

function fehlerText(e) {
  const m = (e && (e.name + ' ' + e.message)) || '';
  if (/NotAllowed|not-allowed|Permission/i.test(m)) return 'Mikrofon nicht erlaubt. Du kannst es in den Einstellungen freigeben oder den Satz laut sprechen und selbst bewerten.';
  if (/NotFound/i.test(m)) return 'Kein Mikrofon gefunden. Sprich den Satz laut und bewerte dich selbst.';
  if (/network|fetch|import/i.test(m)) return 'Dafür fehlt gerade das Internet. „Selbst vergleichen“ geht immer.';
  if (/no-speech/i.test(m)) return 'Nichts gehört – etwas lauter, näher ans Mikrofon.';
  if (/nicht unterstützt|not supported/i.test(m)) return 'Diese Prüfart geht hier nicht. „Selbst vergleichen“ nehmen.';
  return 'Ging nicht: ' + (e.message || e);
}

/* ---------- Komponente ---------- */
export async function sprechUebung(ziel, satz, { onBewertet, ton = true } = {}) {
  let modus = await einstellung('sprechmodus', 'selbst');
  let meine = null, aktiv = false, kVorlage = [], kIch = [], bewertet = false;
  ziel.innerHTML = `
    <div class="glas karte szene hoch" style="--v:0">
      <span class="chip">Nachsprechen</span>
      <h2 class="satz" lang="en">${esc(satz.en)}</h2>
      <p class="dim">${esc(satz.de)}</p>
      <div class="tipp">${satz.tipp || ''}</div>
      <div class="reihe">
        <button class="knopf" data-a="vorlage">${icon('play')}Vorlage</button>
        <button class="knopf" data-a="langsam">${icon('langsam')}Langsam</button>
      </div>
    </div>
    <div class="glas karte hoch" style="--v:1">
      <div class="aufnahme">
        <button class="mikro" aria-label="Aufnahme starten oder beenden"><span class="welle-ring"></span><span class="welle-ring r2"></span>${icon('mikro')}</button>
        <div class="pegel" aria-hidden="true">${'<i></i>'.repeat(17)}</div>
        <p class="hinweis" aria-live="polite">Tippen, Satz sprechen, nochmal tippen.</p>
      </div>
      <div class="modi" role="radiogroup" aria-label="Prüfart">
        <button data-m="selbst">Selbst vergleichen</button><button data-m="apple">Apple</button><button data-m="whisper">Whisper</button>
      </div>
      <p class="dim klein modus-info"></p>
    </div>
    <div class="glas karte hoch" style="--v:2">
      <div class="reihe">
        <button class="knopf" data-a="ich" disabled>${icon('play')}Ich</button>
        <button class="knopf" data-a="beide" disabled>${icon('tausch')}Vorlage → Ich</button>
      </div>
      <canvas class="kurve" aria-label="Satzmelodie"></canvas>
      <div class="legende"><span><i style="background:var(--akzent)"></i>Vorlage</span><span><i style="background:var(--gruen)"></i>Du</span><span class="dim">Satzmelodie</span></div>
      <div class="erkannt" hidden></div>
    </div>
    <div class="glas karte hoch" style="--v:3">
      <b>Wie klang es?</b>
      <div class="noten drei">
        <button class="note n1" data-b="1">Noch üben</button><button class="note n2" data-b="2">Fast</button><button class="note n3" data-b="3">Klingt gut</button>
      </div>
    </div>`;
  const hin = $('.hinweis', ziel), mikro = $('.mikro', ziel), kurve = $('.kurve', ziel), erkannt = $('.erkannt', ziel);
  const lebt = () => mikro.isConnected;

  function modusSetzen(m) {
    modus = m; merke('sprechmodus', m);
    $$('.modi button', ziel).forEach(b => { b.classList.toggle('an', b.dataset.m === m); b.setAttribute('aria-checked', b.dataset.m === m); });
    $('.modus-info', ziel).textContent = {
      selbst: 'Alles bleibt auf dem Gerät. Du vergleichst mit dem Ohr und den Kurven.',
      apple: 'Der Ton geht zur Erkennung an Apple bzw. den Browser-Hersteller. Braucht meist Internet.',
      whisper: 'Erkennung auf dem Gerät. Lädt beim ersten Mal ca. 40 MB aus dem Netz.'
    }[m];
  }
  modusSetzen(modus);
  $$('.modi button', ziel).forEach(b => b.onclick = () => { if (!aktiv) modusSetzen(b.dataset.m); });

  ladeTon(satz.id).then(b => { kVorlage = tonhoehe(b); kurveZeichnen(kurve, kVorlage, kIch); }).catch(e => log('Vorlage laden: ' + e.message, true));
  $('[data-a=vorlage]', ziel).onclick = e => sage(satz.id, 1, e.currentTarget);
  $('[data-a=langsam]', ziel).onclick = e => sage(satz.id, 0.78, e.currentTarget);
  $('[data-a=ich]', ziel).onclick = () => meine && abspielen(meine);
  $('[data-a=beide]', ziel).onclick = async () => { if (!meine) return; await abspielen(await ladeTon(satz.id)); await new Promise(r => setTimeout(r, 300)); if (lebt()) await abspielen(meine); };

  function zeigeErkannt(text, wer) {
    const v = vergleiche(satz.en, text), pct = Math.round(v.quote * 100);
    erkannt.hidden = false;
    erkannt.innerHTML = `<div class="erg-reihe"><div class="ring-box klein-ring">${ringSVG('einfach')}<b>0 %</b></div>
      <div><b>${pct >= 85 ? 'Sehr gut verstanden' : pct >= 60 ? 'Fast alles verstanden' : 'Noch nicht ganz'}</b><p class="dim klein">${wer}. Das ist eine Wortprüfung, kein Ausspracheurteil.</p></div></div>
      <div class="woerter">${v.woerter.map((x, k) => `<span class="${x.ok ? 'ok' : 'fehlt'}" style="--v:${k}">${esc(x.w)}</span>`).join('')}</div>
      <p class="dim klein">Gehört: „${esc(text)}“</p>`;
    const ring = $('.ring', erkannt);
    ring.style.setProperty('--ring', pct >= 85 ? 'var(--gruen)' : pct >= 60 ? 'var(--gelb)' : 'var(--rot)');
    ringFuellen(ring, v.quote); zaehle($('.ring-box b', erkannt), pct, ' %');
  }

  mikro.onclick = async () => {
    audioCtx(); stopp();
    if (aktiv) { if (modus === 'apple') { try { erkenner?.stop(); } catch { /* egal */ } } else aufnahmeBeenden(); return; }
    aktiv = true; mikro.classList.add('nimmt'); haptik();
    try {
      if (modus === 'apple') {
        hin.textContent = 'Ich höre zu …';
        const text = await erkennen(hin);
        if (!lebt()) return;
        if (!text) { hin.textContent = 'Nichts erkannt – nochmal?'; return; }
        zeigeErkannt(text, 'Apple-/Browser-Erkennung');
        hin.textContent = 'Tippen für einen neuen Versuch.';
        return;
      }
      hin.textContent = 'Aufnahme läuft … zum Beenden tippen';
      const buf = await aufnehmen($$('.pegel i', ziel), $('.pegel', ziel));
      mikro.classList.remove('nimmt');
      if (!lebt()) return;
      meine = buf; kIch = tonhoehe(buf); kurveZeichnen(kurve, kVorlage, kIch);
      $('[data-a=ich]', ziel).disabled = $('[data-a=beide]', ziel).disabled = false;
      hin.textContent = 'Hör dir beides an und vergleiche.';
      if (modus === 'whisper') {
        mikro.classList.add('denkt'); hin.textContent = 'Whisper hört nach …';
        const text = await whisperErkennen(buf, p => hin.textContent = `Lade Sprachmodell (einmalig) … ${p} %`);
        if (!lebt()) return;
        zeigeErkannt(text, 'Whisper auf deinem Gerät');
        hin.textContent = 'Tippen für einen neuen Versuch.';
      } else if (ton) { await abspielen(await ladeTon(satz.id)); if (lebt()) await abspielen(buf); }
    } catch (e) {
      log('Sprechen: ' + e.message, true);
      hin.textContent = fehlerText(e);
    } finally { aktiv = false; mikro.classList.remove('nimmt', 'denkt'); }
  };

  $$('.noten button', ziel).forEach(b => b.onclick = () => {
    if (bewertet) return; bewertet = true; b.classList.add('gewaehlt'); haptik(); aufnahmeBeenden(); stopp();
    onBewertet?.(Number(b.dataset.b));
  });
}
