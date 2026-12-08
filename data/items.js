/* 120 Einstufungsaufgaben, selbst geschrieben (je 30 für A1, A2, B1, B2; je 18 Grammatik/Satzbau, 12 Lesen).
   g(Versatz, Satz, [RICHTIG, falsch, falsch, falsch], Fehleratlas-Schlüssel?)
   l(Versatz, Text, Frage, [RICHTIG, falsch, falsch, falsch])
   Versatz = Feinverschiebung der Startschwierigkeit in Logit um den Stufenwert. */
export const BASIS = { A1: -3.0, A2: -1.8, B1: -0.6, B2: 0.6 };

export const ATLAS = {
  ssv: ['Wortstellung', 'Im Englischen bleibt die Reihenfolge Subjekt – Verb – Objekt, auch nach „Yesterday“ oder in Nebensätzen.'],
  do: ['Fragen und Verneinung mit do', 'Fragen und Verneinungen brauchen meist do/does/did: „Do you know?“, nicht „Know you?“.'],
  s3: ['Das s bei he/she/it', 'In der einfachen Gegenwart bekommt he/she/it ein -s: „she works“.'],
  artikel: ['a, an, the – oder nichts', 'Berufe brauchen „a/an“; allgemeine Aussagen oft keinen Artikel: „Life is short.“'],
  zaehlbar: ['Zählbar oder nicht', '„information, advice, furniture“ haben keine Mehrzahl und kein „a“.'],
  since: ['since und for', '„since“ nennt den Startpunkt, „for“ die Dauer – und beide meist mit Present Perfect.'],
  pperfect: ['Present Perfect oder Simple Past', 'Mit abgeschlossener Zeitangabe (yesterday, in 2020) steht Simple Past, nicht Present Perfect.'],
  become: ['bekommen ist nicht become', '„become“ = werden. „bekommen“ = get.'],
  falsch: ['Falsche Freunde', 'Wörter wie „actually, sensible, eventually, chef“ bedeuten etwas anderes, als sie klingen.'],
  if: ['if-Sätze', 'Im if-Satz steht kein „will“ und kein „would“: „If it rains, we’ll stay.“'],
  verlauf: ['Verlaufsform', 'Was gerade passiert, steht mit be + -ing; Gewohnheiten in der einfachen Form.'],
  praep: ['Präpositionen', 'Präpositionen lassen sich selten wörtlich übersetzen: „interested in“, „good at“, „wait for“.'],
  gerund: ['-ing oder to', 'Nach manchen Verben steht -ing (enjoy doing), nach anderen to (decide to do).'],
  must: ['must not ≠ muss nicht', '„mustn’t“ = nicht dürfen. „nicht müssen“ = don’t have to / needn’t.']
};

const L = [];
let stufe = 'A1', nr = 0;
const g = (d, satz, opt, f) => L.push({ id: stufe + '-' + String(++nr).padStart(2, '0'), stufe, art: 'g', b: BASIS[stufe] + d, text: satz, opt, f });
const l = (d, text, frage, opt) => L.push({ id: stufe + '-' + String(++nr).padStart(2, '0'), stufe, art: 'l', b: BASIS[stufe] + d, text, frage, opt });

