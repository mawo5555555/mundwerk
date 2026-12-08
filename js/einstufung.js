/* Einstufung: Steckbrief → Teil A (Wortschatz-Blitz) → Teil B (adaptiv, Rasch) → Ergebnis mit Band.
   Der Stand wird nach jeder Antwort gespeichert: jederzeit abbrechen und fortsetzen. */
import { $, $$, esc, icon, wechsle, haptik, ruhig, zaehle, splitter, toast } from './ui.js';
import * as db from './db.js';
import { ITEMS, ATLAS } from '../data/items.js';
import { WOERTER } from '../data/woerter.js';
import * as rasch from './rasch.js';
import { ablaufErzeugen, reserveAblauf, abbrechenNach, fehlalarm, werte, mischen } from './wortschatz.js';
import { Z, profilSpeichern, alsBekanntEinstufen, VERSION } from './zustand.js';
import { vollbild, vollbildZu } from './vollbild.js';

const itemNach = new Map(ITEMS.map(i => [i.id, i]));

const FRAGEN = [
  { k: 'ziel', q: 'Wofür möchtest du Englisch?', a: [['reise', 'Reisen und unterwegs'], ['alltag', 'Alltag und Familie'], ['beruf', 'Beruf'], ['spass', 'Freude am Lernen']] },
  { k: 'erfahrung', q: 'Wie viel Englisch hattest du?', a: [['kaum', 'Kaum etwas'], ['lange', 'Schule, lange her'], ['gut', 'Solide Schulkenntnisse'], ['oft', 'Ich nutze es regelmäßig']] },
  { k: 'minuten', q: 'Wie viel Zeit pro Tag?', a: [[5, '5 Minuten'], [10, '10 Minuten'], [20, '20 Minuten']] },
  { k: 'zeit', q: 'Wann passt es dir am besten?', a: [['morgens', 'Morgens'], ['mittags', 'Mittags'], ['abends', 'Abends'], ['egal', 'Ganz verschieden']] }
];

let st, fertigRueckruf, gezeigtUm = 0;
const sichern = () => { Z.profil.einstufung = st; return profilSpeichern(); };
const taktZeit = () => { st.ms += Math.min(60000, Date.now() - gezeigtUm); };

export async function starte(onFertig) {
  fertigRueckruf = onFertig;
  st = Z.profil.einstufung || { phase: 'steckbrief', frage: 0, steck: {}, ms: 0, a: null, b: { antworten: [], aktuell: null } };
  if (Z.profil.einstufung) db.log('Einstufung fortgesetzt'); else db.log('Einstufung begonnen');
  await sichern();
  zeige();
}

function zeige() {
  if (st.phase === 'steckbrief') steckbrief();
  else if (st.phase === 'a-intro') intro('Teil 1 von 2', 'Wortschatz-Blitz', 'Du siehst nacheinander Wörter. Tippe <b>„Kenne ich“</b> nur, wenn du die Bedeutung weißt.<br><br>Achtung: Einige Wörter sind <b>erfunden</b>. Ehrlichkeit lohnt sich – Raten macht das Ergebnis schlechter.', () => { st.phase = 'a'; });
  else if (st.phase === 'a') teilA();
  else if (st.phase === 'a2-intro') intro('Kurzer zweiter Durchgang', 'Nur was du wirklich kennst', 'Einige erfundene Wörter wurden als bekannt markiert. Noch 16 Wörter: Tippe „Kenne ich“ nur, wenn du die Bedeutung <b>sagen könntest</b>.', () => { st.phase = 'a'; });
  else if (st.phase === 'b-intro') intro('Teil 2 von 2', 'Grammatik und Lesen', '12 bis 25 Aufgaben. Sie passen sich dir an: Es ist normal, dass einige schwer sind.<br><br>Wenn du etwas nicht weißt, tippe <b>„Weiß ich nicht“</b> statt zu raten.', () => { st.phase = 'b'; });
  else teilB();
}

