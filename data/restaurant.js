/* Szenario „Im Restaurant“ – Mini-Dialoge, Sprechsätze, Übungen. Alles selbst geschrieben. */

export const DIALOGE = [
  { titel: 'Ankommen', zeilen: [
    ['Waiter', 'Good evening. Do you have a booking?', 'Guten Abend. Haben Sie reserviert?'],
    ['You', 'Yes, a table for two. The name is Weber.', 'Ja, ein Tisch für zwei. Auf den Namen Weber.'],
    ['Waiter', 'Lovely. This way, please. Here is the menu.', 'Sehr schön. Hier entlang, bitte. Hier ist die Speisekarte.'],
    ['You', 'Thank you very much.', 'Vielen Dank.']] },
  { titel: 'Bestellen', zeilen: [
    ['Waiter', 'Are you ready to order?', 'Möchten Sie schon bestellen?'],
    ['You', 'Yes. I’d like the soup as a starter, please.', 'Ja. Als Vorspeise hätte ich gern die Suppe.'],
    ['Waiter', 'And for your main course?', 'Und als Hauptgericht?'],
    ['You', 'The chicken with vegetables, please.', 'Das Hähnchen mit Gemüse, bitte.']] },
  { titel: 'Nachfragen', zeilen: [
    ['You', 'Excuse me, what can you recommend?', 'Entschuldigung, was können Sie empfehlen?'],
    ['Waiter', 'The fish and chips are very popular.', 'Fish and Chips sind sehr beliebt.'],
    ['You', 'Is there any pork in the sauce?', 'Ist Schweinefleisch in der Soße?'],
    ['Waiter', 'No, it’s just mushrooms and cream.', 'Nein, nur Pilze und Sahne.']] },
  { titel: 'Zahlen', zeilen: [
    ['Waiter', 'Would you like a dessert?', 'Möchten Sie einen Nachtisch?'],
    ['You', 'No, thank you. Can we have the bill, please?', 'Nein, danke. Können wir bitte die Rechnung haben?'],
    ['Waiter', 'Of course. Cash or card?', 'Natürlich. Bar oder mit Karte?'],
    ['You', 'By card, please.', 'Mit Karte, bitte.']] }
];

export const SPRECHSAETZE = [
  { id: 's01', en: 'Could I have the menu, please?', de: 'Könnte ich bitte die Speisekarte haben?', tipp: '<b>Tipp:</b> „Could I“ klingt zusammengezogen, wie <i>kʊd‿aɪ</i>. Am Ende die Stimme leicht heben, das macht es höflich.' },
  { id: 's02', en: 'I’d like a cup of tea with milk.', de: 'Ich hätte gern eine Tasse Tee mit Milch.', tipp: '<b>Tipp:</b> „with“ endet mit <i>th</i>: Zungenspitze leicht an die Zähne, nicht „wiz“ oder „wis“.' },
  { id: 's03', en: 'Is there a table for two?', de: 'Gibt es einen Tisch für zwei?', tipp: '<b>Tipp:</b> „there“ beginnt mit stimmhaftem <i>th</i> (ð), nicht „dere“.' },
  { id: 's04', en: 'Can we have the bill, please?', de: 'Können wir bitte die Rechnung haben?', tipp: '<b>Tipp:</b> Das <i>w</i> in „we“ mit runden Lippen, kein deutsches „W“.' },
  { id: 's05', en: 'I think three is enough.', de: 'Ich glaube, drei reichen.', tipp: '<b>Typisch deutsch:</b> „think“ und „three“ mit stimmlosem <i>th</i> (θ), nicht „sink“ und „sree“.' },
  { id: 's06', en: 'What can you recommend?', de: 'Was können Sie empfehlen?', tipp: '<b>Tipp:</b> Betonung auf der letzten Silbe: recom<b>MEND</b>. Die Frage fällt am Ende.' },
  { id: 's07', en: 'I’m allergic to nuts.', de: 'Ich bin gegen Nüsse allergisch.', tipp: '<b>Tipp:</b> al<b>LER</b>gic – betont wird die Mitte, das g klingt wie „dsch“.' },
  { id: 's08', en: 'Could we sit by the window?', de: 'Könnten wir am Fenster sitzen?', tipp: '<b>Tipp:</b> „window“ mit rundem <i>w</i> vorn; hinten kein „f“.' },
  { id: 's09', en: 'The food was delicious, thank you.', de: 'Das Essen war köstlich, danke.', tipp: '<b>Tipp:</b> „food“ endet weich mit <i>d</i>, nicht „foot“ (Auslaut nicht verhärten).' },
  { id: 's10', en: 'Can I pay by card?', de: 'Kann ich mit Karte zahlen?', tipp: '<b>Tipp:</b> „card“ mit langem a und deutlichem <i>d</i> – nicht „cart“.' },
  { id: 's11', en: 'We have a booking for seven o’clock.', de: 'Wir haben für sieben Uhr reserviert.', tipp: '<b>Tipp:</b> „have a“ verbinden: <i>hæv‿ə</i>. Das v bleibt weich.' },
  { id: 's12', en: 'Same again, please.', de: 'Bitte noch einmal dasselbe.', tipp: '<b>Tipp:</b> „Same“ und „again“ fließen zusammen; Betonung auf a<b>GAIN</b>.' }
];

