/* Tageseinheit: Wiederholen → Neues → Anwenden → Sprechen → Abschluss mit Vorhersage-Ring.
   Der Plan wird beim Start erzeugt und mit Position gespeichert (nach Unterbrechung fortsetzbar). */
import { $, $$, esc, icon, wechsle, haptik, ruhig, sage, splitter, toast, ringSVG, ringFuellen, zaehle, warte, audioCtx } from './ui.js';
import * as db from './db.js';
import { Z, wort, satz, inhalt, profilSpeichern, karteBewerten, faelligeKarten, neueWoerter, tag, wochenStand, Rating, VERSION } from './zustand.js';
import { abrufbarkeit } from './fsrs.js';
import { mischen } from './wortschatz.js';
import { WOERTER } from '../data/woerter.js';
import { DIALOGE, SPRECHSAETZE, FALLEN, ANTWORTEN } from '../data/restaurant.js';
import { sprechUebung } from './sprechen.js';
import { vollbild, vollbildZu } from './vollbild.js';

const MENGE = { 5: { wdh: 8, neu: 3, anw: 5, spr: 2 }, 10: { wdh: 20, neu: 6, anw: 8, spr: 3 }, 20: { wdh: 40, neu: 9, anw: 14, spr: 5 } };
const ABSCHNITTE = ['Wiederholen', 'Neues', 'Anwenden', 'Sprechen'];
let e, fertigRueckruf, offen = false;   // offen: Schritt wartet noch (Schutz vor Doppeltipp)
const sichern = () => { Z.profil.einheit = e; return profilSpeichern(); };
export const offeneEinheit = () => Z.profil?.einheit && Z.profil.einheit.datum === tag() ? Z.profil.einheit : null;

/* ---------- Plan ---------- */
const lueckeMoeglich = w => !w.en.includes('…') && new RegExp(`(^|[^A-Za-z])${w.en.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}($|[^A-Za-z])`, 'i').test(w.bsp);
const tippbar = w => /^[A-Za-z ]{3,14}$/.test(w.en);

export async function planen(minuten = Z.profil.minuten) {
  const m = MENGE[minuten] || MENGE[10];
  const einheiten = await db.alle('einheiten', Z.profil.id);
  const faellig = faelligeKarten().slice(0, m.wdh);
  const neu = neueWoerter(m.neu);
  const schritte = [];
  faellig.forEach(k => schritte.push({ a: 'wdh', s: 0, kid: k.kid }));
  for (let i = 0; i < neu.length; i += 3) {
    const g = neu.slice(i, i + 3);
    g.forEach(w => schritte.push({ a: 'neu', s: 1, id: w.id }));
    mischen(g).forEach(w => schritte.push({ a: 'abruf', s: 1, id: w.id }));
  }
  const dNr = einheiten.length % DIALOGE.length;
  schritte.push({ a: 'dialog', s: 1, n: dNr });

  // Anwenden: gemischte Übungstypen aus Neuem, Wiederholtem und (falls nötig) schon Bekanntem
  let topf = neu.concat(faellig.map(k => wort.get(k.kid)).filter(Boolean), mischen([...Z.karten.keys()].map(k => wort.get(k)).filter(Boolean)));
  topf = [...new Set(topf)];
  if (topf.length < 6) topf = topf.concat(WOERTER.filter(w => w.gruppe === 'restaurant' && !topf.includes(w)).slice(0, 6 - topf.length));
  const rest = mischen(topf.slice(0, 18));
  const nimm = pred => { const i = rest.findIndex(pred); return i < 0 ? rest.find(pred) || mischen(WOERTER.filter(pred))[0] : rest.splice(i, 1)[0]; };
  const bausteinSaetze = mischen(SPRECHSAETZE.filter(s => s.en.split(' ').length >= 4));
  const fallen = mischen(FALLEN.map((_, i) => i)), antworten = mischen(ANTWORTEN.map((_, i) => i));
  const folge = ['mc', 'bausteine', 'luecke', 'falle', 'hoeren', 'tippen', 'antwort', 'mc'];
  for (let i = 0; i < m.anw; i++) {
    let a = folge[i % folge.length];
    if (a === 'hoeren' && !Z.profil.ton) a = 'mc';
    if (a === 'bausteine') schritte.push({ a, s: 2, id: bausteinSaetze[i % bausteinSaetze.length].id });
    else if (a === 'falle') schritte.push({ a, s: 2, n: fallen[i % fallen.length] });
    else if (a === 'antwort') schritte.push({ a, s: 2, n: antworten[i % antworten.length] });
    else schritte.push({ a, s: 2, id: nimm(a === 'luecke' ? lueckeMoeglich : a === 'tippen' ? tippbar : () => true).id });
  }
  const gesprochen = new Set([...Z.karten.keys()].filter(k => satz.has(k)));
  const spr = SPRECHSAETZE.filter(s => !gesprochen.has(s.id)).concat(mischen(SPRECHSAETZE.filter(s => gesprochen.has(s.id)))).slice(0, m.spr);
  spr.forEach(s => schritte.push({ a: 'sprechen', s: 3, id: s.id }));

  // Vorhersage: über die Wiederholung (FSRS), solange noch zu wenig fällig ist über den Anwenden-Teil
  let vor;
  if (faellig.length >= 3) {
    vor = { bezug: 'wdh', n: faellig.length, erwartet: Math.round(faellig.reduce((s, k) => s + abrufbarkeit(k.karte), 0)) };
  } else {
    const alt = einheiten.slice(-10);
    const ok = alt.reduce((s, x) => s + x.anw[0], 0), n = alt.reduce((s, x) => s + x.anw[1], 0);
    vor = { bezug: 'anw', n: m.anw, erwartet: Math.round((ok + 8) / (n + 10) * m.anw), ersteSchaetzung: n === 0 };
  }
  schritte.splice(schritte.findIndex(x => x.a === (vor.bezug === 'wdh' ? 'wdh' : 'mc')), 0, { a: 'vorhersage', s: vor.bezug === 'wdh' ? 0 : 2 });
  return { datum: tag(), schritte, i: 0, vor, wdh: [0, 0], anw: [0, 0], abruf: [0, 0], neu: neu.map(w => w.id), ms: 0, minuten };
}

