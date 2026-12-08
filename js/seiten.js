/* Die fünf Reiter: Heute · Pfad · Üben · Fortschritt · Mehr */
import { $, $$, esc, icon, toast, sage, haptik, bewegungSetzen, zaehle, audioCtx, ruhig } from './ui.js';
import * as db from './db.js';
import { Z, VERSION, wort, profilSpeichern, profilLaden, faelligeKarten, faelligBisSonntag, neueWoerter, wochenStand } from './zustand.js';
import * as einstufung from './einstufung.js';
import * as einheit from './einheit.js';
import { halbstufe, band } from './rasch.js';
import { abrufbarkeit } from './fsrs.js';
import { WOERTER } from '../data/woerter.js';
import { SPRECHSAETZE, FALLEN } from '../data/restaurant.js';
import { sprechUebung } from './sprechen.js';
import { vollbild, vollbildZu } from './vollbild.js';
import { mischen } from './wortschatz.js';

export const istInstalliert = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
export const installSchritte = () => `<ol class="install">
  <li><span>1</span><div>Diese Seite in <b>Safari</b> öffnen</div></li>
  <li><span>2</span><div>Unten auf <b>Teilen</b> ${icon('teilen')} tippen</div></li>
  <li><span>3</span><div><b>„Zum Home-Bildschirm“</b> wählen und von dort starten</div></li></ol>`;

let neu = () => { };
export function setzeNeuzeichnen(fn) { neu = fn; }

/* ---------- Heute ---------- */
export async function heute(el) {
  const p = Z.profil;
  const einheiten = await db.alle('einheiten', p.id);
  const woche = wochenStand(einheiten, p.wochenziel);
  const faellig = faelligeKarten().length;
  const offen = einheit.offeneEinheit();
  const heuteFertig = einheiten.some(x => new Date(x.t).toDateString() === new Date().toDateString());
  const sicherung = await db.einstellung('letzteSicherung', 0);
  const sichernFaellig = einheiten.length >= 2 && Date.now() - sicherung > 7 * 864e5;
  const stunde = new Date().getHours();
  el.innerHTML = `
    <h1 class="gruss hoch">${stunde < 11 ? 'Guten Morgen' : stunde < 18 ? 'Hallo' : 'Guten Abend'}, <span>${esc(p.name)}</span></h1>
    ${p.einstufung ? `<div class="glas karte warn hoch"><b>Einstufung unterbrochen</b><p class="dim">Du kannst genau dort weitermachen.</p><button class="knopf haupt" data-a="einstufung">Einstufung fortsetzen</button></div>`
      : !p.ergebnis ? `<div class="glas karte warn hoch"><b>Noch nicht eingestuft</b><p class="dim">Etwa 8 Minuten, jederzeit abbrechbar. Dann passt die App besser zu dir.</p><button class="knopf haupt" data-a="einstufung">Einstufung starten</button></div>` : ''}
    <button class="start-kachel glas hoch" style="--v:1" data-a="einheit">
      <span class="chip">Im Restaurant</span>
      <b>${offen ? 'Einheit fortsetzen' : heuteFertig ? 'Noch eine Runde' : 'Einheit starten'}</b>
      <span class="dim">ca. ${p.minuten} Min. · ${faellig} fällig · ${Math.min(neueWoerter(99).length, { 5: 3, 10: 6, 20: 9 }[p.minuten])} neu · Sprechen</span>
      <span class="start-pfeil">${icon('pfeil')}</span>
    </button>
    <div class="glas karte hoch" style="--v:2"><div class="zeile"><b>Wochenziel</b><span class="dim">${woche.anzahl} / ${p.wochenziel} Tage</span></div>
      <div class="wochentage">${['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'].map((t, i) => `<span class="${woche.diese[i] ? 'an' : ''}${(new Date().getDay() + 6) % 7 === i ? ' heute' : ''}">${t}</span>`).join('')}</div>
      <p class="dim klein">${woche.serie ? `${woche.serie} ${woche.serie === 1 ? 'Woche' : 'Wochen'} in Folge mit erreichtem Ziel` : 'Jeder Tag zählt – ohne Druck.'}</p></div>
    <div class="kacheln">
      <div class="glas karte hoch" style="--v:3"><span class="zahl" data-z="${faellig}">0</span><span class="dim klein">heute zu wiederholen</span></div>
      <div class="glas karte hoch" style="--v:4"><span class="zahl" data-z="${faelligBisSonntag()}">0</span><span class="dim klein">bis Sonntag fällig</span></div>
    </div>
    ${sichernFaellig ? `<div class="glas karte hoch" style="--v:5"><b>Zeit für eine Sicherung</b><p class="dim">Einmal pro Woche eine Datei ablegen schützt deinen Lernstand.</p><button class="knopf" data-a="sichern">${icon('runter')}Jetzt sichern</button></div>` : ''}
    ${!istInstalliert() ? `<div class="glas karte hoch" style="--v:6"><b>Als App installieren</b>${installSchritte()}</div>` : ''}`;
  $$('[data-z]', el).forEach(x => zaehle(x, Number(x.dataset.z)));
  const e = $('[data-a=einstufung]', el); if (e) e.onclick = () => { audioCtx(); einstufung.starte(() => neu()); };
  $('[data-a=einheit]', el).onclick = () => { haptik(); einheit.starte(() => neu()); };
  const s = $('[data-a=sichern]', el); if (s) s.onclick = async () => { await sicherungSchreiben(); neu(); };
}

