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

/* ---------------- v3.0 content: the Endless newspaper bank ----------------
 * Original newspaper-style paragraphs written for NUMI TYPE. Plain ASCII
 * only (straight apostrophes, no smart quotes) so every character can be
 * typed on a normal keyboard and normalizeForTyping() leaves them as-is. */
var EN_NEWS = [
  { id: 'en-n1', cat: 'News', title: 'City Library Opens Its Doors Again', text: 'The central library reopened on Monday after six months of repair work. Long queues formed before the doors opened, and students were the first to enter. The mayor said the building now has more seats, better light, and a new hall for children. A free reading week will be held next month, and school groups can book visits from Friday.' },
  { id: 'en-n2', cat: 'News', title: 'New Train Service Cuts Travel Time', text: 'A new express train between the two largest cities began service this week. The journey that once took nine hours now takes five, and tickets sold out on the first day. Railway officials said three more trains will be added before the winter holidays. Passengers praised the clean coaches and the quiet, smooth ride.' },
  { id: 'en-n3', cat: 'News', title: 'Village Builds Its Own Water Tank', text: 'Residents of a small farming village have built a large water tank with their own hands. Every family gave money, tools, or labour, and the work finished in just forty days. The tank will store rain water for the dry months. Elders say the project has brought the whole village closer together.' },
  { id: 'en-n4', cat: 'News', title: 'Schools Start Early This Year', text: 'Schools across the province will open one week early this year, the education department announced on Tuesday. The change is meant to give teachers more time to finish the course before the winter exams. Parents welcomed the news, though some asked for the summer break to be kept at the end of the year as before.' },
  { id: 'en-n5', cat: 'News', title: 'Old Bridge Declared Safe After Tests', text: 'Engineers have declared the old river bridge safe for traffic after a week of careful tests. The bridge, built ninety years ago, was closed last month when cracks were found in one pillar. Repair teams worked day and night, and heavy trucks may now cross again, though a speed limit of thirty will stay in place.' },
  { id: 'en-n6', cat: 'News', title: 'Farmers Market Gets a New Home', text: 'The weekly farmers market will move to the old parade ground from next month, the city council decided on Thursday. The new ground is twice as large and has space for four hundred stalls. Traders said the move will end the traffic jams that have troubled the market street for years.' },
  { id: 'en-n7', cat: 'News', title: 'Young Teacher Wins National Award', text: 'A young school teacher from a mountain town has won the national teaching award. She taught for five years in a one-room school and walked six miles every morning to reach her class. Her students say she makes every lesson feel like a story. She plans to use the prize money to build a small library.' },
  { id: 'en-s1', cat: 'Sports', title: 'Home Team Wins in the Final Over', text: 'The home team won a thrilling match on Sunday, scoring the winning runs in the very last over. The crowd stood and cheered as the final ball crossed the boundary. The young captain, playing only his tenth match, stayed calm under pressure and finished with an unbeaten sixty four runs to his name.' },
  { id: 'en-s2', cat: 'Sports', title: 'Marathon Record Broken at Dawn', text: 'A twenty three year old runner broke the city marathon record early on Sunday morning. She crossed the finish line in two hours and nineteen minutes, beating the old record by almost two minutes. Thousands of people lined the streets to watch, and local bands played at every major crossing along the route.' },
  { id: 'en-s3', cat: 'Sports', title: 'School Football Final Ends in Draw', text: 'The school football final ended in a two all draw after a match full of chances at both ends. The trophy will be shared this year, the organisers announced, after both captains agreed that a replay would clash with the exam week. Fans said it was the best final they had seen in years.' },
  { id: 'en-s4', cat: 'Sports', title: 'Veteran Bowler Announces Retirement', text: 'One of the most loved bowlers in the country has announced his retirement from international cricket. In a career of fifteen years he took more than four hundred wickets and led his team to two famous victories. He told reporters he wants to spend more time with his family and coach young players in his home town.' },
  { id: 'en-s5', cat: 'Sports', title: 'New Swimming Pool for Young Athletes', text: 'A new Olympic size swimming pool opened this week at the national sports centre. Coaches say the pool will help young swimmers train through the winter for the first time. On the opening day, fifty school children took part in a friendly race, and the youngest swimmer, aged nine, received the loudest cheer of the day.' },
  { id: 'en-s6', cat: 'Sports', title: 'Chess Champion Defends Her Title', text: 'The national chess champion defended her title on Saturday after a final game that lasted nearly five hours. Her opponent, a sixteen year old rising star, played bravely but lost a rook in the endgame. The champion praised the young player and said the future of the game in the country is bright.' },
  { id: 'en-s7', cat: 'Sports', title: 'Cyclists Race Through the Hills', text: 'More than two hundred cyclists took part in the annual hill race on Sunday. The course climbs three steep passes and is known as the hardest one day race in the region. The winner finished in just under four hours, raising his arms as he crossed the line in the small town square.' },
  { id: 'en-w1', cat: 'Weather', title: 'Heavy Rain Expected This Weekend', text: 'The weather office has warned of heavy rain across the northern districts this weekend. Rivers are already high after a week of showers, and farmers have been asked to protect stored grain. In the cities, drains are being cleared and rescue teams are on standby. The rain is expected to ease by Monday evening.' },
  { id: 'en-w2', cat: 'Weather', title: 'Heat Wave Grips the Southern Plains', text: 'A severe heat wave continues to grip the southern plains, with temperatures reaching forty six degrees in some towns. Hospitals have set up special wards for heat patients, and schools will close early until the weather changes. Doctors advise people to drink plenty of water and avoid the sun at midday.' },
  { id: 'en-w3', cat: 'Weather', title: 'First Snowfall of the Season', text: 'The first snowfall of the season covered the mountain valleys on Tuesday night. Roads to two high villages were closed by morning, and snow clearing machines were sent out before dawn. Children woke to a white world and rushed outside, while hotel owners said bookings for the winter season have doubled.' },
  { id: 'en-w4', cat: 'Weather', title: 'Monsoon Arrives Ten Days Early', text: 'The monsoon rains arrived ten days early this year, bringing relief after a long dry summer. The first showers fell on Thursday evening and continued through the night. Farmers welcomed the rain, saying their crops can now be sown on time. The weather office expects a normal season overall, with a few heavy spells in August.' },
  { id: 'en-w5', cat: 'Weather', title: 'Fog Delays Morning Flights', text: 'Thick fog delayed more than forty flights at the main airport on Wednesday morning. Passengers waited for hours as visibility dropped below fifty metres on the runways. By noon the fog had lifted and flights began to leave in quick order. The airport said extra staff were called in to help stranded travellers.' },
  { id: 'en-w6', cat: 'Weather', title: 'A Mild Winter Is Forecast', text: 'Forecasters say this winter will be milder than last year, with fewer frosty nights in the plains. Mountain areas will still see good snowfall, which is welcome news for the spring water supply. Energy officials expect lower demand for heating, though they advise households to keep warm clothes ready for sudden cold spells.' },
  { id: 'en-w7', cat: 'Weather', title: 'Storm Damages Crops Near the Coast', text: 'A strong coastal storm damaged banana and coconut crops in three districts on Friday night. Wind speeds crossed one hundred kilometres per hour, and many trees were uprooted. No deaths were reported, but hundreds of houses lost their roofs. The government has announced relief money for the affected families.' },
  { id: 'en-c1', cat: 'City Life', title: 'The Old Bazaar at Night', text: 'When the sun goes down, the old bazaar of the city comes alive. Lanterns glow above narrow lanes, and the smell of fresh bread and spices fills the air. Shopkeepers call out their prices, children weave between the stalls, and old friends meet for tea at the corner shop that has stood there for eighty years.' },
  { id: 'en-c2', cat: 'City Life', title: 'A Park Grows on a Rubbish Dump', text: 'Five years ago the land at the edge of the city was a rubbish dump. Today it is a green park with a lake, a running track, and three hundred trees. Volunteers planted every tree by hand. On weekends the park fills with families, and the morning walkers say it is now the best place in the city.' },
  { id: 'en-c3', cat: 'City Life', title: 'Street Library Runs on Trust', text: 'A small street library in the old town works on a simple rule: take a book, leave a book. There is no lock, no register, and no librarian, yet the shelves are always full. The retired teacher who started it says people protect what they love, and the whole street now treats the library as its own.' },
  { id: 'en-c4', cat: 'City Life', title: 'Night Buses Win Public Praise', text: 'The new night bus service has won praise from workers who finish late in the evening. Buses now run every half hour until two in the morning on the six busiest routes. Drivers say the buses are full on weekends, and the transport office is thinking of adding the same service in two more cities.' },
  { id: 'en-c5', cat: 'City Life', title: 'Rooftop Gardens Spread Across Town', text: 'More and more families in the city are growing vegetables on their rooftops. Tomatoes, chillies, and herbs grow in old crates and clay pots, watered each morning before work. A local group shares seeds and advice, and their monthly market sells rooftop honey from beehives kept above the busiest street in town.' },
  { id: 'en-c6', cat: 'City Life', title: 'The Last Handloom Weaver', text: 'In a small workshop behind the cloth market, the last handloom weaver of the city still works at his wooden loom. His shawls take ten days each and are prized across the country. Two young apprentices joined him this year, and he says with a smile that the sound of the loom will not fall silent yet.' },
  { id: 'en-c7', cat: 'City Life', title: 'Morning at the Fish Harbour', text: 'The fish harbour wakes long before the city. Boats return in the dark with their catch, and the auction begins as the first light touches the water. Buyers shout, gulls circle overhead, and by seven in the morning the best fish are already on their way to markets across the province.' },
  { id: 'en-sc1', cat: 'Science', title: 'Astronomers Find a Distant New World', text: 'Astronomers have discovered a planet about the size of Earth in the habitable zone of a nearby star. The planet, found with a ground based telescope, may have the right temperature for liquid water. Scientists say years of study lie ahead, but the discovery brings the search for life beyond Earth one step closer.' },
  { id: 'en-sc2', cat: 'Science', title: 'Bees Remember More Than We Thought', text: 'A new study shows that bees can remember the faces of flowers they visited days earlier and can even learn from watching other bees. The researchers trained bees to choose between pictures for a sugar reward. Their results suggest that even very small brains can solve problems we once thought needed large ones.' },
  { id: 'en-sc3', cat: 'Science', title: 'A Battery That Charges in Minutes', text: 'Engineers have built a battery that can charge to eighty percent in under ten minutes. The design uses a new material that lets energy flow faster without heating up. If the battery can be made cheaply, electric buses and cars could charge almost as quickly as filling a fuel tank today.' },
  { id: 'en-sc4', cat: 'Science', title: 'Ancient Forest Found Under the Sea', text: 'Divers have found the remains of a forest that grew ten thousand years ago, now lying under the sea. Tree stumps and roots stand on the seabed where a river valley once ran. Scientists are studying seeds preserved in the mud, hoping to learn how plants of that age survived a changing climate.' },
  { id: 'en-sc5', cat: 'Science', title: 'Sleep Helps the Brain Clean Itself', text: 'Doctors have found more evidence that deep sleep helps the brain wash away waste built up during the day. In the study, people who slept poorly for three nights scored worse on memory tests. The team says regular sleep may be one of the simplest ways to protect the mind as we grow older.' },
  { id: 'en-sc6', cat: 'Science', title: 'Robots Learn to Fold Laundry', text: 'It sounds simple, but folding clothes is one of the hardest jobs for a robot. A research team has now taught a two armed robot to fold a shirt in under a minute. The robot watches human hands, then practises thousands of times in a computer world before it ever touches real cloth.' },
  { id: 'en-sc7', cat: 'Science', title: 'River Water Cleans Itself Faster', text: 'A three year study of the great river has found that its water now cleans itself faster than it did a decade ago. The change began when factories were forced to treat their waste before releasing it. Fish numbers have doubled in the cleanest stretch, and swimmers have returned to two old bathing spots.' },
  { id: 'en-b1', cat: 'Business', title: 'Small Shops Join Hands Online', text: 'More than three hundred small shops in the city have joined a shared online market this year. Each shop keeps its own name and customers, but deliveries and payments are handled together. Owners say the system lets a tiny shop compete with large chains, and weekend sales have risen by a fifth.' },
  { id: 'en-b2', cat: 'Business', title: 'Textile Exports Rise Again', text: 'Textile exports rose for the third month in a row, the trade office reported on Friday. Cloth and garments remain the country biggest export earners, employing millions of workers. Mill owners credit new designs and faster shipping, though they warn that rising energy prices could slow the growth next year.' },
  { id: 'en-b3', cat: 'Business', title: 'A Bakery Chain Run by Its Workers', text: 'When the owner of a famous bakery retired, he sold the business to his own workers instead of a big company. Two years later the bakery has opened four new branches, and every worker receives a share of the yearly profit. Customers say the bread tastes the same, but the smiles are bigger.' },
  { id: 'en-b4', cat: 'Business', title: 'Farmers Sell Directly to Cities', text: 'A new scheme lets farmers sell vegetables directly to city buyers through a phone app, cutting out the middlemen. Farmers in the pilot districts earned thirty percent more last season. City families say the vegetables arrive fresher, and the transport office plans to extend the scheme to fruit and milk next.' },
  { id: 'en-b5', cat: 'Business', title: 'The Return of the Corner Shop', text: 'After years of decline, the small corner shop is coming back. Shoppers say they prefer a two minute walk and a friendly face to a long drive to a giant store. Retail experts note that corner shops now stock local brands and offer home delivery on a bicycle, keeping prices close to the big stores.' },
  { id: 'en-b6', cat: 'Business', title: 'Young Coders Build for Local Farms', text: 'A team of young programmers has built a low cost sensor that tells farmers when their fields need water. The device costs less than a bag of seed and sends a message to any simple phone. Five hundred farms now use it, and water use in the trial area has fallen by a quarter.' },
  { id: 'en-b7', cat: 'Business', title: 'Tourism Season Breaks Records', text: 'Hotels in the northern valleys report a record season, with rooms fully booked six weeks in advance. Most visitors came from within the country, travelling by road with their families. Local guides and drivers say earnings doubled, and the tourism office plans better roads and rest houses before next summer.' }
];