export async function starte(onFertig) {
  fertigRueckruf = onFertig;
  audioCtx();
  e = offeneEinheit() || await planen();
  db.log(e.i ? 'Einheit fortgesetzt' : `Einheit begonnen (${e.schritte.length} Schritte)`);
  await sichern();
  zeige();
}

/* ---------- Rahmen ---------- */
let gezeigtUm = 0;
function rahmen(s, html) {
  const teile = ABSCHNITTE.map((name, k) => {
    const alle = e.schritte.filter(x => x.s === k).length;
    const durch = e.schritte.slice(0, e.i).filter(x => x.s === k).length;
    return `<div class="abschnitt${s.s === k ? ' an' : ''}"><i style="--f:${alle ? durch / alle : (k < s.s ? 1 : 0)}"></i><span>${name}</span></div>`;
  }).join('');
  const v = vollbild(`<header class="v-kopf einheit-kopf">
      <button class="rund" data-a="zu" aria-label="Einheit pausieren">${icon('zu')}</button>
      <div class="abschnitte">${teile}</div></header>
    <div class="v-innen">${html}</div>`);
  $('[data-a=zu]', v).onclick = () => { e.ms += Math.min(90000, Date.now() - gezeigtUm); sichern(); vollbildZu(); toast('Gespeichert – du kannst heute weitermachen.'); fertigRueckruf?.(); };
  gezeigtUm = Date.now();
  return v;
}
function weiter() {
  if (!offen) return;
  offen = false;
  e.ms += Math.min(90000, Date.now() - gezeigtUm);
  e.i++;
  sichern();
  wechsle(zeige);
}
function zeige() {
  const s = e.schritte[e.i];
  if (!s) return abschluss();
  offen = true;
  ({ vorhersage, wdh, neu: neuesWort, abruf, dialog, mc, hoeren, luecke, tippen, bausteine, falle, antwort, sprechen })[s.a](s);
}