function rahmen(inhaltHtml, anteil, label) {
  const v = vollbild(`
    <header class="v-kopf">
      <button class="rund" data-a="zu" aria-label="Pause oder Ende">${icon('zu')}</button>
      <div class="v-titel">${label}</div>
      <div class="mini-ring" role="progressbar" aria-label="Fortschritt" aria-valuenow="${Math.round(anteil * 100)}">
        <svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="16"/><circle class="m-v" cx="20" cy="20" r="16" pathLength="100" style="stroke-dashoffset:${100 - anteil * 100}"/></svg></div>
    </header>
    <div class="v-innen">${inhaltHtml}</div>`);
  $('[data-a=zu]', v).onclick = menue;
  return v;
}

function menue() {
  const v = $('#vollbild');
  const blatt = document.createElement('div');
  blatt.className = 'blatt-hg';
  blatt.innerHTML = `<div class="blatt glas" role="dialog" aria-label="Einstufung unterbrechen">
    <b>Einstufung unterbrechen?</b>
    <p class="dim">Dein Stand ist gespeichert. Du kannst später genau hier weitermachen.</p>
    <button class="knopf haupt voll" data-a="weiter">Weitermachen</button>
    <button class="knopf voll" data-a="pause">Später fortsetzen</button>
    ${st.phase === 'steckbrief' ? '' : '<button class="knopf voll" data-a="auswerten">Jetzt auswerten (gröberes Ergebnis)</button>'}
  </div>`;
  v.appendChild(blatt);
  $('[data-a=weiter]', blatt).onclick = () => { gezeigtUm = Date.now(); blatt.remove(); };
  $('[data-a=pause]', blatt).onclick = async () => { await sichern(); db.log('Einstufung pausiert'); vollbildZu(); fertigRueckruf?.(false); };
  const aus = $('[data-a=auswerten]', blatt);
  if (aus) aus.onclick = () => abschliessen(true);
}

function steckbrief() {
  const f = FRAGEN[st.frage];
  const v = rahmen(`<p class="eyebrow">Steckbrief · ${st.frage + 1} von ${FRAGEN.length}</p>
    <h2 class="frage">${f.q}</h2>
    <div class="optionen">${f.a.map(([w, t], i) => `<button class="option hoch" style="--v:${i}" data-w="${w}">${t}</button>`).join('')}</div>`,
    st.frage / FRAGEN.length * 0.1, 'Einstufung');
  let zu = false;
  $$('.option', v).forEach(b => b.onclick = () => {
    if (zu) return; zu = true;
    haptik(); st.steck[f.k] = f.k === 'minuten' ? Number(b.dataset.w) : b.dataset.w;
    st.frage++;
    if (st.frage >= FRAGEN.length) { st.phase = 'a-intro'; Z.profil.minuten = st.steck.minuten; Z.profil.wunschzeit = st.steck.zeit; }
    sichern(); wechsle(zeige);
  });
}

function intro(eyebrow, titel, text, weiter) {
  const v = rahmen(`<div class="intro glas karte hoch"><p class="eyebrow">${eyebrow}</p><h2 class="frage">${titel}</h2><p>${text}</p>
    <button class="knopf haupt voll" data-a="los">Los geht’s ${icon('pfeil')}</button></div>`, st.phase === 'b-intro' ? 0.45 : 0.1, 'Einstufung');
  $('[data-a=los]', v).onclick = () => { haptik(); weiter(); sichern(); wechsle(zeige); };
}

