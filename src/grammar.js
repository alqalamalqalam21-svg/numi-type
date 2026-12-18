/*
 * NUMI TYPE — Free Write grammar & spelling coach (English, offline, rule-based).
 * check(text) -> [{start,end,text,type,message,fix,explanation}]
 * applyFix(text, issue) -> corrected text
 * score(text, issues) -> 0..100
 */
'use strict';

// Common misspellings dictionary (wrong -> right). 150+ entries.
var MISSPELLINGS = {
  teh:'the', recieve:'receive', adress:'address', wierd:'weird', occured:'occurred',
  seperate:'separate', definately:'definitely', goverment:'government', enviroment:'environment',
  untill:'until', wich:'which', thier:'their', freind:'friend', freinds:'friends',
  beleive:'believe', acheive:'achieve', accross:'across', apparantly:'apparently',
  arguement:'argument', basicly:'basically', begginer:'beginner', beleived:'believed',
  buisness:'business', calender:'calendar', cemetary:'cemetery', changable:'changeable',
  collegue:'colleague', comming:'coming', commited:'committed', completly:'completely',
  concious:'conscious', definate:'definite', diffrent:'different', dissapear:'disappear',
  dissapoint:'disappoint', embarass:'embarrass', equiptment:'equipment', experiance:'experience',
  finaly:'finally', foriegn:'foreign', fourty:'forty', foward:'forward', freindly:'friendly',
  gaurd:'guard', grammer:'grammar', happaned:'happened', harrass:'harass', humerous:'humorous',
  immedietly:'immediately', independant:'independent', interupt:'interrupt', jelous:'jealous',
  knowlege:'knowledge', libary:'library', liesure:'leisure', lonley:'lonely',
  maintanance:'maintenance', managment:'management', millenium:'millennium', miniscule:'minuscule',
  mispell:'misspell', morgage:'mortgage', necesary:'necessary', noticable:'noticeable',
  ocasionally:'occasionally', occurence:'occurrence', omision:'omission', oppinion:'opinion',
  paralel:'parallel', pasttime:'pastime', peice:'piece', posession:'possession',
  preferance:'preference', presance:'presence', pronounciation:'pronunciation', propoganda:'propaganda',
  publically:'publicly', realy:'really', reccomend:'recommend', refering:'referring',
  rember:'remember', repitition:'repetition', resistence:'resistance', restaraunt:'restaurant',
  rythm:'rhythm', secratary:'secretary', sieze:'seize', similer:'similar', speach:'speech',
  succesful:'successful', supercede:'supersede', suprise:'surprise', tatoo:'tattoo',
  tendancy:'tendency', tommorow:'tomorrow', tomorow:'tomorrow', tounge:'tongue', truely:'truly',
  unforseen:'unforeseen', unfortunatly:'unfortunately', vaccum:'vacuum', vegeterian:'vegetarian',
  wensday:'wednesday', writen:'written', writting:'writing', yatch:'yacht', yeild:'yield',
  adresses:'addresses', alot:'a lot', moniter:'monitor', keybord:'keyboard', computor:'computer',
  studant:'student', techer:'teacher', learing:'learning', pratice:'practice', sentance:'sentence',
  paragrah:'paragraph', langauge:'language', speling:'spelling', mistak:'mistake', eror:'error',
  acuracy:'accuracy', leson:'lesson', storry:'story', schol:'school', colage:'college',
  universty:'university', ofice:'office', manger:'manager', compny:'company', mony:'money',
  mornign:'morning', evenign:'evening', hapy:'happy', angery:'angry', hunry:'hungry',
  pakstan:'pakistan', inglish:'english', urdo:'urdu', languge:'language', sentenses:'sentences',
  pargraphs:'paragraphs', quikly:'quickly', slowley:'slowly', carefull:'careful', beautifull:'beautiful',
  wonderfull:'wonderful', powerfull:'powerful', usefull:'useful', helpfull:'helpful', colourfull:'colourful',
  runing:'running', stoping:'stopping', geting:'getting', puting:'putting', siting:'sitting',
  swiming:'swimming', begining:'beginning', happyness:'happiness', sadnes:'sadness',
  kindnes:'kindness', darknes:'darkness', illnes:'illness', busines:'business', governer:'governor',
  neigbour:'neighbour', neibor:'neighbor', favrite:'favourite', favrit:'favourite', seige:'siege',
  travling:'travelling', liason:'liaison', adressing:'addressing', councel:'counsel', adviced:'advised', advices:'advice',
  informations:'information', furnitures:'furniture', homeworks:'homework', equipments:'equipment',
  childrens:'children', mans:'men', womans:'women', foots:'feet', tooths:'teeth',
  sheeps:'sheep', deers:'deer', mouses:'mice', gooses:'geese', oxes:'oxen',
  buyed:'bought', bringed:'brought', teached:'taught', catched:'caught', thinked:'thought',
  goed:'went', comed:'came', runned:'ran', eated:'ate', drinked:'drank', speaked:'spoke',
  breaked:'broke', writed:'wrote', gived:'gave', taked:'took', doed:'did',
  sayed:'said', maked:'made', finded:'found', telled:'told', selled:'sold', heared:'heard'
};