/* ---------- Rückmeldung ---------- */
function feedback(v, ok, { erkl = '', loesung = '', ton } = {}) {
  haptik(ok ? 14 : [20, 60, 20]);
  const karte = $('.aufgabe', v);
  karte.classList.add(ok ? 'richtig' : 'falsch');
  const blatt = document.createElement('div');
  blatt.className = `blatt unten glas ${ok ? 'gut' : 'schlecht'}`;
  blatt.setAttribute('role', 'status');
  blatt.innerHTML = `<b>${ok ? 'Richtig' : 'Noch nicht ganz'}</b>
    ${loesung ? `<p class="loesung" lang="en">${esc(loesung)}</p>` : ''}${erkl ? `<p>${erkl}</p>` : ''}
    <div class="reihe">${ton ? `<button class="knopf" data-a="ton">${icon('play')}Anhören</button>` : ''}<button class="knopf haupt voll" data-a="weiter">Weiter ${icon('pfeil')}</button></div>`;
  v.appendChild(blatt);
  v.classList.add('mit-blatt');
  if (ton) { $('[data-a=ton]', blatt).onclick = ev => sage(ton, 1, ev.currentTarget); if (Z.profil.ton) sage(ton); }
  $('[data-a=weiter]', blatt).onclick = () => { v.classList.remove('mit-blatt'); weiter(); };
}
function zaehlen(teil, ok) { e[teil][1]++; if (ok) e[teil][0]++; sichern(); }

/* Auswahlfrage: opt[0] ist richtig */
function auswahl(v, opt, onWahl) {
  const box = $('.optionen', v);
  const ordnung = mischen(opt.map((_, i) => i));
  box.innerHTML = ordnung.map((o, i) => `<button class="option hoch" style="--v:${i}" data-o="${o}">${esc(opt[o])}</button>`).join('');
  let zu = false;
  $$('.option', box).forEach(b => b.onclick = () => {
    if (zu) return; zu = true;
    const ok = b.dataset.o === '0';
    b.classList.add(ok ? 'richtig' : 'falsch');
    if (!ok) $('.option[data-o="0"]', box).classList.add('richtig');
    $$('.option', box).forEach(x => x.disabled = true);
    onWahl(ok);
  });
}
const ablenker = (w, feld, n = 3) => {
  const passt = x => x.id !== w.id && x[feld] !== w[feld] && x.en !== w.en && x.de !== w.de;
  const gleich = mischen(WOERTER.filter(x => passt(x) && x.gruppe === w.gruppe));
  return gleich.concat(mischen(WOERTER.filter(x => passt(x) && x.gruppe !== w.gruppe))).slice(0, n).map(x => x[feld]);
};
/* Wenn dieser Schritt schon beantwortet wurde (Unterbrechung nach der Antwort), nicht doppelt zählen */
const erledigt = s => s.fertig && (weiter(), true);
const abhaken = s => { s.fertig = true; };

/* ---------- Schritte ---------- */
function vorhersage(s) {
  const p = e.vor;
  const v = rahmen(s, `<div class="aufgabe glas karte mitte hoch">
    <p class="eyebrow">Meine Vorhersage</p>
    <div class="ring-box">${ringSVG('einfach')}<b>0</b></div>
    <h2 class="frage">Ich erwarte <b>${p.erwartet} von ${p.n}</b>.</h2>
    <p class="dim">${p.bezug === 'wdh' ? 'So viele deiner fälligen Karten weißt du wahrscheinlich noch (berechnet mit FSRS).' : p.ersteSchaetzung ? 'Erste grobe Schätzung für die Übungen. Ich lerne dich gerade erst kennen.' : 'Geschätzt aus deinen letzten Übungen.'} Am Ende vergleichen wir.</p>
    <button class="knopf haupt voll" data-a="los">Prüf es nach ${icon('pfeil')}</button></div>`);
  ringFuellen($('.ring', v), p.n ? p.erwartet / p.n : 0); zaehle($('.ring-box b', v), p.erwartet);
  $('[data-a=los]', v).onclick = weiter;
}

