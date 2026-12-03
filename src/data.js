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
  { id: 'en-l10', title: 'Lesson 10 — Numbers', text: 'Call me at 0321 555 2024. The year 2026 has 365 days. Room 204 is on floor 2. I scored 98 marks.' },
  { id: 'en-l11', title: 'Lesson 11 — Punctuation', text: 'Stop, look, and listen! Is this your book? Yes, it is mine. "Come here," said the teacher. It is Ali\'s pen.' },
  { id: 'en-l12', title: 'Lesson 12 — Sentences', text: 'The quick brown fox jumps over the lazy dog. Typing every day makes your fingers fast and your mind sharp.' },
  { id: 'en-l13', title: 'Lesson 13 — Speed Paragraph', text: 'Good typing is not about rushing. It is about rhythm. Keep your eyes on the text, press each key with the right finger, and never look down at the keyboard.' },
  { id: 'en-l14', title: 'Lesson 14 — Office Sentences', text: 'Please find the attached file and reply before Friday. The meeting will start at ten in the morning. Kindly update the record and inform the manager.' },
  { id: 'en-l15', title: 'Lesson 15 — Number Row Drill', text: '1234567890 123 456 789 101 202 303 404 505 606 707 808 909 100 200 300 400 500' },
  { id: 'en-l16', title: 'Lesson 16 — Numbers in Sentences', text: 'The bus leaves at 8 in the morning. Room 45 is on floor 3. I scored 95 marks in the test. The year 2026 has 365 days and 12 months.' },
  { id: 'en-l17', title: 'Lesson 17 — All Rows Review', text: 'The quick brown fox jumps over the lazy dog. Pack my box with five dozen liquor jugs. How vexingly quick daft zebras jump.' },
  { id: 'en-l18', title: 'Lesson 18 — Names and Days', text: 'Ali and Sara live in Lahore. Ahmed works in Karachi. Fatima studies in Islamabad. Monday comes before Tuesday, and Friday is a holiday.' },
  { id: 'en-l19', title: 'Lesson 19 — Commas and Colons', text: 'We need pens, pencils, books, and bags. The list is short: tea, milk, and sugar. Remember: always check your work before you hand it in.' },
  { id: 'en-l20', title: 'Lesson 20 — Quotes and Questions', text: '"Where is my book?" asked Ali. "It is on the table," said Sara. Can you help me with this sum? Yes, of course I can help you.' },
  { id: 'en-l21', title: 'Lesson 21 — Common Words 1', text: 'the and for are but not you all any can had her was one our out day get has him his how man new now old see two way who did its let put say she too use that with have this will your one good each were them being other' },
  { id: 'en-l22', title: 'Lesson 22 — Common Words 2', text: 'about would there their what so up out if more these want way look first also because day use no man find here thing give many well only those tell one very her even back any good woman through us life child work down' },
  { id: 'en-l23', title: 'Lesson 23 — Proverbs', text: 'Practice makes a person perfect. Slow and steady wins the race. A stitch in time saves nine. Honesty is the best policy in life.' },
  { id: 'en-l24', title: 'Lesson 24 — Nature Sentences', text: 'The sun rises in the east and sets in the west. Birds fly in the sky and fish swim in the water. We should help the poor and respect our elders.' },
  { id: 'en-l25', title: 'Lesson 25 — Paragraph: My School', text: 'My school is a place of learning and joy. The teachers are kind and helpful. We study many subjects, play games in the ground, and learn good manners every day.' },
  { id: 'en-l26', title: 'Lesson 26 — Paragraph: Computers', text: 'Computers have changed our lives. We use them to study, to work, and to talk with friends far away. A fast typist can finish computer work in half the time.' },
  { id: 'en-l27', title: 'Lesson 27 — A Job Application', text: 'Dear Sir, I am writing to apply for the data entry job. I can type forty words per minute with high accuracy. Please consider my application. Thank you.' },
  { id: 'en-l28', title: 'Lesson 28 — Final Speed Paragraph', text: 'Typing is a skill that grows with daily practice. Keep your fingers on the home row, look at the screen, and type each word with a steady rhythm. Speed will come with time.' }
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
  ]},
  { id: 'en-s4', title: 'Bilal and the Old Well', chapters: [
    { title: 'Chapter 1 — The Dry Summer', text: 'It was the hottest summer anyone could remember. The river had dried up, and the only well in the village was old and deep. Every morning Bilal carried two buckets to the well for his family.' },
    { title: 'Chapter 2 — A Voice Below', text: 'One morning Bilal heard a small voice from inside the well. A baby bird had fallen onto a stone ledge above the water. Bilal tied a rope to the old wheel, held his breath, and slowly climbed down.' },
    { title: 'Chapter 3 — The Whole Village', text: 'Bilal lifted the bird gently and climbed back up. By the time he reached the top, half the village was waiting. From that day, the people fixed the old well together, and no one ever went to it alone.' }
  ]},
  { id: 'en-s5', title: 'The Lost Puppy', chapters: [
    { title: 'Chapter 1 — Rainy Evening', text: 'On a rainy evening, Hira found a tiny puppy shivering under a bench near her house. It had no collar and its fur was wet. She wrapped it in her scarf and carried it home through the rain.' },
    { title: 'Chapter 2 — Posters in the Street', text: 'The puppy ate well and slept all night. In the morning Hira made posters with her brother and pasted them on every wall in the street. "Someone must be missing this little friend," she said.' },
    { title: 'Chapter 3 — A Happy Return', text: 'That evening an old woman knocked on the door with tears in her eyes. The puppy ran to her at once, wagging its tail. She thanked Hira again and again, and every Sunday after that, the puppy came to visit.' }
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
  { id: 'ur-l8', title: 'Lesson 8 — Sentences and Numbers', text: 'میرا نام علی ہے۔ میں سکول جاتا ہوں۔ ایک دو تین چار پانچ۔ پاکستان ہمارا ملک ہے۔' },
  { id: 'ur-l9', title: 'Lesson 9 — Urdu Punctuation: Comma ، and Question ؟', text: 'تم کہاں جا رہے ہو؟ میں بازار جا رہا ہوں۔ علی، احمد اور سارہ سکول گئے۔ کیا تم نے کھانا کھایا؟ جی، میں نے کھانا کھا لیا۔' },
  { id: 'ur-l10', title: 'Lesson 10 — Urdu Digits ۰۱۲۳۴۵۶۷۸۹', text: '۰ ۱ ۲ ۳ ۴ ۵ ۶ ۷ ۸ ۹ ۱۰ ۲۰ ۵۰ ۱۰۰ سال ۲۰۲۶ میں میرے پاس ۱۵ کتابیں ہیں۔' }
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


/* ---------------- v2.0 content: modes + Roman Urdu track ---------------- */
var COMMON_WORDS = ('the of and a to in is you that it he was for on are as with his they I at be this have from or one had by word but not what all were we when your can said there use an each which she do how their if will up other about out many then them these so some her would make like him into time has look two more write go see number no way could people my than first water been call who oil its now find long down day did get come made may part over new sound take only little work know place year live me back give most very after thing our just name good sentence man think say great where help through much before line right too mean old any same tell boy follow came want show also around form three small set put end does another well large must big even such because turn here why ask went men read need land different home us move try kind hand picture again change off play spell air away animal house point page letter mother answer found study still learn should world high every near add food between own below country plant last school father keep tree never start city earth eye light thought head under story saw left few while along might close something seem next hard open example begin life always those both paper together got group often run').split(' ');

var QUOTES = [
  { text: 'The quick brown fox jumps over the lazy dog near the river bank.', by: 'Classic pangram' },
  { text: 'To be or not to be, that is the question.', by: 'William Shakespeare' },
  { text: 'Knowledge speaks, but wisdom listens.', by: 'Jimi Hendrix' },
  { text: 'The journey of a thousand miles begins with a single step.', by: 'Lao Tzu' },
  { text: 'That which does not kill us makes us stronger.', by: 'Friedrich Nietzsche' },
  { text: 'Life is what happens when you are busy making other plans.', by: 'John Lennon' },
  { text: 'In the middle of difficulty lies opportunity.', by: 'Albert Einstein' },
  { text: 'The best way to predict the future is to invent it.', by: 'Alan Kay' },
  { text: 'Simplicity is the ultimate sophistication.', by: 'Leonardo da Vinci' },
  { text: 'Stay hungry, stay foolish.', by: 'Steve Jobs' },
  { text: 'Whatever you are, be a good one.', by: 'Abraham Lincoln' },
  { text: 'The pen is the sword of the mind.', by: 'Edward Bulwer-Lytton' }
];

var QUOTES_RU = [
  { text: 'mehnat karne walo ki kabhi haar nahi hoti.', by: ' mashhoor kahawat' },
  { text: 'waqt sab se bara ustad hai, jo sikha jata hai wo koi kitab nahi sikhati.', by: 'kahawat' },
  { text: 'chhoti chhoti koshishain mil kar bari kamyabi banti hain.', by: 'kahawat' },
  { text: 'jo aaj ka kaam kal par chorta hai, wo kabhi agay nahi barhta.', by: 'kahawat' },
  { text: 'sabar ka phal hamesha meetha hota hai.', by: 'kahawat' },
  { text: 'ilm wo daulat hai jo bantne se barhti hai.', by: 'kahawat' }
];

var CODE_SNIPPETS = {
  python: [
    'def greet(name):\n    message = "Hello, " + name + "!"\n    print(message)\n    return message',
    'total = 0\nfor number in range(1, 11):\n    total = total + number\nprint("Sum:", total)',
    'class Dog:\n    def __init__(self, name):\n        self.name = name\n    def bark(self):\n        print(self.name + " says woof!")',
    'import math\nradius = 7\narea = math.pi * radius ** 2\nprint(round(area, 2))'
  ],
  javascript: [
    'const add = (a, b) => a + b;\nconsole.log(add(4, 5));',
    'let user = { name: "Ali", age: 21 };\nconsole.log(user.name + " is " + user.age);',
    'for (let i = 0; i < 5; i++) {\n  console.log("Step " + i);\n}',
    'function square(x) {\n  return x * x;\n}\nconsole.log(square(9));'
  ],
  cpp: [
    '#include <iostream>\nint main() {\n    std::cout << "Hello, World!";\n    return 0;\n}',
    'int sum = 0;\nfor (int i = 1; i <= 10; i++) {\n    sum += i;\n}\nstd::cout << sum;',
    'double price = 19.99;\nint count = 3;\ndouble total = price * count;'
  ],
  html: [
    '<html>\n  <body>\n    <h1>Welcome</h1>\n    <p>My first page.</p>\n  </body>\n</html>',
    '<button class="btn" id="saveBtn">Save File</button>',
    '<ul>\n  <li>Apples</li>\n  <li>Oranges</li>\n  <li>Bananas</li>\n</ul>'
  ]
};

var RU_LESSONS = [
  { id: 'ru-l1', title: 'Lesson 1 — Home Row Words', text: 'asal asal sadaf sadaf asad asad fasal fasal saf saf das das aas aas kal kal fal fal' },
  { id: 'ru-l2', title: 'Lesson 2 — Roz Mara Alfaaz', text: 'aaj kal kal aaj acha acha theek theek bohat bohat shukriya shukriya khuda hafiz khuda hafiz' },
  { id: 'ru-l3', title: 'Lesson 3 — Chhote Jumle', text: 'ye mera ghar hai. wo tumhari kitab hai. aaj mosam acha hai. mujhe pani chahiye.' },
  { id: 'ru-l4', title: 'Lesson 4 — Top Row', text: 'qalam qalam waqt waqt roti roti paani paani tum tum wo wo ye ye tera mera tera mera' },
  { id: 'ru-l5', title: 'Lesson 5 — Bottom Row', text: 'zindagi zindagi bandagi bandagi naya naya saal saal bazaar bazaar kharid kharid wapas wapas' },
  { id: 'ru-l6', title: 'Lesson 6 — Sawal Jawab', text: 'tumhara naam kya hai? mera naam ali hai. tum kahan rehte ho? main lahore mein rehta hun.' },
  { id: 'ru-l7', title: 'Lesson 7 — Numbers Ke Saath', text: 'mere paas 500 rupay hain. train subah 9 baje aati hai. us ne 100 mein se 95 number liye.' },
  { id: 'ru-l8', title: 'Lesson 8 — Daftar Ke Jumle', text: 'kal meeting das baje hai. file tayyar kar ke bhej dein. main aap ko email kar dun ga.' },
  { id: 'ru-l9', title: 'Lesson 9 — WhatsApp Style', text: 'kya hal hai? main theek hun. kal milte hain insha Allah. apna khayal rakhna. shukriya bhai.' },
  { id: 'ru-l10', title: 'Lesson 10 — Mukammal Paragraph', text: 'subah jaldi uthna sehat ke liye acha hota hai. rozana sair karne se badan taza rehta hai aur zehen bhi saaf hota hai.' }
];

var RU_PARAGRAPHS = [
  { id: 'ru-p1', title: 'Mera Sheher', text: 'mera sheher bohat purana aur mashhoor hai. yahan ke log mehmaan nawaz hain. bazaar mein har waqt roonaq rehti hai. mujhe apna sheher bohat pasand hai.' },
  { id: 'ru-p2', title: 'Kitabon Ki Dunya', text: 'kitabein insan ki behtareen dost hoti hain. jo shakhs kitabein parhta hai wo kabhi tanha nahi hota. har kitab aik nayi dunya ka darwaza kholti hai.' },
  { id: 'ru-p3', title: 'Mehnat Ka Phal', text: 'jo log mehnat karte hain wo zindagi mein zaroor kamyab hote hain. mehnat ka koi badal nahi hota. aaj ki mehnat kal ki kamyabi ki bunyad hai.' },
  { id: 'ru-p4', title: 'Technology Aur Hum', text: 'aaj kal har kaam mobile aur computer se hota hai. typing ki raftar achi ho to daftar ka kaam jaldi mukammal hota hai. is liye typing seekhna har kisi ke liye zaroori hai.' },
  { id: 'ru-p5', title: 'Dosti', text: 'sacha dost wo hai jo mushkil waqt mein saath de. dosti mein sachai aur bharosa sab se ahem hai. ache dost zindagi ki sab se bari daulat hain.' },
  { id: 'ru-p6', title: 'Subah Ki Sair', text: 'subah ki sair sehat ke liye bohat mufeed hai. taza hawa mein saans lene se dil khush hota hai. sair ke baad banda poora din taza dam rehta hai.' }
];


var RU_STORIES = [
  { id: 'ru-s1', title: 'Do Dost Aur Bhalu (Roman Urdu)', chapters: [
    { title: 'Part 1', text: 'do dost aik jungle se guzar rahe thay. raste mein aik bara darakht tha. dono ne wada kiya ke museebat mein aik doosre ka saath dein ge.' },
    { title: 'Part 2', text: 'achanak aik bhalu nazar aaya. aik dost darakht par charh gaya. doosra dost zameen par let gaya aur saans rok li. bhalu us ke qareeb aaya aur wapas chala gaya.' },
    { title: 'Part 3', text: 'darakht wale dost ne poochha ke bhalu ne kaan mein kya kaha. dost ne jawab diya ke museebat mein saath chorne wale par bharosa na karo. sacha dost wahi hai jo mushkil waqt mein kaam aaye.' }
  ]}
];

var ContentData = {
  EN_LESSONS: EN_LESSONS, EN_PARAGRAPHS: EN_PARAGRAPHS, EN_STORIES: EN_STORIES,
  UR_LESSONS: UR_LESSONS, UR_PARAGRAPHS: UR_PARAGRAPHS, UR_STORIES: UR_STORIES,
  RU_LESSONS: RU_LESSONS, RU_PARAGRAPHS: RU_PARAGRAPHS, RU_STORIES: RU_STORIES,
  COMMON_WORDS: COMMON_WORDS, QUOTES: QUOTES, QUOTES_RU: QUOTES_RU, CODE_SNIPPETS: CODE_SNIPPETS
};
if (typeof module !== 'undefined' && module.exports) module.exports = ContentData;
if (typeof window !== 'undefined') window.ContentData = ContentData;