/* ---------- Pfad ---------- */
export async function pfad(el) {
  const rest = WOERTER.filter(w => w.gruppe === 'restaurant');
  const gelernt = rest.filter(w => Z.karten.has(w.id)).length;
  const erg = Z.profil.ergebnis;
  const knoten = [
    { titel: 'Im Restaurant', stufe: 'A1/A2', anteil: gelernt / rest.length, aktiv: true, info: `${gelernt} von ${rest.length} Wörtern und Wendungen begonnen` },
    ...['Unterwegs und Reise', 'Smalltalk', 'Beim Arzt', 'Werkstatt und Auto', 'Arbeit'].map(t => ({ titel: t, stufe: 'A1–B1', info: 'kommt mit der nächsten App-Stufe' }))
  ];
  el.innerHTML = `
    <div class="glas karte hoch">${erg ? `<div class="zeile"><b>Dein Stand: ${halbstufe(erg.theta)}</b><span class="dim klein">Band ${band(erg.theta, erg.se).unten}–${band(erg.theta, erg.se).oben}</span></div>${einstufung.stufenBalken(erg)}` : '<b>Noch keine Einstufung</b><p class="dim">Starte sie unter „Heute“.</p>'}</div>
    <div class="weg">${knoten.map((k, i) => `<button class="knoten glas hoch ${k.aktiv ? 'aktiv' : 'gesperrt'}" style="--v:${i + 1}" ${k.aktiv ? '' : 'disabled'}>
      <span class="knoten-icon" style="--f:${(k.anteil || 0) * 100}">${icon(k.aktiv ? 'teller' : 'schloss')}</span>
      <span><b>${k.titel}</b><small class="dim">${k.stufe} · ${k.info}</small></span></button>`).join('')}</div>`;
  $('.knoten.aktiv', el).onclick = () => einheit.starte(() => neu());
}