function wdh(s) {
  if (erledigt(s)) return;
  const x = inhalt(s.kid);
  if (!x) return weiter();
  const istSatz = satz.has(s.kid);
  const nr = e.schritte.slice(0, e.i + 1).filter(y => y.a === 'wdh').length, von = e.schritte.filter(y => y.a === 'wdh').length;
  const v = rahmen(s, `<p class="eyebrow">Karte ${nr} von ${von}</p>
    <div class="flip hoch"><div class="flip-innen aufgabe">
      <div class="flip-seite glas vorn"><p class="dim">Wie heißt das auf Englisch?</p><h2 class="${istSatz ? 'satz' : 'riesig'}">${esc(x.de)}</h2><p class="dim klein">Sag es laut, dann umdrehen.</p></div>
      <div class="flip-seite glas hinten"><h2 class="${istSatz ? 'satz' : 'riesig'}" lang="en">${esc(x.en)}</h2><p class="dim">${esc(x.de)}</p>
        ${istSatz ? '' : `<p class="bsp" lang="en">${esc(x.bsp)}</p>`}<button class="knopf" data-a="ton">${icon('play')}Anhören</button></div>
    </div></div>
    <button class="knopf haupt voll gross" data-a="drehen">Umdrehen</button>
    <div class="noten" hidden>
      <button class="note n1" data-n="${Rating.Again}">Nicht gewusst</button><button class="note n2" data-n="${Rating.Hard}">Schwer</button>
      <button class="note n3" data-n="${Rating.Good}">Gut</button><button class="note n4" data-n="${Rating.Easy}">Leicht</button>
    </div>`);
  const flip = $('.flip-innen', v), noten = $('.noten', v), drehen = $('[data-a=drehen]', v);
  const hinten = $('.hinten', v); hinten.inert = true;
  const aufdecken = () => {
    if (flip.classList.contains('um')) return;
    flip.classList.add('um'); hinten.inert = false; $('.vorn', v).inert = true; haptik();
    drehen.hidden = true; noten.hidden = false;
    if (Z.profil.ton) sage(s.kid);
  };
  drehen.onclick = aufdecken;
  $('.vorn', v).onclick = aufdecken;
  $('[data-a=ton]', v).onclick = ev => { ev.stopPropagation(); sage(s.kid, 1, ev.currentTarget); };
  let zu = false;
  const bewerten = async note => {
    if (zu) return; zu = true; haptik();
    const ok = note > Rating.Again;
    abhaken(s); e.wdh[1]++; if (ok) e.wdh[0]++;
    flip.closest('.flip').classList.add(ok ? 'raus-r' : 'raus-l');
    await karteBewerten(s.kid, note, 'wdh');
    await warte(ruhig() ? 0 : 260);
    weiter();
  };
  $$('.note', v).forEach(b => b.onclick = () => bewerten(Number(b.dataset.n)));
  // Wischen = Bewertung (nur nach dem Umdrehen)
  let x0 = null;
  const f = $('.flip', v);
  f.onpointerdown = ev => { x0 = flip.classList.contains('um') ? ev.clientX : null; };
  f.onpointermove = ev => { if (x0 === null || ruhig()) return; const d = ev.clientX - x0; f.style.transform = `translateX(${d}px) rotate(${d / 28}deg)`; };
  f.onpointerup = f.onpointercancel = ev => {
    if (x0 === null) return;
    const d = ev.clientX - x0; x0 = null; f.style.transform = '';
    if (ev.type === 'pointerup' && Math.abs(d) > 90) bewerten(d > 0 ? Rating.Good : Rating.Again);
  };
}

function neuesWort(s) {
  const w = wort.get(s.id);
  const v = rahmen(s, `<p class="eyebrow">Neu</p>
    <div class="aufgabe glas karte mitte hoch">
      <h2 class="riesig" lang="en">${esc(w.en)}</h2><p class="bedeutung">${esc(w.de)}</p>
      <div class="bsp-box"><p lang="en">${esc(w.bsp)}</p><p class="dim klein">${esc(w.bspDe)}</p></div>
      <div class="reihe zentriert"><button class="knopf" data-a="w">${icon('play')}Wort</button><button class="knopf" data-a="b">${icon('play')}Satz</button></div>
    </div>
    <button class="knopf haupt voll gross" data-a="weiter">Gemerkt ${icon('pfeil')}</button>`);
  $('[data-a=w]', v).onclick = ev => sage(w.id, 1, ev.currentTarget);
  $('[data-a=b]', v).onclick = ev => sage('b' + w.id.slice(1), 1, ev.currentTarget);
  $('[data-a=weiter]', v).onclick = weiter;
  if (Z.profil.ton) sage(w.id);
}

