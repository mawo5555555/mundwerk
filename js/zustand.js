/* Gemeinsamer Zustand: aktives Profil, Karten, Kennzahlen. */
import * as db from './db.js';
import { neueKarte, bewerte, abrufbarkeit, faellig, tagesEnde, eingestufteKarte, Rating } from './fsrs.js';
import { WOERTER } from '../data/woerter.js';
import { SPRECHSAETZE } from '../data/restaurant.js';

export const VERSION = 'v0.2.0';
export const Z = { profil: null, karten: new Map() };
export const wort = new Map(WOERTER.map(w => [w.id, w]));
export const satz = new Map(SPRECHSAETZE.map(s => [s.id, s]));
export const inhalt = kid => wort.get(kid) || satz.get(kid);

export async function profilLaden(id) {
  const liste = await db.alle('profile');
  const wunsch = id || await db.einstellung('aktivesProfil');
  Z.profil = liste.find(p => p.id === wunsch) || liste[0] || null;
  Z.karten = new Map();
  if (Z.profil) {
    await db.merke('aktivesProfil', Z.profil.id);
    for (const k of await db.alle('karten', Z.profil.id)) Z.karten.set(k.kid, k);
  }
  return Z.profil;
}
export async function profilAnlegen(name) {
  const p = { id: 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), name: name.trim().slice(0, 30) || 'Ich', erstellt: Date.now(), minuten: 10, wochenziel: 5, behalten: 0.9, ton: true };
  await db.setze('profile', p);
  await profilLaden(p.id);
  db.log('Profil angelegt');
  return p;
}
export const profilSpeichern = () => db.setze('profile', Z.profil);

export async function karteBewerten(kid, note, art) {
  const jetzt = Date.now(), alt = Z.karten.get(kid);
  const basis = alt ? alt.karte : neueKarte(jetzt);
  const r = alt ? abrufbarkeit(basis, jetzt) : null;
  const k = { key: Z.profil.id + ':' + kid, pid: Z.profil.id, kid, karte: bewerte(basis, note, jetzt, Z.profil.behalten), eingestuft: alt?.eingestuft || false };
  Z.karten.set(kid, k);
  await db.setze('karten', k);
  await db.dazu('protokoll', { pid: Z.profil.id, kid, t: jetzt, note, r, art, eingestuft: k.eingestuft });
}

export async function alsBekanntEinstufen(kid, tage) {
  if (Z.karten.has(kid)) return false;
  const k = { key: Z.profil.id + ':' + kid, pid: Z.profil.id, kid, karte: eingestufteKarte(tage), eingestuft: true };
  Z.karten.set(kid, k);
  await db.setze('karten', k);
  return true;
}

export const faelligeKarten = (jetzt = Date.now()) => [...Z.karten.values()]
  .filter(k => inhalt(k.kid) && faellig(k.karte, jetzt))
  .sort((a, b) => abrufbarkeit(a.karte, jetzt) - abrufbarkeit(b.karte, jetzt));
export function faelligBisSonntag(jetzt = Date.now()) {
  const d = new Date(tagesEnde(jetzt)); d.setDate(d.getDate() + (7 - d.getDay()) % 7);
  return [...Z.karten.values()].filter(k => inhalt(k.kid) && k.karte.due <= d.getTime()).length;
}

/* Neue Wörter: Restaurant zuerst, dann Alltag – in kleinen Häppchen aus verschiedenen Gruppen */
export function neueWoerter(n) {
  const offen = WOERTER.filter(w => !Z.karten.has(w.id));
  const rest = offen.filter(w => w.gruppe === 'restaurant'), andere = offen.filter(w => w.gruppe !== 'restaurant');
  const je = new Map();
  andere.forEach(w => { if (!je.has(w.gruppe)) je.set(w.gruppe, []); je.get(w.gruppe).push(w); });
  const gemischt = [];
  while ([...je.values()].some(l => l.length)) for (const l of je.values()) if (l.length) gemischt.push(l.shift());
  return rest.concat(gemischt).slice(0, n);
}

/* ---------- Tage und Wochen ---------- */
export const tag = (t = Date.now()) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
export const montag = (t = Date.now()) => { const d = new Date(t); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return d; };
export function wochenStand(einheiten, ziel) {
  const tage = new Set(einheiten.map(e => tag(e.t)));
  const woche = start => Array.from({ length: 7 }, (_, i) => { const d = new Date(start); d.setDate(d.getDate() + i); return tage.has(tag(d)); });
  const diese = woche(montag());
  let serie = diese.filter(Boolean).length >= ziel ? 1 : 0;
  const m = montag();
  for (let i = 0; i < 260; i++) { m.setDate(m.getDate() - 7); if (woche(m).filter(Boolean).length >= ziel) serie++; else break; }
  return { diese, anzahl: diese.filter(Boolean).length, serie };
}
export { Rating };