/* ---------------- A1 ---------------- */
g(-.5, 'My name ___ Anna.', ['is', 'are', 'am', 'be']);
g(-.4, 'I ___ from Germany.', ['am', 'is', 'are', 'be']);
g(-.3, 'They ___ two children.', ['have', 'has', 'is', 'are']);
g(-.3, 'This is my brother. ___ name is Tom.', ['His', 'Her', 'He', 'Its']);
g(-.2, 'There ___ three chairs in the room.', ['are', 'is', 'be', 'am']);
g(0, 'She ___ in a bank.', ['works', 'work', 'working', 'to work'], 's3');
g(.1, '___ you like coffee?', ['Do', 'Does', 'Are', 'Is'], 'do');
g(.1, 'He ___ like fish.', ['doesn’t', 'don’t', 'isn’t', 'not'], 'do');
g(.2, 'Where ___ your sister live?', ['does', 'do', 'is', 'has'], 'do');
g(0, 'I’d like ___ apple, please.', ['an', 'a', 'some of', 'a few'], 'artikel');
g(.3, 'My father is ___ teacher.', ['a', '(kein Wort)', 'an', 'one'], 'artikel');
g(0, 'The keys are ___ the table.', ['on', 'into', 'to', 'of'], 'praep');
g(.2, 'We get up ___ seven o’clock.', ['at', 'on', 'in', 'by the'], 'praep');
g(.3, 'Can you ___?', ['swim', 'to swim', 'swimming', 'swims']);
g(.2, 'Welcher Satz ist richtig?', ['I play football on Sundays.', 'I on Sundays play football.', 'I play on Sundays football.', 'Play I football on Sundays.'], 'ssv');
g(.3, 'Welche Frage ist richtig?', ['Where do you live?', 'Where live you?', 'Where you live?', 'Where does you live?'], 'do');
g(.4, 'Look! The baby ___.', ['is sleeping', 'sleeps', 'sleep', 'is sleep'], 'verlauf');
g(.5, 'There isn’t ___ milk in the fridge.', ['any', 'a', 'many', 'no']);
l(-.5, 'The shop is open from 9 to 5. It is closed on Sunday.', 'Wann kann man dort nicht einkaufen?', ['am Sonntag', 'um 10 Uhr am Montag', 'am Freitagnachmittag', 'um 4 Uhr am Dienstag']);
l(-.4, 'Hi Ben, I am at the station. Please come and get me. Lisa', 'Was soll Ben tun?', ['Lisa am Bahnhof abholen', 'mit dem Zug wegfahren', 'Lisa eine Fahrkarte schicken', 'zu Hause auf Lisa warten']);
l(-.3, 'NO DOGS IN THE PLAYGROUND', 'Was bedeutet das Schild?', ['Hunde dürfen nicht auf den Spielplatz.', 'Auf dem Spielplatz gibt es keine Kinder.', 'Hunde dürfen hier spielen.', 'Der Spielplatz ist geschlossen.']);
l(-.2, 'Tom has a red car and a blue bike. He goes to work by bike.', 'Wie kommt Tom zur Arbeit?', ['mit dem Fahrrad', 'mit dem roten Auto', 'zu Fuß', 'mit dem Bus']);
l(0, 'My sister is a nurse. She works at night and sleeps in the morning.', 'Wann schläft die Schwester?', ['morgens', 'nachts', 'abends', 'gar nicht']);
l(0, 'Lunch: soup and bread £4. Sandwich £3. Tea or coffee £1.', 'Was kostet ein Sandwich mit einem Tee?', ['£4', '£3', '£5', '£7']);
l(.1, 'Dear Mum, the weather is cold but we are having fun. We swim in the pool every day. Love, Jo', 'Was macht Jo jeden Tag?', ['im Becken schwimmen', 'im Meer schwimmen', 'wegen der Kälte zu Hause bleiben', 'der Mutter schreiben']);
l(.2, 'Please take your shoes off before you come in.', 'Was soll man tun?', ['vor dem Eintreten die Schuhe ausziehen', 'beim Gehen die Schuhe anziehen', 'draußen warten', 'die Schuhe mit hineinnehmen']);
l(.2, 'The bus to the centre leaves every twenty minutes. The last one is at 11 p.m.', 'Wie oft fährt der Bus?', ['alle 20 Minuten', 'einmal in der Stunde', 'nur um 23 Uhr', '11-mal am Tag']);
l(.3, 'Sam can’t come to the party because he is ill.', 'Warum kommt Sam nicht?', ['Er ist krank.', 'Er hat keine Lust.', 'Er muss arbeiten.', 'Er ist verreist.']);
l(.3, 'Our flat is small, but it is near a big park and the shops.', 'Was stimmt?', ['Die Wohnung ist klein und liegt günstig.', 'Die Wohnung ist groß und liegt am Park.', 'Zu den Geschäften ist es weit.', 'Der Park ist klein.']);
l(.5, 'Kate usually has toast for breakfast, but today she is having eggs.', 'Was isst Kate heute zum Frühstück?', ['Eier', 'Toast', 'Toast mit Ei', 'nichts']);