function abruf(s) {
  if (erledigt(s)) return;
  const w = wort.get(s.id);
  const v = rahmen(s, `<p class="eyebrow">Gleich abrufen</p><div class="aufgabe glas karte hoch"><p class="dim">Wie heißt …</p><h2 class="frage">${esc(w.de)}</h2></div><div class="optionen"></div>`);
  auswahl(v, [w.en, ...ablenker(w, 'en')], async ok => {
    abhaken(s); zaehlen('abruf', ok);
    await karteBewerten(w.id, ok ? Rating.Good : Rating.Again, 'neu');
    feedback(v, ok, { loesung: `${w.en} – ${w.de}`, ton: w.id });
  });
}

function dialog(s) {
  const d = DIALOGE[s.n];
  const v = rahmen(s, `<p class="eyebrow">Mini-Dialog · ${d.titel}</p>
    <div class="dialog">${d.zeilen.map(([wer, en, de], i) => `<button class="blase glas hoch ${wer === 'You' ? 'ich' : ''}" style="--v:${i * 3}" data-i="${i}">
      <small>${wer === 'You' ? 'Du' : 'Kellner'}</small><span lang="en">${esc(en)}</span><em>${esc(de)}</em></button>`).join('')}</div>
    <p class="dim klein mitte">Antippen zum Anhören. Lies deine Zeilen laut mit.</p>
    <div class="reihe"><button class="knopf" data-a="alle">${icon('play')}Alles hören</button><button class="knopf haupt voll" data-a="weiter">Weiter ${icon('pfeil')}</button></div>`);
  const name = i => `d${s.n + 1}-${i + 1}`;
  let lauf = 0;
  $$('.blase', v).forEach(b => b.onclick = () => { lauf++; sage(name(Number(b.dataset.i)), 1, b); });
  $('[data-a=alle]', v).onclick = async () => {
    const meiner = ++lauf, blasen = $$('.blase', v);
    for (const [i, b] of blasen.entries()) { if (meiner !== lauf || !b.isConnected) return; await sage(name(i), 1, b); await warte(250); }
  };
  $('[data-a=weiter]', v).onclick = () => { lauf++; weiter(); };
}

