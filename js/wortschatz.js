/* Teil A: Ablauf und Wertung des Wortschatz-Blitzes. Reine Funktionen. */
import { BAENDER, PSEUDO, RESERVE_WOERTER, RESERVE_PSEUDO } from '../data/vokabeltest.js';

export function mischen(a, zufall = Math.random) {
  const x = [...a];
  for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(zufall() * (i + 1)); [x[i], x[j]] = [x[j], x[i]]; }
  return x;
}

/* Blöcke aufsteigend je Band, darin Wörter und Pseudowörter gemischt (3/2 abwechselnd = 20) */
export function ablaufErzeugen() {
  const pseudo = mischen(PSEUDO);
  let p = 0;
  return BAENDER.flatMap((band, b) => {
    const k = b % 2 === 0 ? 3 : 2;
    const block = band.woerter.map(w => ({ w, b })).concat(pseudo.slice(p, p += k).map(w => ({ w, b, pseudo: true })));
    return mischen(block);
  });
}
export function reserveAblauf() {
  return mischen(RESERVE_WOERTER.map(([w, b]) => ({ w, b, zusatz: true })).concat(RESERVE_PSEUDO.map(w => ({ w, b: 0, pseudo: true, zusatz: true }))));
}

/* Zwei Bänder in Folge unter 20 % Treffer → höhere Bänder entfallen */
export function abbrechenNach(antworten, band) {
  if (band < 1) return false;
  const quote = b => { const a = antworten.filter(x => x.b === b && !x.pseudo && !x.zusatz); return a.length ? a.filter(x => x.ja).length / a.length : 1; };
  return quote(band) < 0.2 && quote(band - 1) < 0.2;
}

export const fehlalarm = antworten => {
  const p = antworten.filter(a => a.pseudo);
  return p.length ? p.filter(a => a.ja).length / p.length : 0;
};

export function werte(antworten) {
  const f = fehlalarm(antworten);
  let summe = 0, varianz = 0;
  const baender = BAENDER.map((band, b) => {
    const w = antworten.filter(a => a.b === b && !a.pseudo);
    if (!w.length) return { anteil: 0, n: 0 };
    const h = w.filter(a => a.ja).length / w.length;
    const anteil = f >= 1 ? 0 : Math.max(0, (h - f) / (1 - f));
    const glatt = (w.filter(a => a.ja).length + 0.5) / (w.length + 1);
    summe += band.groesse * anteil;
    varianz += band.groesse ** 2 * glatt * (1 - glatt) / w.length / Math.max(0.25, (1 - f) ** 2);
    return { anteil, n: w.length };
  });
  const sd = Math.sqrt(varianz);
  const rund = x => Math.round(x / 100) * 100;
  return {
    schaetzung: rund(summe), unten: Math.max(0, rund(summe - 1.28 * sd)), oben: Math.min(10000, rund(summe + 1.28 * sd)),
    fehlalarm: f, unsicher: f > 0.3, baender
  };
}