/* ---------------- A2 ---------------- */
stufe = 'A2'; nr = 0;
g(-.5, 'We ___ to Scotland last summer.', ['went', 'go', 'gone', 'have go']);
g(-.3, 'My house is ___ than yours.', ['smaller', 'more small', 'smallest', 'small']);
g(-.2, 'Did you ___ the film?', ['enjoy', 'enjoyed', 'enjoying', 'to enjoy'], 'do');
g(-.2, 'How ___ money do you need?', ['much', 'many', 'long', 'few']);
g(0, 'I’m going ___ my aunt this weekend.', ['to visit', 'visit', 'visiting to', 'for visit']);
g(0, 'While I ___ dinner, the phone rang.', ['was cooking', 'cooked', 'am cooking', 'have cooked'], 'verlauf');
g(.1, 'You ___ smoke here. It’s forbidden.', ['mustn’t', 'don’t have to', 'needn’t', 'couldn’t to'], 'must');
g(.2, 'It’s Sunday, so I ___ get up early.', ['don’t have to', 'mustn’t', 'haven’t to', 'must not to'], 'must');
g(.1, 'She is very good ___ drawing.', ['at', 'in', 'on', 'to'], 'praep');
g(.1, 'Welcher Satz ist richtig?', ['Yesterday we visited a castle.', 'Yesterday visited we a castle.', 'We visited yesterday a castle.', 'Yesterday we have visited a castle.'], 'ssv');
g(.3, 'Can you give me some ___?', ['information', 'informations', 'an information', 'informationes'], 'zaehlbar');
g(.2, 'I enjoy ___ in the garden.', ['working', 'to work', 'work', 'worked'], 'gerund');
g(.4, 'Have you ever ___ to London?', ['been', 'went', 'be', 'was'], 'pperfect');
g(.3, '„Ich bekomme ein neues Fahrrad.“ – I’m ___ a new bike.', ['getting', 'becoming', 'being', 'taking over'], 'become');
g(.3, 'If it rains, we ___ at home.', ['will stay', 'stayed', 'would stayed', 'staying'], 'if');
g(.4, 'This is the ___ day of my life!', ['best', 'goodest', 'most good', 'better']);
g(.4, 'Welcher Satz ist richtig?', ['I always drink tea in the morning.', 'I drink always tea in the morning.', 'I drink tea in always the morning.', 'Always drink I tea in the morning.'], 'ssv');
g(.5, 'Would you like ___ more cake?', ['some', 'a', 'much of', 'few']);
l(-.4, 'The museum is free for children under twelve. Adults pay £8.', 'Wer muss nichts bezahlen?', ['ein zehnjähriges Kind', 'alle Erwachsenen', 'ein Vierzehnjähriger', 'niemand']);
l(-.3, 'I’m afraid I’ll be about half an hour late. Start the meal without me.', 'Was möchte die Person?', ['Die anderen sollen schon mit dem Essen anfangen.', 'Die anderen sollen eine halbe Stunde warten.', 'Das Essen soll ausfallen.', 'Jemand soll sie abholen.']);
l(-.2, 'Lost: black leather wallet near the bus stop. Please phone Mr Hill. Reward offered.', 'Was bekommt der Finder?', ['eine Belohnung', 'die Geldbörse als Geschenk', 'eine Busfahrkarte', 'nichts']);
l(0, 'The lift is out of order. Please use the stairs. We are sorry for the trouble.', 'Warum soll man die Treppe nehmen?', ['Der Aufzug ist kaputt.', 'Die Treppe ist neu.', 'Der Aufzug ist nur für Waren.', 'Es ist gesünder.']);
l(0, 'Anna used to drive to work, but now she cycles because it is cheaper and she wants to get fit.', 'Wie kommt Anna jetzt zur Arbeit?', ['mit dem Rad', 'mit dem Auto', 'zu Fuß', 'mit der Bahn']);
l(.1, 'Take one tablet twice a day after meals. Do not take more than two in 24 hours.', 'Wie nimmt man die Tabletten richtig?', ['je eine nach dem Essen, zweimal am Tag', 'zwei auf einmal vor dem Essen', 'alle zwei Stunden eine', 'bis zu vier am Tag']);
l(.2, 'We were going to have a picnic, but it started to pour, so we ate in the car instead.', 'Wo haben sie gegessen?', ['im Auto', 'auf der Wiese', 'in einem Restaurant', 'zu Hause']);
l(.2, 'Jack has never flown before, so he is a bit nervous about tomorrow.', 'Warum ist Jack nervös?', ['Er fliegt morgen zum ersten Mal.', 'Er hat morgen eine Prüfung.', 'Er ist schon einmal abgestürzt.', 'Er hat seinen Flug verpasst.']);
l(.3, 'Our shop will be closed from Monday while we paint it. We will open again on Thursday with longer opening hours.', 'Was ändert sich ab Donnerstag?', ['Der Laden hat länger geöffnet.', 'Der Laden zieht um.', 'Der Laden ist geschlossen.', 'Der Laden verkauft Farbe.']);
l(.3, 'I would have phoned you, but my battery was flat.', 'Warum hat die Person nicht angerufen?', ['Der Akku war leer.', 'Sie hatte die Nummer vergessen.', 'Sie hatte keine Zeit.', 'Das Telefon war zu Hause.']);
l(.4, 'The room has a lovely view, although it can be noisy at weekends.', 'Was ist der Nachteil des Zimmers?', ['Am Wochenende kann es laut sein.', 'Man sieht nichts aus dem Fenster.', 'Es ist nur am Wochenende frei.', 'Es ist sehr teuer.']);
l(.5, 'Parking is allowed here for up to one hour, except for residents, who may stay all day.', 'Wer darf den ganzen Tag parken?', ['Anwohner', 'alle', 'niemand', 'Besucher für eine Gebühr']);