function frageSchritt(s, eyebrow, kopf, opt, nach) {
  if (erledigt(s)) return null;
  const v = rahmen(s, `<p class="eyebrow">${eyebrow}</p><div class="aufgabe glas karte hoch">${kopf}</div><div class="optionen"></div>`);
  auswahl(v, opt, ok => { abhaken(s); zaehlen('anw', ok); feedback(v, ok, nach); });
  return v;
}
function mc(s) {
  const w = wort.get(s.id);
  frageSchritt(s, 'Bedeutung', `<p class="dim">Was bedeutet …</p><h2 class="riesig" lang="en">${esc(w.en)}</h2>`, [w.de, ...ablenker(w, 'de')], { loesung: `${w.en} – ${w.de}`, ton: w.id });
}
function hoeren(s) {
  const w = wort.get(s.id);
  if (!Z.profil.ton) return mc(s);
  const v = frageSchritt(s, 'Hören', `<button class="hoer-knopf" data-a="hoer" aria-label="Anhören">${icon('play')}</button><p class="dim mitte">Welche Bedeutung hörst du?</p>`, [w.de, ...ablenker(w, 'de')], { loesung: `${w.en} – ${w.de}`, ton: w.id });
  if (!v) return;
  $('[data-a=hoer]', v).onclick = ev => sage(w.id, 1, ev.currentTarget);
  sage(w.id);
}
function luecke(s) {
  const w = wort.get(s.id);
  const re = new RegExp(w.en.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
  const stueck = w.bsp.match(re)[0];
  const anfang = stueck[0] !== w.en[0];
  const form = x => anfang ? x[0].toUpperCase() + x.slice(1) : x;
  frageSchritt(s, 'Lückentext', `<h2 class="frage" lang="en">${esc(w.bsp).replace(re, '<span class="luecke"></span>')}</h2><p class="dim">${esc(w.bspDe)}</p>`,
    [form(w.en), ...ablenker(w, 'en').map(form)], { loesung: w.bsp, erkl: esc(w.bspDe), ton: 'b' + w.id.slice(1) });
}
function falle(s) {
  const f = FALLEN[s.n];
  frageSchritt(s, 'Falle erkennen', `<p class="dim">Wie sagst du das richtig?</p><h2 class="frage">${esc(f.de)}</h2>`, f.opt, { loesung: f.opt[0], erkl: f.erkl });
}
function antwort(s) {
  const a = ANTWORTEN[s.n];
  frageSchritt(s, 'Im Gespräch', `<p class="dim">Der Kellner fragt:</p><h2 class="frage" lang="en">„${esc(a.frage)}“</h2><p class="dim">Was antwortest du?</p>`, a.opt, { loesung: a.opt[0], erkl: a.erkl });
}

export const normal = t => t.toLowerCase().replace(/[’']/g, '').replace(/[.,!?]/g, '').replace(/\s+/g, ' ').trim();
function tippen(s) {
  if (erledigt(s)) return;
  const w = wort.get(s.id);
  const v = rahmen(s, `<p class="eyebrow">Tippen</p><div class="aufgabe glas karte hoch"><p class="dim">Schreib auf Englisch</p><h2 class="frage">${esc(w.de)}</h2>
    <p class="muster" aria-label="Anfangsbuchstabe und Länge">${esc(w.en[0])}${w.en.slice(1).replace(/[^ ]/g, ' ·')}</p></div>
    <form class="eingabe"><input type="text" lang="en" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="done" aria-label="Deine Antwort">
    <button class="knopf haupt">Prüfen</button></form>
    <button class="melden" data-a="passe">Weiß ich nicht</button>`);
  const inp = $('input', v);
  let zu = false;
  const pruefe = roh => {
    if (zu) return; zu = true; inp.disabled = true; inp.blur();
    const ok = normal(roh) === normal(w.en);
    abhaken(s); zaehlen('anw', ok);
    feedback(v, ok, { loesung: w.en, erkl: !ok && roh ? `Du hast „${esc(roh)}“ geschrieben.` : '', ton: w.id });
  };
  $('form', v).onsubmit = ev => { ev.preventDefault(); if (inp.value.trim()) pruefe(inp.value.trim()); };
  $('[data-a=passe]', v).onclick = () => pruefe('');
}

function bausteine(s) {
  if (erledigt(s)) return;
  const x = satz.get(s.id);
  const teile = x.en.split(' ');
  let misch = mischen(teile.map((t, i) => ({ t, i })));
  if (misch.map(m => m.t).join(' ') === x.en) misch.reverse();
  const v = rahmen(s, `<p class="eyebrow">Satz bauen</p><div class="aufgabe glas karte hoch"><h2 class="frage klein-frage">${esc(x.de)}</h2><div class="bauplatz" aria-label="Dein Satz"></div></div>
    <div class="steine">${misch.map(m => `<button class="stein" lang="en" data-i="${m.i}">${esc(m.t)}</button>`).join('')}</div>
    <button class="knopf haupt voll gross" data-a="pruefen" disabled>Prüfen</button>`);
  const platz = $('.bauplatz', v), vorrat = $('.steine', v), knopf = $('[data-a=pruefen]', v);
  let zu = false;
  const bewege = b => {
    if (zu) return;
    const von = b.getBoundingClientRect();
    (b.parentElement === vorrat ? platz : vorrat).appendChild(b);
    const nach = b.getBoundingClientRect();
    if (!ruhig()) b.animate([{ transform: `translate(${von.x - nach.x}px,${von.y - nach.y}px)` }, { transform: 'none' }], { duration: 380, easing: 'cubic-bezier(.3,1.6,.5,1)' });
    haptik(8);
    knopf.disabled = vorrat.children.length > 0;
  };
  $$('.stein', v).forEach(b => b.onclick = () => bewege(b));
  knopf.onclick = () => {
    zu = true; knopf.hidden = true;
    const ok = [...platz.children].map(b => b.textContent).join(' ') === x.en;
    abhaken(s); zaehlen('anw', ok);
    feedback(v, ok, { loesung: x.en, ton: s.id });
  };
}

function sprechen(s) {
  if (erledigt(s)) return;
  const x = satz.get(s.id);
  const v = rahmen(s, `<div class="sprechfeld"></div><button class="melden" data-a="weglassen">Gerade nicht sprechen – überspringen</button>`);
  $('[data-a=weglassen]', v).onclick = () => { db.log('Sprechen übersprungen'); weiter(); };
  sprechUebung($('.sprechfeld', v), x, {
    ton: Z.profil.ton,
    onBewertet: async w => {
      abhaken(s);
      await karteBewerten(s.id, w === 3 ? Rating.Good : w === 2 ? Rating.Hard : Rating.Again, 'sprechen');
      if (w === 3) splitter(18, innerWidth / 2, innerHeight * 0.7);
      await warte(ruhig() ? 100 : 600);
      if (v.isConnected && e.schritte[e.i] === s) weiter();
    }
  });
}

/* ---------- Abschluss ---------- */
async function abschluss() {
  const teil = e.vor.bezug === 'wdh' ? e.wdh : e.anw;
  // Falls einzelne Aufgaben entfielen, Erwartung auf die echte Anzahl umrechnen
  const n = teil[1], erwartet = e.vor.n ? e.vor.erwartet * n / e.vor.n : 0;
  const eintrag = { pid: Z.profil.id, t: Date.now(), bezug: e.vor.bezug, n, erwartet: Math.round(erwartet * 10) / 10, treffer: teil[0], wdh: e.wdh, anw: e.anw, abruf: e.abruf, neu: e.neu.length, ms: e.ms };
  await db.dazu('einheiten', eintrag);
  delete Z.profil.einheit;
  await profilSpeichern();
  const woche = wochenStand(await db.alle('einheiten', Z.profil.id), Z.profil.wochenziel);
  db.log(`Einheit fertig: Vorhersage ${eintrag.erwartet}/${n}, Treffer ${teil[0]}/${n} (${Math.round(e.ms / 1000)} s, ${VERSION})`);

  const drei = (e.neu.length ? e.neu : [...Z.karten.keys()].filter(k => wort.has(k))).slice(0, 3).map(id => wort.get(id));
  const morgenEnde = Date.now() + 864e5;
  const morgen = faelligeKarten(morgenEnde).length, naechste = neueWoerter(3);
  const diff = n ? Math.round((teil[0] - erwartet) / n * 100) : 0;
  const v = vollbild(`<header class="v-kopf"><span></span><div class="v-titel">Geschafft</div><span></span></header>
    <div class="v-innen">
      <div class="glas karte held mitte hoch">
        <div class="ring-box gross-ring">${ringSVG()}<b>0</b><small>von ${n}</small></div>
        <h2 class="frage">${diff > 8 ? 'Besser als erwartet!' : diff < -8 ? 'Heute war es zäher.' : 'Ziemlich genau getroffen.'}</h2>
        <div class="legende zentriert"><span><i style="background:var(--akzent)"></i>Vorhersage ${Math.round(erwartet)}</span><span><i style="background:var(--gruen)"></i>Du ${teil[0]}</span></div>
        <p class="dim klein">${e.vor.bezug === 'wdh' ? 'Bezogen auf die Wiederholungskarten.' : 'Bezogen auf die Anwenden-Übungen.'}</p>
      </div>
      <div class="glas karte hoch" style="--v:2"><b>Diese Woche</b>
        <div class="wochentage">${['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'].map((t, i) => `<span class="${woche.diese[i] ? 'an' : ''}">${t}</span>`).join('')}</div>
        <p class="dim klein">${woche.anzahl} von ${Z.profil.wochenziel} Tagen${woche.anzahl >= Z.profil.wochenziel ? ' – Wochenziel erreicht!' : ''}</p></div>
      ${drei.length ? `<div class="glas karte hoch" style="--v:3"><b>Deine 3 Wörter des Tages</b>${drei.map(w => `<button class="wortzeile" data-id="${w.id}"><span lang="en">${esc(w.en)}</span><span class="dim">${esc(w.de)}</span>${icon('play')}</button>`).join('')}</div>` : ''}
      <div class="glas karte hoch" style="--v:4"><b>Morgen dran</b><p class="dim">${morgen} Karten zum Wiederholen${naechste.length ? ' · neu: ' + naechste.map(w => esc(w.en)).join(', ') : ''}</p></div>
      <button class="knopf haupt voll gross" data-a="fertig">Fertig</button>
    </div>`);
  ringFuellen($('.ring', v), n ? erwartet / n : 0, n ? teil[0] / n : 0);
  zaehle($('.ring-box b', v), teil[0]);
  $$('.wortzeile', v).forEach(b => b.onclick = () => sage(b.dataset.id, 1, b));
  $('[data-a=fertig]', v).onclick = () => { vollbildZu(); fertigRueckruf?.(); };
  haptik([15, 40, 15, 40, 30]);
  setTimeout(() => splitter(70, innerWidth / 2, innerHeight * 0.28), 500);
}
