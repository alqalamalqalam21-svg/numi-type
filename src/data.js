/*
 * NUMI TYPE — built-in content: lessons, stories, paragraphs (English + Urdu).
 * Urdu texts use only letters that exist on the phonetic chart, and are
 * normalised at load time by PhoneticUrdu.normalize() in app.js.
 */
'use strict';

var EN_LESSONS = [
  { id: 'en-l1', title: 'Lesson 1 — Home Row Left Hand', text: 'asdf asdf asdf fads fads sad fad sad as as df df asdf asdf' },
  { id: 'en-l2', title: 'Lesson 2 — Home Row Right Hand', text: 'jkl; jkl; jkl; lkj; lkj; jkl jkl ;lk ;lk jkl; jkl; jkl; jkl;' },
  { id: 'en-l3', title: 'Lesson 3 — Home Row Both Hands', text: 'asdf jkl; asdf jkl; fj fj dk dk sl sl a; a; fjdk sl;a fjdk sl;a ask fall lass' },
  { id: 'en-l4', title: 'Lesson 4 — Home Row Words', text: 'a sad lad falls as a lass asks dad; all fall; a sad lad; ask dad; salad falls' },
  { id: 'en-l5', title: 'Lesson 5 — Top Row', text: 'qwer tyui op qw er ty ui op we are you top ripe write quite power tower poetry' },
  { id: 'en-l6', title: 'Lesson 6 — Top Row Words', text: 'we write to you; our tour was quite short; you were right; we wrote two letters' },
  { id: 'en-l7', title: 'Lesson 7 — Bottom Row', text: 'zxcv bnm zx cv bn m, z x c v b n m, cab van ban man cab van zinc move box' },
  { id: 'en-l8', title: 'Lesson 8 — Bottom Row Words', text: 'a man can move a box; bananas in a van; come back soon; a brave man never runs' },
  { id: 'en-l9', title: 'Lesson 9 — Capital Letters', text: 'Ali lives in Lahore. Sara works in Karachi. Pakistan is our country. Monday is a busy day.' },
  { id: 'en-l10', title: 'Lesson 10 — Numbers', text: 'call me at 0321 555 2024. the year 2026 has 365 days. room 204 is on floor 2. i scored 98 marks.' },
  { id: 'en-l11', title: 'Lesson 11 — Punctuation', text: 'Stop, look, and listen! Is this your book? Yes, it is mine. "Come here," said the teacher. It is Ali\'s pen.' },
  { id: 'en-l12', title: 'Lesson 12 — Sentences', text: 'The quick brown fox jumps over the lazy dog. Typing every day makes your fingers fast and your mind sharp.' },
  { id: 'en-l13', title: 'Lesson 13 — Speed Paragraph', text: 'Good typing is not about rushing. It is about rhythm. Keep your eyes on the text, press each key with the right finger, and never look down at the keyboard.' },
  { id: 'en-l14', title: 'Lesson 14 — Office Sentences', text: 'Please find the attached file and reply before Friday. The meeting will start at ten in the morning. Kindly update the record and inform the manager.' }
];

var EN_PARAGRAPHS = [
  { id: 'en-p1', title: 'Paragraph — Morning', text: 'The sun rises early in the village. Farmers walk to their fields, children run to school, and the whole valley smells of fresh bread and wet earth. A new day always brings a new chance.' },
  { id: 'en-p2', title: 'Paragraph — The Library', text: 'A library is a quiet garden of books. Every shelf holds a different world, and every page teaches something new. People who read daily grow wiser without even noticing it.' },
  { id: 'en-p3', title: 'Paragraph — Hard Work', text: 'Success never comes in one night. It comes from small efforts repeated every single day. A person who works honestly and patiently will always reach the goal in the end.' },
  { id: 'en-p4', title: 'Paragraph — Rain', text: 'Dark clouds covered the sky and the first drops of rain fell on the hot ground. Children laughed and ran outside while the farmers thanked God for the water their fields needed.' }
];

var EN_STORIES = [
  { id: 'en-s1', title: 'The Honest Woodcutter', chapters: [
    { title: 'Chapter 1 — The River', text: 'A poor woodcutter was cutting wood near a deep river. Suddenly his axe slipped from his hands and fell into the water. He sat on the bank and cried, because that axe was his only way to earn bread.' },
    { title: 'Chapter 2 — The Golden Axe', text: 'An old man rose from the river holding a golden axe. "Is this yours?" he asked. The woodcutter shook his head. "No, mine was made of plain iron." The old man smiled and went under the water again.' },
    { title: 'Chapter 3 — The Reward', text: 'The old man returned with the iron axe, and with the golden one too. "Take both," he said. "Honesty is worth more than gold." The woodcutter went home happy, and he never forgot that day.' }
  ]},
  { id: 'en-s2', title: 'The Little Seed', chapters: [
    { title: 'Chapter 1 — Planted', text: 'A little seed lay deep in the dark soil. It was cold and quiet, and the seed was afraid. "Will I ever see the sun?" it whispered. The soil said nothing, but the rain came and sang above it.' },
    { title: 'Chapter 2 — Growing', text: 'Slowly, a tiny green shoot pushed out of the seed. Day by day it climbed through the soil, drinking water and reaching for the light it had never seen but always believed in.' },
    { title: 'Chapter 3 — The Tree', text: 'Years passed. The little seed became a tall tree with wide branches. Birds sang in its shade and tired travellers rested under it. The seed that once feared the dark now gave shelter to everyone.' }
  ]},
  { id: 'en-s3', title: 'Sara and the Lost Key', chapters: [
    { title: 'Chapter 1 — Lost', text: 'Sara reached home and put her hand in her pocket. The house key was gone. She searched her bag twice, then walked back along the road, looking carefully at every step she had taken.' },
    { title: 'Chapter 2 — The Search', text: 'Near the school gate, something shone in the dust. Sara ran forward, but it was only a bottle cap. Her eyes filled with tears. Just then, the school guard called her name and held up a small key.' },
    { title: 'Chapter 3 — Found', text: '"You dropped it this morning," the guard said with a smile. Sara thanked him again and again. That evening she tied the key to a bright red ribbon, so she would never lose it again.' }
  ]}
];

