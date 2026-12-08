/* Dünne Hülle um ts-fsrs 5.4.2 (FSRS-6, MIT). Karten werden JSON-tauglich gespeichert (Zeiten als Zahl). */
import { fsrs, createEmptyCard, Rating, State } from '../vendor/ts-fsrs.mjs';

export { Rating };
const planer = new Map();
function f(ziel) {
  if (!planer.has(ziel)) planer.set(ziel, fsrs({ request_retention: ziel, enable_short_term: false, enable_fuzz: false, maximum_interval: 365 }));
  return planer.get(ziel);
}
const lesen = k => ({ ...k, due: new Date(k.due), last_review: k.last_review ? new Date(k.last_review) : undefined });
const schreiben = c => ({ ...c, due: c.due.getTime(), last_review: c.last_review ? c.last_review.getTime() : null });

export const neueKarte = (jetzt = Date.now()) => schreiben(createEmptyCard(new Date(jetzt)));

export function bewerte(karte, note, jetzt = Date.now(), ziel = 0.9) {
  return schreiben(f(ziel).next(lesen(karte), new Date(jetzt), note).card);
}

export function abrufbarkeit(karte, jetzt = Date.now(), ziel = 0.9) {
  if (!karte.reps || karte.state === State.New) return 0;
  return f(ziel).get_retrievability(lesen(karte), new Date(jetzt), false);
}

/* Als „bekannt“ eingestufte Karte: Kontrolle erst nach 14–30 Tagen, nicht für Parameter-Optimierung */
export function eingestufteKarte(tage, jetzt = Date.now()) {
  return {
    ...neueKarte(jetzt), state: State.Review, reps: 1, stability: tage, difficulty: 4,
    scheduled_days: tage, last_review: jetzt, due: jetzt + tage * 864e5
  };
}

/* Fällig = Termin vor dem Ende des heutigen Tages */
export function tagesEnde(jetzt = Date.now()) { const d = new Date(jetzt); d.setHours(23, 59, 59, 999); return d.getTime(); }
export const faellig = (karte, jetzt = Date.now()) => karte.due <= tagesEnde(jetzt);