var AN_EXCEPTIONS = { hour:1, honest:1, honor:1, honour:1, heir:1 };
var A_EXCEPTIONS = { university:1, uniform:1, unit:1, united:1, user:1, useful:1, european:1, one:1, once:1 };

function capLike(word, fix) {
  if (word && word[0] === word[0].toUpperCase() && word[0] !== word[0].toLowerCase()) {
    return fix.charAt(0).toUpperCase() + fix.slice(1);
  }
  return fix;
}

function grammarCheck(text) {
  var issues = [];
  function add(start, end, type, message, fix, explanation, rule) {
    issues.push({ start: start, end: end, text: text.slice(start, end), type: type, message: message, fix: fix, explanation: explanation, rule: rule || type });
  }
  var m;

  // 1) Spelling (dictionary)
  var wordRe = /[A-Za-z]+(?:'[a-z]+)?/g;
  while ((m = wordRe.exec(text)) !== null) {
    var w = m[0], lw = w.toLowerCase();
    if (MISSPELLINGS[lw] && MISSPELLINGS[lw] !== lw) {
      add(m.index, m.index + w.length, 'Spelling',
        '"' + w + '" is spelled wrong.', capLike(w, MISSPELLINGS[lw]),
        'The correct spelling is "' + MISSPELLINGS[lw] + '". English spelling must be memorised word by word — this app shows you the right form every time.', 'Spelling mistakes');
    }
  }

  // 2) Standalone "i" -> "I"
  var iRe = /(^|[\s(])i(?=[\s.,!?;:)']|$)/g;
  while ((m = iRe.exec(text)) !== null) {
    var pos = m.index + m[1].length;
    add(pos, pos + 1, 'Grammar', 'The word "i" must be a capital "I".', 'I',
      'When we write about ourselves, the word "I" is always capital, even in the middle of a sentence.', 'Capital I');
  }

  // 3) Capital letter at the start of a sentence (start of text + after . ! ?)
  var capRe = /(^|[.!?]\s+)([a-z])/g;
  while ((m = capRe.exec(text)) !== null) {
    if (/\b(e\.g|i\.e|etc|Mr|Mrs|Ms|Dr|St)\.\s+$/.test(text.slice(0, m.index + m[1].length))) continue;
    var cpos = m.index + m[1].length;
    add(cpos, cpos + 1, 'Capitalisation', 'A sentence must start with a capital letter.', m[2].toUpperCase(),
      'Every new sentence begins with a capital letter: A–Z, not a–z.', 'Capital letter at sentence start');
  }

  // 4) Double spaces
  var dsRe = / {2,}/g;
  while ((m = dsRe.exec(text)) !== null) {
    add(m.index, m.index + m[0].length, 'Spacing', 'Two or more spaces in a row.', ' ',
      'Use only ONE space between words and after a full stop.', 'Double spaces');
  }

  // 5) Repeated word ("the the")
  var rwRe = /\b([A-Za-z]+)(\s+)\1\b/gi;
  while ((m = rwRe.exec(text)) !== null) {
    if (/^(ha|no|yes|very|so)$/i.test(m[1])) continue;
    add(m.index, m.index + m[0].length, 'Grammar', 'The word "' + m[1] + '" is repeated.', m[1],
      'The same word was typed twice by mistake. Keep it only once.', 'Repeated word');
  }

  // 6) a / an
  var aRe = /\b(a|A)\s+([A-Za-z]+)/g;
  while ((m = aRe.exec(text)) !== null) {
    var next = m[2].toLowerCase();
    if ((/^[aeiou]/.test(next) && !A_EXCEPTIONS[next]) || AN_EXCEPTIONS[next]) {
      add(m.index, m.index + m[1].length, 'Grammar', 'Use "an" before a vowel sound.', m[1] === 'A' ? 'An' : 'an',
        'Use "an" before words starting with a vowel sound (a, e, i, o, u): an apple, an egg. Use "a" before other sounds: a book, a car.', 'a / an');
    }
  }
  var anRe = /\b(an|An)\s+([A-Za-z]+)/g;
  while ((m = anRe.exec(text)) !== null) {
    var nx = m[2].toLowerCase();
    if ((! /^[aeiou]/.test(nx) && !AN_EXCEPTIONS[nx]) || A_EXCEPTIONS[nx]) {
      add(m.index, m.index + m[1].length, 'Grammar', 'Use "a" before a consonant sound.', m[1] === 'An' ? 'A' : 'a',
        'Use "a" before words starting with a consonant sound: a book, a teacher. Use "an" only before vowel sounds.', 'a / an');
    }
  }

  // 7) Common confusions
  var confusions = [
    { re: /\btheir(\s+)(is|are|was|were)\b/gi, fix: 'there', msg: '"Their" shows ownership. Here you need "there".',
      why: 'their = belonging to them (their house). there = a place / starting a sentence (there is). they\'re = they are.' },
    { re: /\bthere(\s+)(house|car|book|books|school|family|friend|friends|dog|cat|mother|father|teacher|room|bag|pen|phone|home|children|son|daughter)\b/gi, fix: 'their', msg: 'This shows ownership — use "their".',
      why: 'their = belonging to them (their house). there = a place (over there).' },
    { re: /\byour(\s+)welcome\b/gi, fix: "you're", msg: '"Your welcome" is wrong — it is "you\'re welcome" (you are welcome).',
      why: 'your = belonging to you (your book). you\'re = you are (you\'re welcome).' },
    { re: /\bits(\s+)(raining|time to|a good|a nice|a beautiful)\b/gi, fix: "it's", msg: 'Here "its" should be "it\'s" (it is).',
      why: 'it\'s = it is (it\'s raining). its = belonging to it (the dog wagged its tail).' },
    { re: /\btheyre\b/gi, fix: "they're", msg: '"Theyre" needs an apostrophe: they\'re.', why: 'they\'re = they are. The apostrophe replaces the missing letter "a".' },
    { re: /\byoure\b/gi, fix: "you're", msg: '"Youre" needs an apostrophe: you\'re.', why: 'you\'re = you are. The apostrophe replaces the missing letter "a".' },
    { re: /\bdont\b/gi, fix: "don't", msg: '"Dont" needs an apostrophe: don\'t.', why: 'don\'t = do not. The apostrophe replaces the missing letter "o".' },
    { re: /\bcant\b/gi, fix: "can't", msg: '"Cant" needs an apostrophe: can\'t.', why: 'can\'t = cannot. The apostrophe replaces missing letters.' },
    { re: /\bdidnt\b/gi, fix: "didn't", msg: '"Didnt" needs an apostrophe: didn\'t.', why: 'didn\'t = did not. The apostrophe replaces the missing letter "o".' },
    { re: /\bwont\b/gi, fix: "won't", msg: '"Wont" needs an apostrophe: won\'t.', why: 'won\'t = will not. This one is irregular: will + not becomes won\'t.' },
    { re: /\bisnt\b/gi, fix: "isn't", msg: '"Isnt" needs an apostrophe: isn\'t.', why: 'isn\'t = is not. The apostrophe replaces the missing letter "o".' },
    { re: /\bthats\b/gi, fix: "that's", msg: '"Thats" needs an apostrophe: that\'s.', why: 'that\'s = that is. The apostrophe replaces the missing letter "i".' },
    { re: /\bwhats\b/gi, fix: "what's", msg: '"Whats" needs an apostrophe: what\'s.', why: 'what\'s = what is. The apostrophe replaces the missing letter "i".' },
    { re: /\bim\b/gi, fix: "I'm", msg: '"Im" should be "I\'m".', why: 'I\'m = I am. "I" is always capital and the apostrophe replaces the missing "a".' }
  ];
  confusions.forEach(function (c) {
    var mm;
    c.re.lastIndex = 0;
    while ((mm = c.re.exec(text)) !== null) {
      var firstWord = mm[0].split(/\s+/)[0];
      add(mm.index, mm.index + firstWord.length, 'Grammar', c.msg, capLike(firstWord, c.fix), c.why, 'Word confusion: ' + firstWord.toLowerCase());
    }
  });

  // 8) Missing end punctuation (v1.2): the writing does not end with a
  // full stop / question mark / exclamation mark. Only checked when the
  // text has at least 3 words, so short notes are not nagged.
  var trimmedLen = text.replace(/\s+$/, '').length;
  var wordCount = (text.match(/\S+/g) || []).length;
  if (trimmedLen > 0 && wordCount >= 3) {
    var lastCh = text.charAt(trimmedLen - 1);
    if (/[A-Za-z0-9]/.test(lastCh)) {
      add(trimmedLen, trimmedLen, 'Punctuation',
        'Your writing does not end with a full stop.',
        '.',
        'A finished piece of writing ends with a full stop (.), a question mark (?) or an exclamation mark (!). Without one, the last sentence looks unfinished.',
        'Missing end punctuation');
    }
  }

  // De-duplicate overlapping issues (keep the first), sort by position.
  issues.sort(function (a, b) { return a.start - b.start; });
  var clean = [];
  var lastEnd = -1;
  issues.forEach(function (it) { if (it.start >= lastEnd) { clean.push(it); lastEnd = it.end; } });
  return clean;
}

function grammarApplyFix(text, issue) {
  return text.slice(0, issue.start) + issue.fix + text.slice(issue.end);
}

function grammarScore(text, issues) {
  var words = (String(text).match(/\S+/g) || []).length;
  if (words === 0) return 100;
  var penalty = 0;
  issues.forEach(function (i) { penalty += (i.type === 'Spelling' ? 3 : 4); });
  // v1.3.1 (AUDIT P3-23): scale by text length — beyond 30 words the
  // penalty shrinks in proportion, so a long piece is not failed by a
  // handful of slips; short pieces score exactly as before.
  var scaled = penalty * Math.min(1, 30 / words);
  return Math.max(0, Math.round(100 - scaled));
}

var GrammarCoach = { check: grammarCheck, applyFix: grammarApplyFix, score: grammarScore, MISSPELLINGS: MISSPELLINGS };
if (typeof module !== 'undefined' && module.exports) module.exports = GrammarCoach;
if (typeof window !== 'undefined') window.GrammarCoach = GrammarCoach;