/* ---------------- B1 ---------------- */
stufe = 'B1'; nr = 0;
g(-.4, 'I have lived here ___ 2015.', ['since', 'for', 'from', 'during'], 'since');
g(-.3, 'We have known each other ___ ten years.', ['for', 'since', 'from', 'ago'], 'since');
g(-.2, 'I ___ my keys yesterday.', ['lost', 'have lost', 'have been losing', 'am losing'], 'pperfect');
g(-.2, 'If I ___ more time, I would learn the piano.', ['had', 'would have', 'have', 'will have'], 'if');
g(0, 'The bridge ___ in 1890.', ['was built', 'built', 'has built', 'is building']);
g(0, 'She told me she ___ tired.', ['was', 'is being', 'has being', 'be']);
g(.1, 'The man ___ lives next door is a pilot.', ['who', 'which', 'whose', 'what']);
g(0, 'I’m looking forward to ___ you.', ['seeing', 'see', 'seen', 'be seeing'], 'gerund');
g(.1, 'He decided ___ the offer.', ['to accept', 'accepting', 'accept', 'for accepting'], 'gerund');
g(.2, 'I’ll call you as soon as I ___.', ['arrive', 'will arrive', 'would arrive', 'am going to arrive'], 'if');
g(.2, 'How long ___ English?', ['have you been learning', 'do you learn', 'are you learning since', 'did you been learning'], 'since');
g(.2, 'She gave me some very useful ___.', ['advice', 'advices', 'an advice', 'advise'], 'zaehlbar');
g(.3, '___ are often more careful than drivers think.', ['Cyclists', 'The cyclists the', 'A cyclists', 'Cyclist'], 'artikel');
g(.3, 'He ___ smoke, but he gave up two years ago.', ['used to', 'uses to', 'is used to', 'was use to']);
g(.3, 'Welcher Satz ist richtig?', ['I don’t know where he lives.', 'I don’t know where lives he.', 'I don’t know where does he live.', 'I don’t know he where lives.'], 'ssv');
g(.3, '„Eigentlich wohne ich in Hamburg.“', ['Actually, I live in Hamburg.', 'Eventually, I live in Hamburg.', 'Currently seen, I live in Hamburg.', 'Properly, I live in Hamburg.'], 'falsch');
g(.4, 'It depends ___ the weather.', ['on', 'of', 'from', 'at'], 'praep');
g(.5, 'You’d better ___ a coat. It’s freezing.', ['take', 'to take', 'taking', 'took']);
l(-.4, 'Although the hotel was further from the beach than we had expected, the staff were so friendly that we would happily stay there again.', 'What is the writer’s overall opinion?', ['Positive, despite one disadvantage.', 'Negative, because of the staff.', 'Disappointed with everything.', 'The hotel was right on the beach.']);
l(-.2, 'Please note that tickets cannot be refunded. However, you may exchange them for another date up to 48 hours before the show.', 'What can you do if you cannot go?', ['Change the date, if you act early enough.', 'Get your money back.', 'Exchange them on the day of the show.', 'Nothing at all.']);
l(-.1, 'When Maya started the job, she found it hard to speak up in meetings. Six months later, she is usually the first to suggest an idea.', 'How has Maya changed?', ['She has become more confident.', 'She has stopped going to meetings.', 'She finds the job harder now.', 'She has become quieter.']);
l(0, 'The council plans to close the high street to cars on Saturdays. Some shop owners fear they will lose customers; others believe more people will come on foot.', 'What do the shop owners think?', ['They disagree about the effect.', 'They all support the plan.', 'They all expect to lose money.', 'They want the street closed every day.']);
l(0, 'I was about to leave for the airport when I realised my passport had expired.', 'What happened?', ['The person noticed the problem just before leaving.', 'The person lost the passport at the airport.', 'The person got a new passport just in time.', 'The person missed the problem until after the flight.']);
l(.1, 'Unless the part arrives tomorrow, your car will not be ready before next week.', 'When can the car be ready this week?', ['Only if the part arrives tomorrow.', 'In any case.', 'Only if the part arrives next week.', 'Never, the part is not coming.']);
l(.1, 'Many people think they sleep well, yet they wake up tired. Experts suggest keeping screens out of the bedroom and going to bed at the same time every night.', 'What is the advice about?', ['Improving the quality of sleep.', 'Buying a better bed.', 'Sleeping longer at weekends.', 'Using an app to fall asleep.']);
l(.2, 'We regret to inform you that, owing to the number of applications, we are unable to reply to everyone individually. If you have not heard from us within two weeks, please assume you have not been successful.', 'What does it mean if you hear nothing for three weeks?', ['You probably did not get the job.', 'You should phone to ask.', 'Your application is still being read.', 'You have got the job.']);
l(.2, 'Dan would rather have stayed at home, but he didn’t want to let his friends down, so he went.', 'Why did Dan go?', ['He did not want to disappoint his friends.', 'He was keen to go out.', 'His friends came to fetch him.', 'He had nothing to do at home.']);
l(.3, 'The recipe says it takes twenty minutes. It took me nearly an hour, but to be fair, I had never made pastry before.', 'How does the writer explain the extra time?', ['Lack of experience.', 'The recipe was completely wrong.', 'The oven was broken.', 'Ingredients were missing.']);
l(.4, 'Hardly anyone turned up to the first evening class, so the organisers were surprised when they had to turn people away a month later.', 'What happened after a month?', ['There were too many people.', 'The class was cancelled.', 'Still very few people came.', 'The organisers left.']);
l(.5, 'You needn’t bring any food, but a chair would come in handy, as we only have a few.', 'What is it a good idea to bring?', ['A chair.', 'Some food.', 'Both food and a chair.', 'Nothing at all.']);