/* ---------- Üben ---------- */
export async function ueben(el) {
  el.innerHTML = `
    <button class="glas karte uebkarte hoch" data-a="sprechen">${icon('mikro')}<span><b>Sprechen</b><small class="dim">${SPRECHSAETZE.length} Restaurant-Sätze mit Aufnahme und Satzmelodie</small></span></button>
    <button class="glas karte uebkarte hoch" style="--v:1" data-a="fallen">${icon('falle')}<span><b>Fallen erkennen</b><small class="dim">${FALLEN.length} typisch deutsche Stolpersteine beim Essengehen</small></span></button>
    <div class="glas karte hoch" style="--v:2"><div class="zeile"><b>Wortschatz</b><span class="dim klein">${WOERTER.length} Einträge</span></div>
      <input type="search" class="suche" placeholder="Suchen (Englisch oder Deutsch)" aria-label="Wortschatz durchsuchen"><div class="wortliste"></div></div>
    <p class="dim klein mitte">Freihand-Modus und Hörtraining kommen in der nächsten App-Stufe.</p>`;
  const liste = $('.wortliste', el), suche = $('.suche', el);
  const zeige = () => {
    const q = suche.value.trim().toLowerCase();
    const treffer = WOERTER.filter(w => !q || w.en.toLowerCase().includes(q) || w.de.toLowerCase().includes(q));
    liste.innerHTML = treffer.map(w => {
      const k = Z.karten.get(w.id);
      return `<button class="wortzeile" data-id="${w.id}"><span lang="en"><i class="status-punkt ${k ? (k.karte.stability >= 14 ? 'fest' : 'lernt') : ''}"></i>${esc(w.en)}</span><span class="dim">${esc(w.de)}</span>${icon('play')}</button>`;
    }).join('') || '<p class="dim">Nichts gefunden.</p>';
  };
  suche.oninput = zeige; zeige();
  liste.onclick = ev => { const b = ev.target.closest('.wortzeile'); if (b) sage(b.dataset.id, 1, b); };
  $('[data-a=sprechen]', el).onclick = () => freiSprechen(0);
  $('[data-a=fallen]', el).onclick = () => freiFallen(mischen(FALLEN), 0, 0);
}
const freiKopf = (titel, html) => {
  const v = vollbild(`<header class="v-kopf"><button class="rund" data-a="zu" aria-label="Schließen">${icon('zu')}</button><div class="v-titel">${titel}</div><span></span></header><div class="v-innen">${html}</div>`);
  $('[data-a=zu]', v).onclick = () => { vollbildZu(); neu(); };
  return v;
};
function freiSprechen(i) {
  audioCtx();
  const v = freiKopf(`Sprechen ${i + 1} / ${SPRECHSAETZE.length}`, `<div class="sprechfeld"></div>
    <div class="reihe"><button class="knopf" data-a="z">${icon('zurueck')}Zurück</button><button class="knopf haupt voll" data-a="w">Nächster Satz ${icon('pfeil')}</button></div>`);
  const n = SPRECHSAETZE.length;
  $('[data-a=z]', v).onclick = () => freiSprechen((i + n - 1) % n);
  $('[data-a=w]', v).onclick = () => freiSprechen((i + 1) % n);
  sprechUebung($('.sprechfeld', v), SPRECHSAETZE[i], { ton: Z.profil.ton, onBewertet: w => { db.log(`Freies Sprechen ${SPRECHSAETZE[i].id}: ${w}/3`); toast(w === 3 ? 'Klasse!' : 'Gemerkt – dranbleiben.'); } });
}
function freiFallen(folge, i, ok) {
  if (i >= folge.length) {
    const v = freiKopf('Fallen', `<div class="glas karte held mitte hoch"><div class="stufe-gross">${ok}/${folge.length}</div><p>Fallen umgangen.</p></div><button class="knopf haupt voll" data-a="f">Fertig</button>`);
    $('[data-a=f]', v).onclick = () => { vollbildZu(); neu(); };
    return;
  }
  const f = folge[i];
  const v = freiKopf(`Falle ${i + 1} / ${folge.length}`, `<div class="aufgabe glas karte hoch"><p class="dim">Wie sagst du das richtig?</p><h2 class="frage">${esc(f.de)}</h2></div>
    <div class="optionen">${mischen([0, 1]).map(o => `<button class="option" data-o="${o}" lang="en">${esc(f.opt[o])}</button>`).join('')}</div><div class="erklaerung"></div>`);
  let zu = false;
  $$('.option', v).forEach(b => b.onclick = () => {
    if (zu) return; zu = true;
    const r = b.dataset.o === '0'; haptik();
    b.classList.add(r ? 'richtig' : 'falsch'); $('.option[data-o="0"]', v).classList.add('richtig');
    $('.erklaerung', v).innerHTML = `<div class="glas karte hoch"><p>${f.erkl}</p><button class="knopf haupt voll" data-a="w">Weiter</button></div>`;
    $('[data-a=w]', v).onclick = () => freiFallen(folge, i + 1, ok + (r ? 1 : 0));
  });
}