var RU_NEWS = [
  { id: 'ru-n1', cat: 'News', title: 'Sheher Mein Nayi Library Khul Gayi', text: 'sheher ki bari library chhe maah ki marammat ke baad dobara khul gayi hai. pehle din hi talib ilmon ki lambi qatar lag gayi. nayi library mein bachon ke liye alag hall aur parhne ke liye zyada jagah hai. agle maah wahan muft kitab haftah bhi manaya jayega.' },
  { id: 'ru-n2', cat: 'News', title: 'Tez Train Ne Safar Aasan Kar Diya', text: 'do baray shehron ke darmiyan nayi tez train shuru ho gayi hai. jo safar pehle nau ghante mein hota tha ab paanch ghante mein tay hota hai. pehle din saari ticket bik gayin. musafiron ne saaf suthri bogiyon aur pur sukoon safar ki bohat tareef ki.' },
  { id: 'ru-n3', cat: 'Sports', title: 'Aakhri Over Mein Jeet', text: 'ghar ki team ne itwar ko sansani khez match jeet liya. jeet ke liye darkaar runs aakhri over mein bane aur tamam shaiqeen khushi se jhoom uthe. naujawan kaptaan ne dabao mein pur sukoon reh kar na qabil e shikast chausath runs banaye.' },
  { id: 'ru-n4', cat: 'Sports', title: 'Marathon Ka Naya Record', text: 'ik naujawan khiladi ne sheher ki marathon ka purana record tor diya. us ne do ghante unnees minute mein race mukammal ki. hazaron log sarkon par khade ho kar daad dete rahe aur har mor par local band baje bajte rahe.' },
  { id: 'ru-n5', cat: 'Weather', title: 'Weekend Par Shadeed Barish Ka Imkaan', text: 'mehkma mosmiyat ne shamali ilaqon mein shadeed barish ki pesh goi ki hai. aik haftay ki barish se daryaon mein pani pehle hi zyada hai. kisaanon ko hidayat ki gayi hai ke wo apna anaaj mehfooz jagah par rakhein. peer tak mosam behtar hone ki umeed hai.' },
  { id: 'ru-n6', cat: 'Weather', title: 'Janoobi Ilaqon Mein Garmi Ki Lehar', text: 'janoobi medani ilaqon mein garmi ki shadeed lehar jaari hai. kuch shehron mein darja hararat chhiyalis degree tak pohanch gaya. hospitalon mein garmi ke mareezon ke liye khaas ward bana diye gaye hain. doctoron ka kehna hai ke zyada pani piyein aur dopahar ko dhoop mein na niklein.' },
  { id: 'ru-n7', cat: 'City Life', title: 'Purana Bazaar Raat Ko Jagmagata Hai', text: 'sooraj doobte hi sheher ka purana bazaar zinda ho jata hai. tang galiyon mein roshniyan jagmagati hain aur taza rooti aur masalon ki khushboo har taraf phail jati hai. dukaan dar apni qeematon ki sada lagate hain aur purane dost kone wali dukaan par chai peete hain.' },
  { id: 'ru-n8', cat: 'City Life', title: 'Kachray Wali Zameen Park Ban Gayi', text: 'paanch saal pehle sheher ke kinare wali zameen kachray ka dher thi. aaj wahan aik hara bhara park hai jismein jheel, dorne ka track aur teen so darakht hain. razakaron ne har darakht apne haathon se lagaya. ab ye park sheher ki sab se pasandeeda jagah ban gaya hai.' },
  { id: 'ru-n9', cat: 'Science', title: 'Shehad Ki Makhiyan Yaad Rakhti Hain', text: 'aik nayi tehqeeq se pata chala hai ke shehad ki makhiyan un phoolon ko dinon tak yaad rakh sakti hain jahan wo gayi theen. wo doosri makhiyon ko dekh kar bhi seekh sakti hain. sciencedanon ka kehna hai ke chhota sa dimagh bhi baray masail hal kar sakta hai.' },
  { id: 'ru-n10', cat: 'Science', title: 'Darya Ka Pani Pehle Se Saaf', text: 'teen saal ki tehqeeq ke baad maloom hua ke baray darya ka pani ab pehle se zyada tez saaf hota hai. ye tabdeeli us waqt aayi jab factory malikan ko apna ganda pani saaf kar ke chorne par majboor kiya gaya. saaf hisse mein machliyon ki tadaad dugni ho gayi hai.' },
  { id: 'ru-n11', cat: 'Business', title: 'Chhoti Dukaanein Online Mil Gayin', text: 'is saal sheher ki teen so se zyada chhoti dukaanein aik mushtarika online bazaar se jur gayi hain. har dukaan ka apna naam aur apne gahak hain, lekin delivery aur adayegi ka kaam mil kar hota hai. dukaan daron ka kehna hai ke ab chhoti dukaan bhi baray store se muqabla kar sakti hai.' },
  { id: 'ru-n12', cat: 'Business', title: 'Kisaan Seedha Sheher Ko Farokht', text: 'aik nayi scheme ke tehet kisaan phone app ke zariye apni sabziyan seedha sheher ke kharidaron ko bech sakte hain. darmiyani log khatam hone se kisaanon ko pichle season mein tees feesad zyada munafa mila. sheher ke khandanon ka kehna hai ke sabziyan zyada taza milti hain.' }
];