/* ---------------- B2 ---------------- */
stufe = 'B2'; nr = 0;
g(-.4, 'If you had told me earlier, I ___ you.', ['could have helped', 'could help', 'can have helped', 'would had helped'], 'if');
g(-.3, 'By the time we got there, the film ___.', ['had already started', 'has already started', 'already started has', 'was already start']);
g(-.2, 'I wish I ___ more attention at school.', ['had paid', 'would pay', 'paid have', 'have paid'], 'if');
g(-.1, 'She suggested ___ the train instead.', ['taking', 'to take', 'us to take', 'take to'], 'gerund');
g(0, 'He must ___ the bus; he’s never this late.', ['have missed', 'miss', 'had missed', 'to have missed']);
g(0, 'We’re having the roof ___ next month.', ['repaired', 'repair', 'repairing', 'to repair']);
g(.1, 'Not only ___ late, but he also forgot the documents.', ['was he', 'he was', 'he has', 'did he be'], 'ssv');
g(.2, 'This time next week, I ___ on a beach.', ['will be lying', 'will lie have', 'am lie', 'will have lie'], 'verlauf');
g(.2, 'She is a ___ person; she never does anything silly.', ['sensible', 'sensitive', 'sensual', 'sensing'], 'falsch');
g(.3, 'The meeting was called ___ because the manager was ill.', ['off', 'out', 'down', 'away'], 'praep');
g(.3, 'I’m not used to ___ on the left.', ['driving', 'drive', 'driven', 'have driven'], 'gerund');
g(.3, 'Welcher Satz ist richtig?', ['I have been waiting since eight o’clock.', 'I am waiting since eight o’clock.', 'I wait since eight o’clock.', 'I have been waiting for eight o’clock ago.'], 'since');
g(.4, 'He denied ___ the window.', ['having broken', 'to have broke', 'to break', 'that break'], 'gerund');
g(.4, '___ the weather, the match went ahead.', ['Despite', 'Although', 'Even', 'In spite']);
g(.4, 'The more you practise, ___ it becomes.', ['the easier', 'more easy', 'the more easy than', 'easier the']);
g(.5, 'It’s high time we ___ home.', ['went', 'will go', 'have gone', 'are going to']);
g(.6, 'Under no circumstances ___ this door.', ['should you open', 'you should open', 'you open should', 'should open you'], 'ssv');
g(.7, 'I’d rather you ___ in here.', ['didn’t smoke', 'don’t smoke', 'to not smoke', 'won’t smoke'], 'if');
l(-.4, 'The new scheme has been welcomed by commuters, though critics argue that it merely shifts congestion to the surrounding villages.', 'What is the critics’ point?', ['The traffic problem is moved rather than solved.', 'Commuters dislike the scheme.', 'The villages will benefit most.', 'The scheme costs too much.']);
l(-.2, 'While the results are encouraging, they are based on a very small sample and should therefore be treated with caution.', 'What does the writer advise?', ['Not to rely too heavily on the results yet.', 'To reject the results entirely.', 'To act on the results at once.', 'To use an even smaller sample.']);
l(-.1, 'Far from putting him off, the setback only made him more determined to finish the boat.', 'What effect did the setback have?', ['It strengthened his resolve.', 'It made him give up.', 'It delayed him so much that he lost interest.', 'It had no effect at all.']);
l(0, 'The company insists that no jobs are at risk. Staff, however, have heard such assurances before.', 'What is implied about the staff?', ['They are sceptical.', 'They are relieved.', 'They have not been told anything.', 'They are about to be promoted.']);
l(.1, 'She had intended to give a brief answer, but one thing led to another, and the library had closed by the time she stopped talking.', 'What happened?', ['She spoke for far longer than planned.', 'She refused to answer.', 'She was interrupted when the library closed early.', 'She gave a short answer and left.']);
l(.2, 'It is tempting to blame the software, but in most of the cases examined, the fault lay with the way people had been trained to use it.', 'What was usually the cause of the problems?', ['Inadequate training.', 'Faulty software.', 'Old computers.', 'Too few users.']);
l(.2, 'Little did they know that the cottage they had bought so cheaply would end up costing them twice as much again in repairs.', 'What was the total cost, compared with the purchase price?', ['About three times as much.', 'About half as much.', 'Exactly the same.', 'About a quarter more.']);
l(.3, 'The author does not so much argue against city living as question the assumption that it suits everyone.', 'What is the author doing?', ['Challenging the idea that cities are right for all people.', 'Saying nobody should live in a city.', 'Praising city life without reservation.', 'Refusing to discuss cities.']);
l(.4, 'Had it not been for a neighbour who happened to be walking past, the fire might well have gone unnoticed until morning.', 'Why was the fire discovered in time?', ['A passer-by from next door noticed it.', 'An alarm woke the owners in the morning.', 'It was not discovered until morning.', 'The neighbour started it by accident.']);
l(.4, 'Applicants are expected to have some experience, although enthusiasm and a willingness to learn will not go unnoticed.', 'Could a keen beginner be considered?', ['Possibly, since attitude counts as well.', 'No, never.', 'Yes, experience does not matter at all.', 'Only if they pay for training.']);
l(.5, 'The minister’s statement raised more questions than it answered.', 'How helpful was the statement?', ['It left things even less clear.', 'It cleared up every doubt.', 'It consisted only of questions.', 'It answered most of the questions.']);
l(.6, 'He is nothing if not thorough: the report runs to ninety pages and leaves no stone unturned.', 'What does the writer say about him?', ['He is extremely thorough.', 'He is not thorough at all.', 'He is only sometimes careful.', 'He wrote too little.']);

export const ITEMS = L;
