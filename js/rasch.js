/* Rasch-Modell (1PL) mit EAP-Schätzung. Reine Funktionen, auch unter Node testbar. */
export const GITTER = Array.from({ length: 201 }, (_, i) => -6 + i * 0.05);
export const REGELN = { seZiel: 0.40, min: 12, max: 25, zeitMs: 6 * 60 * 1000, priorSd: 1.2 };

export const pRichtig = (theta, b) => 1 / (1 + Math.exp(b - theta));
export const information = (theta, b) => { const p = pRichtig(theta, b); return p * (1 - p); };

/* antworten: [{b, ok}] → {theta, se} */
export function schaetze(antworten, priorMittel = -1.8, priorSd = REGELN.priorSd) {
  let summe = 0, m = 0, q = 0, max = -Infinity;
  const logw = GITTER.map(t => {
    let l = -0.5 * ((t - priorMittel) / priorSd) ** 2;
    for (const a of antworten) { const p = pRichtig(t, a.b); l += Math.log(a.ok ? p : 1 - p); }
    if (l > max) max = l;
    return l;
  });
  GITTER.forEach((t, i) => { const w = Math.exp(logw[i] - max); summe += w; m += w * t; q += w * t * t; });
  m /= summe;
  return { theta: m, se: Math.sqrt(Math.max(0, q / summe - m * m)) };
}

export function fertig(n, se, dauerMs) {
  if (n >= REGELN.max) return 'max';
  if (n < REGELN.min) return null;
  if (se <= REGELN.seZiel) return 'genau';
  if (dauerMs >= REGELN.zeitMs) return 'zeit';
  return null;
}

/* Höchste Information, zufällig aus den 5 besten, abwechselnd Grammatik/Lesen,
   jede dritte Aufgabe aus dem Fehleratlas. */
export function waehleNaechste(items, benutzt, theta, zufall = Math.random) {
  const n = benutzt.size;
  let kandidaten = items.filter(i => !benutzt.has(i.id));
  const wunsch = (n % 3 === 2) ? kandidaten.filter(i => i.f) : kandidaten.filter(i => i.art === (n % 2 === 0 ? 'g' : 'l'));
  if (wunsch.length) kandidaten = wunsch;
  const beste = kandidaten.map(i => ({ i, info: information(theta, i.b) })).sort((a, b) => b.info - a.info).slice(0, 5);
  return beste.length ? beste[Math.floor(zufall() * beste.length)].i : null;
}

/* Anzeige in halben Stufen */
export const HALBSTUFEN = [
  ['A1', -Infinity], ['A1+', -2.7], ['A2', -2.1], ['A2+', -1.5], ['B1', -0.9], ['B1+', -0.3], ['B2', 0.3], ['B2+', 0.9]
];
export function halbstufe(theta) {
  let name = 'A1';
  for (const [s, ab] of HALBSTUFEN) if (theta >= ab) name = s;
  return name;
}
/* 80-%-Band */
export function band(theta, se) {
  const u = theta - 1.28 * se, o = theta + 1.28 * se;
  return { unten: halbstufe(u), oben: halbstufe(o), u, o };
}