/* ---------- Teil A ---------- */
function teilA() {
  st.a ||= { ablauf: ablaufErzeugen(), i: 0, antworten: [], zweiter: false };
  const a = st.a;
  if (a.i >= a.ablauf.length) return endeA();
  const w = a.ablauf[a.i];
  const v = rahmen(`<p class="eyebrow">Kennst du dieses Wort?</p>
    <div class="blitz glas hoch"><span lang="en">${esc(w.w)}</span></div>
    <div class="ja-nein">
      <button class="knopf gross" data-ja="0">Kenne ich nicht</button>
      <button class="knopf gross haupt" data-ja="1">Kenne ich</button>
    </div>`, 0.1 + 0.35 * a.i / a.ablauf.length, 'Wortschatz');
  gezeigtUm = Date.now();
  let zu = false;
  $$('[data-ja]', v).forEach(b => b.onclick = () => {
    if (zu) return; zu = true; haptik(); taktZeit();
    const ja = b.dataset.ja === '1';
    a.antworten.push({ w: w.w, b: w.b, pseudo: !!w.pseudo, zusatz: !!w.zusatz, ja });
    $('.blitz', v).classList.add(ja ? 'raus-r' : 'raus-l');
    const bandEnde = !a.zweiter && a.ablauf[a.i + 1]?.b !== w.b;
    a.i++;
    if (bandEnde && abbrechenNach(a.antworten, w.b)) a.ablauf = a.ablauf.slice(0, a.i);
    sichern();
    setTimeout(() => b.isConnected && teilA(), ruhig() ? 0 : 170);   // nicht neu öffnen, falls inzwischen geschlossen
  });
}
function endeA() {
  if (!st.a.zweiter && fehlalarm(st.a.antworten) > 0.3) {
    st.a.zweiter = true; st.a.ablauf = st.a.ablauf.concat(reserveAblauf()); st.phase = 'a2-intro';
  } else st.phase = 'b-intro';
  sichern(); wechsle(zeige);
}

/* ---------- Teil B ---------- */
export function priorAus(steck, wortschatz) {
  const s = { kaum: -3.0, lange: -1.9, gut: -0.9, oft: 0.1 }[steck.erfahrung] ?? -1.8;
  if (!wortschatz) return s;
  const punkte = [[0, -3.4], [500, -2.8], [1500, -1.8], [3000, -0.7], [5000, 0.3], [10000, 1.4]];
  const x = wortschatz.schaetzung;
  let w = punkte.at(-1)[1];
  for (let i = 1; i < punkte.length; i++) if (x <= punkte[i][0]) {
    const [x0, y0] = punkte[i - 1], [x1, y1] = punkte[i]; w = y0 + (y1 - y0) * (x - x0) / (x1 - x0); break;
  }
  return 0.4 * s + 0.6 * w;
}
const prior = () => priorAus(st.steck, st.a?.antworten.length >= 10 ? werte(st.a.antworten) : null);
const messung = (antw = st.b.antworten) => rasch.schaetze(antw, prior());

function teilB() {
  const b = st.b;
  const m = messung();
  let item = b.aktuell && itemNach.get(b.aktuell.id);
  if (!item) {
    item = rasch.waehleNaechste(ITEMS, new Set(b.antworten.map(x => x.id)), m.theta);
    if (!item) return abschliessen(false);
    b.aktuell = { id: item.id, ordnung: mischen([0, 1, 2, 3]) };
    sichern();
  }
  const n = b.antworten.length;
  const lesen = item.art === 'l';
  const v = rahmen(`<p class="eyebrow">Aufgabe ${n + 1} · ${lesen ? 'Lesen' : 'Grammatik'}</p>
    ${lesen ? `<div class="lesetext glas hoch" lang="en">${esc(item.text)}</div><h2 class="frage klein-frage">${esc(item.frage)}</h2>`
      : `<h2 class="frage hoch">${esc(item.text).replace('___', '<span class="luecke"></span>')}</h2>`}
    <div class="optionen">${b.aktuell.ordnung.map((o, i) => `<button class="option hoch" style="--v:${i}" data-o="${o}">${esc(item.opt[o])}</button>`).join('')}
      <button class="option leise hoch" style="--v:4" data-o="-1">Weiß ich nicht</button></div>
    <button class="melden" data-a="melden">${icon('flagge')}Aufgabe melden</button>`,
    0.45 + 0.55 * Math.min(1, Math.max(n / rasch.REGELN.max, n >= 8 ? (1.2 - m.se) / 0.8 : 0)), lesen ? 'Lesen' : 'Grammatik');
  gezeigtUm = Date.now();
  let zu = false;
  $('[data-a=melden]', v).onclick = () => { db.log(`Gemeldet: Einstufungsaufgabe ${item.id} (${VERSION})`); toast('Danke – im Logbuch vermerkt.'); };
  $$('[data-o]', v).forEach(el => el.onclick = () => {
    if (zu) return; zu = true; haptik(); taktZeit();
    el.classList.add('gewaehlt');
    const ok = el.dataset.o === '0';
    b.antworten.push({ id: item.id, b: item.b, art: item.art, ok, wn: el.dataset.o === '-1' });
    b.aktuell = null;
    db.dazu('antworten', { pid: Z.profil.id, item: item.id, ok, t: Date.now(), ms: Math.min(60000, Date.now() - gezeigtUm) });
    const grund = rasch.fertig(b.antworten.length, messung().se, st.ms);
    sichern();
    setTimeout(() => { if (el.isConnected) grund ? abschliessen(false) : wechsle(teilB); }, ruhig() ? 0 : 220);
  });
}