var UR_LESSONS = [
  { id: 'ur-l1', title: 'Lesson 1 — Alif and First Letters', text: 'ا ب پ ت ٹ ث ا ب پ ت ٹ ث اب اپ ات اٹ' },
  { id: 'ur-l2', title: 'Lesson 2 — Jeem Group', text: 'ج چ ح خ ج چ ح خ جا چا حا خا' },
  { id: 'ur-l3', title: 'Lesson 3 — Daal and Ray Group', text: 'د ڈ ذ ر ڑ ز د ڈ ذ ر ڑ ز در زر' },
  { id: 'ur-l4', title: 'Lesson 4 — Seen and Tua Group', text: 'س ش ص ض ط ظ س ش ص ض ط ظ سال شال' },
  { id: 'ur-l5', title: 'Lesson 5 — Ain, Fe, Kaaf Group', text: 'ع غ ف ق ک گ ع غ ف ق ک گ علم قلم کام' },
  { id: 'ur-l6', title: 'Lesson 6 — Meem, Noon, Waw, Ye', text: 'ل م ن و ہ ی ے ل م ن و ہ ی ے نام کام سلام' },
  { id: 'ur-l7', title: 'Lesson 7 — Joined Words', text: 'کتاب پانی محبت دوست علم وقت سکول استاد بازار نماز روزہ' },
  { id: 'ur-l8', title: 'Lesson 8 — Sentences and Numbers', text: 'میرا نام علی ہے۔ میں سکول جاتا ہوں۔ ایک دو تین چار پانچ۔ پاکستان ہمارا ملک ہے۔' }
];

var UR_PARAGRAPHS = [
  { id: 'ur-p1', title: 'Paragraph — My Village', text: 'میرا گاؤں ایک خوبصورت جگہ ہے۔ یہاں کے لوگ محنتی اور مہمان نواز ہیں۔ صبح کے وقت کھیت سبز نظر آتے ہیں اور ہوا صاف ہوتی ہے۔' },
  { id: 'ur-p2', title: 'Paragraph — The Value of Knowledge', text: 'علم ایک عظیم دولت ہے۔ جو انسان علم حاصل کرتا ہے وہ زندگی میں کامیاب ہوتا ہے۔ ہمیں ہر روز نئی بات سیکھنی چاہیے۔' },
  { id: 'ur-p3', title: 'Speed Test Paragraph', text: 'محنت کامیابی کی کنجی ہے۔ جو لوگ روز محنت کرتے ہیں وہ ایک دن ضرور کامیاب ہوتے ہیں۔ وقت کی قدر کرو اور اپنا کام ایمانداری سے کرو۔ علم اور محنت انسان کو عزت دیتے ہیں۔' }
];

var UR_STORIES = [
  { id: 'ur-s1', title: 'The Two Friends (دو دوست)', chapters: [
    { title: 'Part 1', text: 'دو دوست ایک جنگل سے گزر رہے تھے۔ راستے میں ایک بڑا درخت تھا۔ دونوں نے وعدہ کیا کہ مصیبت میں ایک دوسرے کا ساتھ دیں گے۔' },
    { title: 'Part 2', text: 'اچانک ایک ریچھ نظر آیا۔ ایک دوست درخت پر چڑھ گیا۔ دوسرا دوست زمین پر لیٹ گیا اور سانس روک لی۔ ریچھ اس کے قریب آیا اور واپس چلا گیا۔' },
    { title: 'Part 3', text: 'درخت والے دوست نے پوچھا کہ ریچھ نے کان میں کیا کہا۔ دوست نے جواب دیا کہ مصیبت میں ساتھ چھوڑنے والے پر بھروسا نہ کرو۔ سچا دوست وہی ہے جو مشکل وقت میں کام آئے۔' }
  ]},
  { id: 'ur-s2', title: 'The Thirsty Crow (پیاسا کوا)', chapters: [
    { title: 'Part 1', text: 'ایک کوا بہت پیاسا تھا۔ وہ پانی کی تلاش میں ادھر ادھر اڑتا رہا۔ دور اسے ایک گھڑا نظر آیا۔ وہ خوش ہو کر گھڑے کے پاس گیا۔' },
    { title: 'Part 2', text: 'گھڑے میں پانی بہت کم تھا اور کوے کی چونچ پانی تک نہ پہنچی۔ کوے نے سوچا اور ایک تدبیر نکالی۔ وہ ایک ایک کنکر گھڑے میں ڈالنے لگا۔' },
    { title: 'Part 3', text: 'آہستہ آہستہ پانی اوپر آ گیا۔ کوے نے پانی پیا اور خوش خوش اڑ گیا۔ اس کہانی سے سبق ملتا ہے کہ عقل سے ہر مشکل آسان ہو جاتی ہے۔' }
  ]}
];

var ContentData = {
  EN_LESSONS: EN_LESSONS, EN_PARAGRAPHS: EN_PARAGRAPHS, EN_STORIES: EN_STORIES,
  UR_LESSONS: UR_LESSONS, UR_PARAGRAPHS: UR_PARAGRAPHS, UR_STORIES: UR_STORIES
};
if (typeof module !== 'undefined' && module.exports) module.exports = ContentData;
if (typeof window !== 'undefined') window.ContentData = ContentData;