/* Typische Fallen beim Essengehen: Satz-Auswahl (erste Antwort ist richtig) */
export const FALLEN = [
  { de: 'Ich bekomme das Steak.', opt: ['I’ll have the steak.', 'I become the steak.'], erkl: '„become“ heißt <b>werden</b>. „Ich bekomme“ ist beim Bestellen „I’ll have“.' },
  { de: 'Die Speisekarte, bitte.', opt: ['The menu, please.', 'The card, please.'], erkl: '„card“ ist eine Karte aus Pappe oder zum Zahlen. Die Speisekarte ist „the menu“.' },
  { de: 'Ich möchte bezahlen.', opt: ['I’d like to pay.', 'I will pay now, please give.'], erkl: 'Höflich bittet man mit „I’d like to …“. „I will“ klingt wie eine Ankündigung, nicht wie ein Wunsch.' },
  { de: 'Wir sind seit 19 Uhr hier.', opt: ['We’ve been here since seven.', 'We are here since seven.'], erkl: 'Etwas begann früher und dauert noch an: <b>Present Perfect</b> + „since“.' },
  { de: 'Ich nehme eine Tasse Kaffee.', opt: ['I’ll have a cup of coffee.', 'I take a cup coffee.'], erkl: 'Beim Bestellen „I’ll have“; zwischen Gefäß und Inhalt steht <b>of</b>.' },
  { de: 'Haben Sie auch etwas ohne Fleisch?', opt: ['Do you have anything without meat?', 'Have you also something without meat?'], erkl: 'In Fragen meist „anything“, und die Frage bildet man mit „Do you have …?“.' },
  { de: 'Das Essen schmeckt sehr gut.', opt: ['The food tastes very good.', 'The food tastes very well.'], erkl: 'Nach „taste“ steht ein Eigenschaftswort: <b>good</b>, nicht „well“.' },
  { de: 'Ich möchte etwas Brot.', opt: ['I’d like some bread.', 'I’d like a bread.'], erkl: '„bread“ ist nicht zählbar: „some bread“ oder „a slice of bread“.' }
];

/* Dialog-Rollenspiel: passende Antwort wählen (erste ist richtig) */
export const ANTWORTEN = [
  { frage: 'Are you ready to order?', opt: ['Yes, I’d like the fish, please.', 'Yes, I’m ready since.', 'No, thank you for the bill.'], erkl: 'Auf „Bist du so weit?“ folgt die Bestellung mit „I’d like …“.' },
  { frage: 'Do you have a booking?', opt: ['Yes, for two at seven.', 'Yes, I like books.', 'No, I’m not hungry.'], erkl: '„booking“ ist die Reservierung.' },
  { frage: 'How is your meal?', opt: ['It’s delicious, thank you.', 'I’m fine, and you?', 'It’s seven o’clock.'], erkl: 'Gefragt wird nach dem Essen, nicht nach dir.' },
  { frage: 'Still or sparkling?', opt: ['Sparkling, please.', 'Yes, I’m still here.', 'Medium, please.'], erkl: 'Gemeint ist Wasser: still oder mit Kohlensäure.' },
  { frage: 'Cash or card?', opt: ['By card, please.', 'The menu, please.', 'Two, please.'], erkl: 'Gefragt ist die Zahlungsart.' },
  { frage: 'Anything else?', opt: ['No, that’s all, thanks.', 'Yes, it’s something.', 'No, I don’t else.'], erkl: '„That’s all“ = Das ist alles.' }
];