/* ---------- Fortschritt ---------- */
export async function fortschritt(el) {
  const p = Z.profil, erg = p.ergebnis;
  const einheiten = await db.alle('einheiten', p.id);
  const karten = [...Z.karten.values()];
  const fest = karten.filter(k => k.karte.stability >= 14).length;
  const protokoll = (await db.alle('protokoll', p.id)).filter(x => x.art === 'wdh' && !x.eingestuft);
  const behalten = protokoll.length ? Math.round(protokoll.filter(x => x.note > 1).length / protokoll.length * 100) : null;
  const mit = einheiten.filter(e => e.n > 0).slice(-30);
  const abw = mit.length ? Math.round(mit.reduce((s, e) => s + Math.abs(e.erwartet - e.treffer) / e.n, 0) / mit.length * 100) : null;
  el.innerHTML = `
    <div class="glas karte hoch">${erg ? `<div class="zeile"><b>Einstufung: ${halbstufe(erg.theta)}</b><span class="dim klein">${new Date(erg.t).toLocaleDateString('de-DE')}</span></div>${einstufung.stufenBalken(erg)}
      <p class="dim klein">${erg.wort ? `Wortschatz beim Test: ca. ${erg.wort.unten.toLocaleString('de-DE')}–${erg.wort.oben.toLocaleString('de-DE')} Wörter` : ''}</p>
      <div class="reihe"><button class="knopf" data-a="ansehen">Ergebnis ansehen</button><button class="knopf" data-a="neu">Neu einstufen</button></div>` : '<b>Noch keine Einstufung</b>'}</div>
    <div class="kacheln">
      <div class="glas karte hoch" style="--v:1"><span class="zahl" data-z="${karten.length}">0</span><span class="dim klein">Karten im Training</span></div>
      <div class="glas karte hoch" style="--v:2"><span class="zahl" data-z="${fest}">0</span><span class="dim klein">davon sitzen (ab 14 Tagen)</span></div>
      <div class="glas karte hoch" style="--v:3"><span class="zahl">${behalten === null ? '–' : behalten + ' %'}</span><span class="dim klein">Behalten bei Wiederholungen (Ziel ${Math.round(p.behalten * 100)} %)</span></div>
      <div class="glas karte hoch" style="--v:4"><span class="zahl" data-z="${einheiten.length}">0</span><span class="dim klein">Einheiten fertig</span></div>
    </div>
    <div class="glas karte hoch" style="--v:5"><b>Wie gut sage ich dich voraus?</b>
      ${mit.length ? `${diagramm(mit)}<div class="legende"><span><i style="background:var(--akzent)"></i>Vorhersage</span><span><i style="background:var(--gruen)"></i>Ergebnis</span></div>
      <p class="dim klein">Mittlere Abweichung: <b>${abw} Punkte</b> über ${mit.length} ${mit.length === 1 ? 'Einheit' : 'Einheiten'}.</p>` : '<p class="dim">Nach der ersten Einheit erscheint hier die Kurve.</p>'}</div>`;
  $$('[data-z]', el).forEach(x => zaehle(x, Number(x.dataset.z)));
  const a = $('[data-a=ansehen]', el); if (a) a.onclick = () => einstufung.zeigeErgebnis(erg, () => { vollbildZu(); });
  const n = $('[data-a=neu]', el); if (n) n.onclick = () => einstufung.starte(() => neu());
}
function diagramm(daten) {
  const W = 320, H = 140, x = i => daten.length === 1 ? W / 2 : 10 + i * (W - 20) / (daten.length - 1), y = v => H - 14 - v * (H - 28);
  const linie = (feld, farbe, klasse) => {
    const pk = daten.map((d, i) => [x(i), y(d[feld] / d.n)]);
    return `<polyline class="${klasse}" pathLength="100" points="${pk.map(p => p.join(',')).join(' ')}" style="stroke:${farbe}"/>` + pk.map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="3.5" style="fill:${farbe};stroke:none"/>`).join('');
  };
  return `<svg class="diagramm" viewBox="0 0 ${W} ${H}" role="img" aria-label="Vorhersage und Ergebnis je Einheit">
    ${[0, .5, 1].map(v => `<line x1="0" x2="${W}" y1="${y(v)}" y2="${y(v)}"/><text x="0" y="${y(v) - 3}">${v * 100} %</text>`).join('')}
    ${linie('erwartet', 'var(--akzent)', 'l1')}${linie('treffer', 'var(--gruen)', 'l2')}</svg>`;
}

/* ---------- Sicherung ---------- */
export async function sicherungSchreiben() {
  const paket = await db.exportiere(VERSION);
  const name = `mundwerk-sicherung-${new Date().toISOString().slice(0, 10)}.json`;
  const datei = new File([JSON.stringify(paket)], name, { type: 'application/json' });
  try {
    if (istInstalliert() && navigator.canShare?.({ files: [datei] })) await navigator.share({ files: [datei] });
    else {
      const a = document.createElement('a'); a.href = URL.createObjectURL(datei); a.download = name;
      document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    }
    await db.merke('letzteSicherung', Date.now());
    db.log('Sicherung geschrieben: ' + name); toast('Sicherung erstellt');
  } catch (e) {
    if (e.name !== 'AbortError') { db.log('Sicherung: ' + e.message, true); toast('Sicherung ging nicht'); }
  }
}

/* ---------- Mehr ---------- */
const VERSIONEN = [['v0.2.0', '08.12.2026', 'Neue Stimme: Alice (britisch, natürlich klingend).'], ['v0.1.0', '08.12.2026', 'Erster Prototyp (Stufe 0): Einstufung, FSRS-Karten, 150 Wörter, Szenario Restaurant, Sprechübungen, Vorhersage-Ring, Sicherung.']];

export async function mehr(el) {
  const p = Z.profil;
  const profile = await db.alle('profile');
  const logbuch = (await db.alle('logbuch')).reverse().slice(0, 120);
  const dauerhaft = navigator.storage?.persisted ? await navigator.storage.persisted() : null;
  const bewegung = bewegungSetzen();
  const wahl = (name, werte, aktiv) => `<div class="modi" data-g="${name}" role="radiogroup">${werte.map(([w, t]) => `<button data-w="${w}" class="${String(w) === String(aktiv) ? 'an' : ''}" role="radio" aria-checked="${String(w) === String(aktiv)}">${t}</button>`).join('')}</div>`;
  el.innerHTML = `
    <div class="glas karte hoch"><b>Profile</b>
      <div class="reihe">${profile.map(x => `<button class="knopf ${x.id === p.id ? 'haupt' : ''}" data-profil="${x.id}">${esc(x.name)}</button>`).join('')}</div>
      <form class="eingabe" data-f="profil"><input type="text" placeholder="Neues Profil (Vorname)" maxlength="30" aria-label="Name für neues Profil"><button class="knopf">${icon('plus')}Anlegen</button></form></div>
    <div class="glas karte hoch einst" style="--v:1"><b>Lernen</b>
      <label>Minuten pro Tag</label>${wahl('minuten', [[5, '5'], [10, '10'], [20, '20']], p.minuten)}
      <label>Wochenziel (Tage)</label>${wahl('wochenziel', [[3, '3'], [4, '4'], [5, '5'], [6, '6'], [7, '7']], p.wochenziel)}
      <label>Behaltensziel</label>${wahl('behalten', [[0.85, '85 %'], [0.9, '90 %'], [0.95, '95 %']], p.behalten)}
      <label>Ton</label>${wahl('ton', [[true, 'An'], [false, 'Aus']], p.ton)}
      <label>Bewegung</label>${wahl('bewegung', [['auto', 'Wie System'], ['ruhig', 'Reduziert'], ['voll', 'Voll']], bewegung)}</div>
    <div class="glas karte hoch" style="--v:2"><b>Sicherung</b>
      <p class="dim klein">Alles liegt nur auf diesem Gerät. Speicher: ${dauerhaft === true ? '<span style="color:var(--gruen)">dauerhaft zugesichert</span>' : dauerhaft === false ? 'noch nicht dauerhaft zugesichert (als App installieren)' : 'unbekannt'}.</p>
      <div class="reihe"><button class="knopf haupt" data-a="export">${icon('runter')}Exportieren</button><button class="knopf" data-a="import">${icon('hoch')}Importieren</button></div>
      <input type="file" accept="application/json,.json" data-a="datei" hidden>
      <div class="bestaetigen" hidden></div>
      <button class="knopf gefahr" data-a="loeschen">Alle Daten löschen</button></div>
    ${!istInstalliert() ? `<div class="glas karte hoch" style="--v:3"><b>Installieren</b>${installSchritte()}</div>` : ''}
    <details class="glas karte hoch" style="--v:4"><summary><b>Logbuch</b></summary>
      <ul class="logliste">${logbuch.map(l => `<li class="${l.f ? 'f' : ''}"><span class="zeit">${new Date(l.t).toLocaleString('de-DE', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}</span>${esc(l.text)}</li>`).join('') || '<li class="dim">Noch leer.</li>'}</ul>
      <button class="knopf" data-a="logkopie">Logbuch kopieren</button></details>
    <details class="glas karte hoch" style="--v:5"><summary><b>Quellen und Lizenzen</b></summary>
      <ul class="logliste">
        <li>Wiederholungsplanung: <b>ts-fsrs 5.4.2</b> (FSRS-6), MIT-Lizenz, open-spaced-repetition. Lizenztext in <span lang="en">vendor/ts-fsrs.LICENSE.txt</span>.</li>
        <li>Wörter, Beispielsätze, Dialoge und Einstufungsaufgaben: selbst geschrieben für Mundwerk. Keine Oxford- oder EVP-Listen.</li>
        <li>Wortschatz-Blitz: Prinzip Ja/Nein mit erfundenen Wörtern (wie LexTALE), eigene Wörter. Häufigkeitsbänder nach eigener Einschätzung.</li>
        <li>Stimme: „Alice“ (britisch), erzeugt mit Kokoro-82M, Apache-2.0-Lizenz.</li>
        <li>Optional: Whisper tiny.en über transformers.js (Apache 2.0 / MIT), wird erst auf Wunsch aus dem Netz geladen.</li>
        <li>Keine Werbung, kein Konto, keine Datenweitergabe.</li></ul></details>
    <div class="glas karte hoch" style="--v:6"><div class="zeile"><b>Mundwerk</b><span class="version">${VERSION}</span></div>
      <ul class="logliste">${VERSIONEN.map(([v, d, t]) => `<li><span class="zeit">${v} · ${d}</span>${t}</li>`).join('')}</ul></div>`;

  $$('[data-profil]', el).forEach(b => b.onclick = async () => { await profilLaden(b.dataset.profil); toast('Profil gewechselt'); neu(); });
  $('[data-f=profil]', el).onsubmit = async ev => {
    ev.preventDefault();
    const name = $('input', ev.target).value.trim();
    if (!name) return;
    const { profilAnlegen } = await import('./zustand.js');
    await profilAnlegen(name); toast('Profil angelegt'); neu('heute');
  };
  $$('[data-g]', el).forEach(g => g.onclick = async ev => {
    const b = ev.target.closest('button'); if (!b) return;
    const k = g.dataset.g, roh = b.dataset.w;
    $$('button', g).forEach(x => { x.classList.toggle('an', x === b); x.setAttribute('aria-checked', x === b); });
    haptik(8);
    if (k === 'bewegung') bewegungSetzen(roh);
    else { p[k] = k === 'ton' ? roh === 'true' : Number(roh); await profilSpeichern(); }
  });
  $('[data-a=export]', el).onclick = sicherungSchreiben;
  const datei = $('[data-a=datei]', el), frage = $('.bestaetigen', el);
  const bestaetige = (text, knopf, tun) => {
    frage.hidden = false;
    frage.innerHTML = `<p>${text}</p><div class="reihe"><button class="knopf" data-a="nein">Abbrechen</button><button class="knopf gefahr" data-a="ja">${knopf}</button></div>`;
    $('[data-a=nein]', frage).onclick = () => { frage.hidden = true; };
    $('[data-a=ja]', frage).onclick = tun;
    frage.scrollIntoView({ block: 'center', behavior: ruhig() ? 'auto' : 'smooth' });
  };
  $('[data-a=import]', el).onclick = () => datei.click();
  datei.onchange = async () => {
    const f = datei.files[0]; datei.value = '';
    if (!f) return;
    let paket;
    try { paket = JSON.parse(await f.text()); db.migriere(paket); }
    catch (e) { db.log('Import abgelehnt: ' + e.message, true); toast(e instanceof SyntaxError ? 'Die Datei ist keine gültige Sicherung.' : e.message, 4000); return; }
    const namen = (paket.daten.profile || []).map(x => x.name).join(', ');
    bestaetige(`Sicherung vom ${new Date(paket.erstellt).toLocaleDateString('de-DE')} (Profile: ${esc(namen)}) einspielen? Der jetzige Stand auf diesem Gerät wird ersetzt.`, 'Ersetzen', async () => {
      try { await db.importiere(paket); await profilLaden(); await db.log('Sicherung importiert'); toast('Wiederhergestellt'); neu('heute'); }
      catch (e) { db.log('Import: ' + e.message, true); toast(e.message, 4000); }
    });
  };
  $('[data-a=loeschen]', el).onclick = () => bestaetige('Wirklich <b>alle</b> Profile, Karten und Ergebnisse auf diesem Gerät löschen? Das lässt sich nur mit einer Sicherungsdatei rückgängig machen.', 'Endgültig löschen', async () => {
    await db.allesLoeschen(); await profilLaden(); neu('heute');
  });
  $('[data-a=logkopie]', el).onclick = async () => {
    try { await navigator.clipboard.writeText(logbuch.map(l => new Date(l.t).toISOString() + ' ' + l.text).join('\n')); toast('Kopiert'); } catch { toast('Kopieren nicht erlaubt'); }
  };
}