/* ---------- Abschluss ---------- */
async function abschliessen(vorzeitig) {
  const b = st.b.antworten;
  const m = messung();
  const w = st.a?.antworten.length >= 10 ? werte(st.a.antworten) : null;
  const fehler = [];
  for (const a of b) { const f = itemNach.get(a.id)?.f; if (!a.ok && f && !fehler.includes(f)) fehler.push(f); }
  const teil = art => { const x = b.filter(a => a.art === art); return x.length >= 4 ? rasch.schaetze(x, m.theta, 1.0) : null; };
  const erg = {
    t: Date.now(), theta: m.theta, se: m.se, n: b.length, richtig: b.filter(x => x.ok).length,
    wort: w && { unten: w.unten, oben: w.oben, schaetzung: w.schaetzung, unsicher: w.unsicher },
    gram: teil('g'), lesen: teil('l'), fehler: fehler.slice(0, 3), dauerMs: st.ms, vorlaeufig: !!vorzeitig && b.length < rasch.REGELN.min, steck: st.steck
  };
  Z.profil.ergebnis = erg;
  (Z.profil.historie ||= []).push({ t: erg.t, theta: erg.theta, se: erg.se, n: erg.n });
  delete Z.profil.einstufung;
  await profilSpeichern();
  // Sehr sichere A1-Wörter (außer Restaurant) mit langem Erstintervall führen
  let bekannt = 0;
  if (!erg.vorlaeufig && m.theta >= -0.9) {
    let i = 0;
    for (const x of WOERTER.filter(x => x.stufe === 'A1' && x.gruppe !== 'restaurant'))
      if (await alsBekanntEinstufen(x.id, (m.theta >= 0.3 ? 21 : 14) + (i++ % 10))) bekannt++;
  }
  db.log(`Einstufung fertig: ${rasch.halbstufe(m.theta)} (θ ${m.theta.toFixed(2)} ± ${m.se.toFixed(2)}, ${b.length} Aufgaben, ${Math.round(st.ms / 1000)} s, ${bekannt} Wörter als bekannt)`);
  wechsle(() => zeigeErgebnis(erg, () => { vollbildZu(); fertigRueckruf?.(true); }));
}

const skala = t => Math.max(0, Math.min(100, (t + 3.6) / 5.4 * 100));
export function stufenBalken(erg) {
  const bd = rasch.band(erg.theta, erg.se);
  return `<div class="stufenbalken" role="img" aria-label="Stufe ${rasch.halbstufe(erg.theta)}, Band ${bd.unten} bis ${bd.oben}">
    <div class="sb-bahn"><span class="sb-band" style="left:${skala(bd.u)}%;width:${Math.max(3, skala(bd.o) - skala(bd.u))}%"></span>
    <span class="sb-punkt" style="left:${skala(erg.theta)}%"></span></div>
    <div class="sb-marken">${[['A1', -3], ['A2', -1.8], ['B1', -0.6], ['B2', 0.6]].map(([n, t]) => `<span style="left:${skala(t)}%">${n}</span>`).join('')}</div></div>`;
}

