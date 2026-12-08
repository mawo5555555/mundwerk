/* Start, Navigation, Willkommen, Service Worker. */
import { $, $$, esc, wechsle, toast, bewegungSetzen, haptik, audioCtx } from './ui.js';
import * as db from './db.js';
import { Z, VERSION, profilLaden, profilAnlegen } from './zustand.js';
import * as seiten from './seiten.js';
import * as einstufung from './einstufung.js';

const REITER = ['heute', 'pfad', 'ueben', 'fortschritt', 'mehr'];
const TITEL = { heute: 'Heute', pfad: 'Pfad', ueben: 'Üben', fortschritt: 'Fortschritt', mehr: 'Mehr' };
let aktiv = 'heute';

function zeigerSetzen() {
  const b = $('#leiste button.an'), z = $('#zeiger');
  if (!b || !b.offsetWidth) return;
  z.style.left = b.offsetLeft + 'px'; z.style.width = b.offsetWidth + 'px';
}

let lauf = 0;
async function zeichne(name = aktiv, richtung) {
  if (!Z.profil) return willkommen();
  const meiner = ++lauf;
  const neu = name !== aktiv;
  richtung ||= REITER.indexOf(name) >= REITER.indexOf(aktiv) ? 'vor' : 'zurueck';
  // Erst unsichtbar aufbauen, dann in einem Rutsch einsetzen
  const innen = document.createElement('div'); innen.className = 'innen';
  await seiten[name](innen);
  if (meiner !== lauf) return;
  const setzen = () => {
    aktiv = name;
    $('#willkommen').hidden = true; $('#leiste').hidden = false;
    $$('#leiste button').forEach(x => { const an = x.dataset.seite === name; x.classList.toggle('an', an); an ? x.setAttribute('aria-current', 'page') : x.removeAttribute('aria-current'); });
    const s = $('#s-' + name);
    // Nicht sichtbare Reiter leeren, damit keine veralteten Inhalte stehen bleiben
    $$('.seite').forEach(x => { x.classList.toggle('an', x === s); if (x !== s) x.replaceChildren(); });
    s.replaceChildren(innen);
    if (neu) s.scrollTop = 0;
    $('#titel').textContent = TITEL[name];
    zeigerSetzen();
  };
  if (neu) await wechsle(setzen, richtung); else setzen();
}
seiten.setzeNeuzeichnen(name => zeichne(name || aktiv));

function willkommen() {
  const w = $('#willkommen');
  w.hidden = false; $('#leiste').hidden = true; $$('.seite').forEach(x => { x.classList.remove('an'); if (x !== w) x.replaceChildren(); });
  aktiv = 'heute';
  $('#titel').textContent = '';
  w.innerHTML = `<div class="innen">
    <div class="logo-buehne hoch"><span class="logo-ring"></span><span class="logo-ring r2"></span><img src="icon-192.png" alt="" width="112" height="112"></div>
    <h1 class="gruss mitte hoch" style="--v:1">Willkommen bei <span>Mundwerk</span></h1>
    <p class="dim mitte hoch" style="--v:2">Englisch in 10 Minuten am Tag: ehrlich einstufen, gezielt wiederholen, laut sprechen.</p>
    ${seiten.istInstalliert() ? '' : `<div class="glas karte hoch" style="--v:3"><b>Am besten als App</b>${seiten.installSchritte()}<p class="dim klein">Erst installieren, dann Profil anlegen – die installierte App hat ihren eigenen Speicher.</p></div>`}
    <form class="glas karte hoch" style="--v:4"><b>Dein Profil</b>
      <div class="eingabe"><input id="pname" type="text" placeholder="Dein Vorname" maxlength="30" autocomplete="given-name" aria-label="Dein Vorname" required>
      <button class="knopf haupt">Anlegen</button></div></form></div>`;
  $('form', w).onsubmit = async ev => {
    ev.preventDefault();
    const name = $('#pname').value.trim(), knopf = $('button', ev.target);
    if (!name || knopf.disabled) return;
    knopf.disabled = true;
    haptik(); audioCtx(); $('#pname').blur();
    await profilAnlegen(name);
    dauerhaft();
    await zeichne('heute');
    einstufung.starte(() => zeichne('heute'));
  };
}

async function dauerhaft() {
  try {
    if (navigator.storage?.persist && !await navigator.storage.persisted()) db.log('Dauerhafter Speicher: ' + (await navigator.storage.persist() ? 'zugesichert' : 'nicht zugesichert'));
  } catch (e) { db.log('persist(): ' + e.message, true); }
}

function netzStatus() { $('#netz').classList.toggle('aus', !navigator.onLine); $('#netz span').textContent = navigator.onLine ? 'online' : 'offline'; }

async function start() {
  bewegungSetzen();
  $('#version').textContent = VERSION;
  netzStatus(); addEventListener('online', netzStatus); addEventListener('offline', netzStatus);
  addEventListener('resize', zeigerSetzen);
  addEventListener('error', e => db.log('Fehler: ' + e.message, true));
  addEventListener('unhandledrejection', e => db.log('Fehler: ' + (e.reason?.message || e.reason), true));
  $$('#leiste button').forEach(b => b.onclick = () => { haptik(8); zeichne(b.dataset.seite); });
  if ('serviceWorker' in navigator) {
    const hatte = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.register('sw.js').catch(e => db.log('Service Worker: ' + e.message, true));
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (hatte) toast('Neue Version geladen – beim nächsten Öffnen aktiv.', 4000); });
  }
  try {
    await profilLaden();
    if (Z.profil) dauerhaft();
    await zeichne('heute');
    db.log(`Start · ${seiten.istInstalliert() ? 'installiert' : 'Browser'} · ${VERSION}`);
  } catch (e) {
    console.error(e);
    $('#willkommen').hidden = false;
    $('#willkommen').innerHTML = `<div class="innen"><div class="glas karte"><b>Speicher nicht erreichbar</b><p class="dim">${esc(e.message || String(e))}. Privates Surfen ausschalten und neu laden.</p></div></div>`;
  }
  document.body.classList.add('bereit');
}
start();
