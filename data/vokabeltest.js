/* Teil A: Wortschatz-Blitz. Eigene Auswahl nach dem LexTALE-Prinzip (Ja/Nein mit Pseudowörtern),
   nicht die LexTALE-Liste. Die Häufigkeitsbänder sind nach eigener Einschätzung gebildet (unbestätigt).
   Deutsch-englische Verwandte (hand, winter …) sind bewusst gemieden. */
export const BAENDER = [
  { groesse: 500, woerter: ['because', 'child', 'buy', 'always', 'road'] },
  { groesse: 500, woerter: ['quiet', 'borrow', 'journey', 'heavy', 'choose'] },
  { groesse: 1000, woerter: ['receipt', 'shelf', 'improve', 'crowd', 'though'] },
  { groesse: 1000, woerter: ['harvest', 'reluctant', 'sleeve', 'pretend', 'wealthy'] },
  { groesse: 1000, woerter: ['drought', 'thorough', 'bruise', 'envy', 'shallow'] },
  { groesse: 1000, woerter: ['dwindle', 'kerb', 'frugal', 'nuisance', 'sprain'] },
  { groesse: 2000, woerter: ['gullible', 'lanyard', 'meander', 'tarnish', 'ledger'] },
  { groesse: 3000, woerter: ['obfuscate', 'gossamer', 'truculent', 'sluice', 'quagmire'] }
];
/* Erfundene Wörter (gegen /usr/share/dict/words geprüft) */
export const PSEUDO = ['clunder', 'crennick', 'dastle', 'flimmet', 'gorrow', 'prandle', 'mivious', 'plinter', 'sproudly', 'tembrish',
  'vellock', 'wrimple', 'chorbit', 'fendulous', 'brastion', 'lorpid', 'snithery', 'quarvel', 'dremmage', 'oxterly'];
/* Reserve für den zweiten Durchgang bei vielen Fehlalarmen */
export const RESERVE_WOERTER = [['enough', 0], ['kitchen', 0], ['lend', 1], ['ceiling', 2], ['rubbish', 2], ['wrist', 3], ['vague', 4], ['soothe', 5]];
export const RESERVE_PSEUDO = ['plaudge', 'strennel', 'morvate', 'cluttish', 'brindlow', 'fosity', 'glaindle', 'twesper'];