var UR_NEWS = [
  { id: 'ur-n1', cat: 'News', title: 'News — New Library', text: 'شہر کی بڑی لائبریری چھ ماہ کی مرمت کے بعد دوبارہ کھل گئی ہے۔ پہلے دن ہی طلبہ کی لمبی قطار لگ گئی۔ نئی عمارت میں بچوں کے لیے الگ ہال اور پڑھنے کی زیادہ جگہ ہے۔' },
  { id: 'ur-n2', cat: 'News', title: 'News — Fast Train', text: 'دو بڑے شہروں کے درمیان نئی تیز ٹرین شروع ہو گئی ہے۔ جو سفر پہلے نو گھنٹے میں ہوتا تھا اب پانچ گھنٹے میں طے ہوتا ہے۔ مسافروں نے صاف ستھری بوگیوں کی بہت تعریف کی۔' },
  { id: 'ur-n3', cat: 'Sports', title: 'Sports — The Final Over', text: 'گھر کی ٹیم نے آخری اوور میں جیت حاصل کر لی۔ جیت کے لیے درکار رنز آخری گیند پر بنے اور تمام شائقین خوشی سے جھوم اٹھے۔ نوجوان کپتان نے دباؤ میں پرسکون رہ کر اچھی بیٹنگ کی۔' },
  { id: 'ur-n4', cat: 'Weather', title: 'Weather — Heavy Rain', text: 'محکمہ موسمیات نے شمالی علاقوں میں شدید بارش کی پیش گوئی کی ہے۔ ایک ہفتے کی بارش سے دریاؤں میں پانی پہلے ہی زیادہ ہے۔ کسانوں کو ہدایت کی گئی ہے کہ وہ اپنا اناج محفوظ جگہ پر رکھیں۔' },
  { id: 'ur-n5', cat: 'Weather', title: 'Weather — First Snow', text: 'موسم کی پہلی برف باری نے پہاڑی وادیوں کو سفید کر دیا۔ دو اونچے گاؤں کی سڑکیں صبح تک بند رہیں۔ بچے سفید دنیا دیکھ کر خوش ہو گئے اور باہر کھیلنے نکل آئے۔' },
  { id: 'ur-n6', cat: 'City Life', title: 'City Life — The Old Bazaar', text: 'سورج ڈوبتے ہی شہر کا پرانا بازار زندہ ہو جاتا ہے۔ تنگ گلیوں میں روشنیاں جگمگاتی ہیں اور تازہ روٹی کی خوشبو ہر طرف پھیل جاتی ہے۔ پرانے دوست کونے والی دکان پر چائے پیتے ہیں۔' },
  { id: 'ur-n7', cat: 'Science', title: 'Science — Bees Remember', text: 'ایک نئی تحقیق سے پتا چلا ہے کہ شہد کی مکھیاں ان پھولوں کو دنوں تک یاد رکھ سکتی ہیں جہاں وہ گئی تھیں۔ وہ دوسری مکھیوں کو دیکھ کر بھی سیکھ سکتی ہیں۔ چھوٹا سا دماغ بھی بڑے مسائل حل کر سکتا ہے۔' },
  { id: 'ur-n8', cat: 'Business', title: 'Business — Small Shops', text: 'اس سال شہر کی تین سو سے زیادہ چھوٹی دکانیں ایک مشترکہ آن لائن بازار سے جڑ گئی ہیں۔ ہر دکان کا اپنا نام اور اپنے گاہک ہیں لیکن ڈیلیوری کا کام مل کر ہوتا ہے۔ دکانداروں کا کہنا ہے کہ اب چھوٹی دکان بھی بڑے اسٹور سے مقابلہ کر سکتی ہے۔' }
];

var ContentData = {
  EN_LESSONS: EN_LESSONS, EN_PARAGRAPHS: EN_PARAGRAPHS, EN_STORIES: EN_STORIES,
  UR_LESSONS: UR_LESSONS, UR_PARAGRAPHS: UR_PARAGRAPHS, UR_STORIES: UR_STORIES,
  RU_LESSONS: RU_LESSONS, RU_PARAGRAPHS: RU_PARAGRAPHS, RU_STORIES: RU_STORIES,
  COMMON_WORDS: COMMON_WORDS, QUOTES: QUOTES, QUOTES_RU: QUOTES_RU, CODE_SNIPPETS: CODE_SNIPPETS,
  EN_NEWS: EN_NEWS, RU_NEWS: RU_NEWS, UR_NEWS: UR_NEWS
};
if (typeof module !== 'undefined' && module.exports) module.exports = ContentData;
if (typeof window !== 'undefined') window.ContentData = ContentData;