export function prognose(theta, minuten) {
  const ziele = [['A2', -2.1], ['B1', -0.9], ['B2', 0.3]];
  const z = ziele.find(([, ab]) => theta < ab - 0.01);
  if (!z) return 'Für Ziele oberhalb von B2 reicht dieser Test noch nicht.';
  const anteil = Math.min(1, Math.max(0.2, (z[1] - theta) / 1.2));
  const monate = h => Math.max(1, Math.round(h * anteil / (minuten * 365 / 60 / 12)));
  return `Bis ${z[0]} bei ${minuten} Min. am Tag grob <b>${monate(150)} bis ${monate(220)} Monate</b>. Mehr Zeit (Filme, Lesen, Gespräche) verkürzt das deutlich. Stundenrichtwerte sind unbestätigt.`;
}

export function zeigeErgebnis(erg, onWeiter) {
  const hs = rasch.halbstufe(erg.theta), bd = rasch.band(erg.theta, erg.se);
  const achse = t => t ? `${rasch.band(t.theta, t.se).unten} – ${rasch.band(t.theta, t.se).oben}` : 'zu wenig Aufgaben';
  const luecke = erg.fehler[0] ? ATLAS[erg.fehler[0]][0] : (erg.wort && erg.wort.schaetzung < 2000 ? 'Wortschatz' : 'noch keine klare');
  const v = vollbild(`<header class="v-kopf"><span></span><div class="v-titel">Dein Ergebnis</div><span></span></header>
    <div class="v-innen">
      <div class="glas karte held hoch">
        <p class="eyebrow">${erg.vorlaeufig ? 'Vorläufige Schätzung' : 'Schätzung'}</p>
        <div class="stufe-gross">${hs}</div>
        <p class="dim">80-%-Band: <b>${bd.unten === bd.oben ? bd.unten : bd.unten + ' bis ' + bd.oben}</b>${erg.theta > 0.9 ? ' · möglicherweise höher, der Test reicht nur bis B2' : ''}</p>
        ${stufenBalken(erg)}
      </div>
      <div class="glas karte hoch" style="--v:1">
        <p>Du bist ungefähr bei <b>${hs}</b>. Größte Lücke gerade: <b>${esc(luecke)}</b>. ${prognose(erg.theta, Z.profil.minuten)}</p>
      </div>
      <div class="glas karte hoch" style="--v:2">
        <b>Drei Messachsen</b>
        <dl class="achsen">
          <dt>Wortschatz</dt><dd>${erg.wort ? `ca. <span data-z="${erg.wort.unten}">0</span> bis <span data-z="${erg.wort.oben}">0</span> Wörter${erg.wort.unsicher ? ' <em>unsicher: oft erfundene Wörter angetippt</em>' : ''}` : 'nicht gemessen'}</dd>
          <dt>Grammatik</dt><dd>${achse(erg.gram)}</dd>
          <dt>Lesen</dt><dd>${achse(erg.lesen)}</dd>
          <dt>Hören</dt><dd class="dim">noch nicht gemessen (kommt in der nächsten Stufe der App)</dd>
          <dt>Sprechen</dt><dd class="dim">wird nicht bewertet – du übst es täglich</dd>
        </dl>
      </div>
      <div class="glas karte hoch" style="--v:3">
        <b>Deine typisch deutschen Stolpersteine</b>
        ${erg.fehler.length ? erg.fehler.map(f => `<div class="stolper"><b>${ATLAS[f][0]}</b><p class="dim">${ATLAS[f][1]}</p></div>`).join('') : '<p class="dim">In diesem Durchgang keine aufgefallen.</p>'}
      </div>
      <p class="dim klein mitte">${erg.n} Aufgaben, ${Math.floor(erg.dauerMs / 60000)}:${String(Math.round(erg.dauerMs / 1000) % 60).padStart(2, '0')} Min. Die Aufgaben sind noch nicht an vielen Menschen geeicht – nimm das Ergebnis als Startwert.</p>
      <button class="knopf haupt voll gross" data-a="start">Weiter ${icon('pfeil')}</button>
    </div>`);
  $$('[data-z]', v).forEach(e => zaehle(e, Number(e.dataset.z)));
  $('[data-a=start]', v).onclick = onWeiter;
  if (!erg.vorlaeufig) setTimeout(() => splitter(36, innerWidth / 2, innerHeight * 0.25), 250);
}
