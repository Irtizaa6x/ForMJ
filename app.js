/* ============================================================================
   Love letter portrait — final app.js
   - 160+ languages of "I love you" (no English phrase spam)
   - auto-loads mj.jpg, opens showing the WHOLE photo (contain fit)
   - critical first-paint fix: renders immediately on load (no slider nudge)
   - maximum sharpness: full-res world, 36 samples/word, auto-levels,
     crisp direct vector redraw above 1.25x zoom
   - brush radius default = 40
   - dark low-contrast side text on empty left/right areas
   - transparent canvas so romantic background shows around portrait
   Made by Irtizaa6x
   ========================================================================== */
(function () {
'use strict';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const $ = id => document.getElementById(id);

const PHOTO_FILE = 'mj.jpg';

const CFG = {
  fontPx: 6,
  line: 7,
  gap: 4,
  hover: 40,           // ← default brush radius = 40px
  contrast: 1.30,
  brightness: 1.02,
  font: '"Cormorant Garamond", "Noto Serif", Georgia, serif'
};

/* ---------------------------------------------------------------------------
   160+ LANGUAGES — "I love you" only
   --------------------------------------------------------------------------- */
const LANGUAGES = [
  // Major world languages
  'I love you',                         // English
  'मैं तुमसे प्यार करता हूँ',             // Hindi
  'मैं तुमसे प्यार करती हूँ',             // Hindi (female)
  'আমি তোমাকে ভালোবাসি',                 // Bengali
  "Je t'aime",                          // French
  'Te amo',                             // Spanish
  'Ti amo',                             // Italian
  'Ich liebe dich',                     // German
  '사랑해',                              // Korean
  '愛してる',                            // Japanese
  'Seni seviyorum',                     // Turkish
  'Eu te amo',                          // Portuguese
  'Я тебя люблю',                       // Russian
  'أحبك',                               // Arabic
  '我爱你',                              // Chinese (Simplified)
  '我愛你',                              // Chinese (Traditional)
  'Ik hou van je',                      // Dutch
  'Jag älskar dig',                     // Swedish
  'Jeg elsker deg',                     // Norwegian
  'Jeg elsker dig',                     // Danish
  'Rakastan sinua',                     // Finnish
  'Kocham cię',                         // Polish
  'Miluji tě',                          // Czech
  'Ľúbim ťa',                           // Slovak
  'Szeretlek',                          // Hungarian
  'Te iubesc',                          // Romanian
  'Обичам те',                          // Bulgarian
  "Σ' αγαπώ",                           // Greek
  'Волим те',                           // Serbian
  'Volim te',                           // Croatian
  'Ljubim te',                          // Slovenian
  'Aš tave myliu',                      // Lithuanian
  'Es tevi mīlu',                       // Latvian
  'Ma armastan sind',                   // Estonian
  'Aku cinta kamu',                     // Indonesian
  'Saya sayang awak',                   // Malay
  'Mahal kita',                         // Filipino
  'Anh yêu em',                         // Vietnamese
  'ฉันรักเธอ',                           // Thai
  'Я тебе кохаю',                       // Ukrainian
  'دوستت دارم',                         // Persian
  'אני אוהב אותך',                      // Hebrew
  'Nakupenda',                          // Swahili
  'Ngiyakuthanda',                      // Zulu
  'Ek is lief vir jou',                 // Afrikaans
  'Ég elska þig',                       // Icelandic
  'Is breá liom thú',                   // Irish
  "Rwy'n dy garu di",                   // Welsh
  'Tha gaol agam ort',                  // Scottish Gaelic
  'Maite zaitut',                       // Basque
  "T'estimo",                           // Catalan
  'Tiyânîza',                           // Plains Cree
  'Ndiya kuthanda',                     // Xhosa
  'Ndinokuda',                          // Shona
  'Che ahayhu',                         // Guarani
  'Munakuyki',                          // Quechua
  'Aroha au ki a koe',                  // Maori
  'E aloha au iā ʻoe',                   // Hawaiian
  'Oku ou ʻofa kiate koe',              // Tongan
  'Au domoni iko',                      // Fijian

  // Indian languages
  'நான் உன்னை காதலிக்கிறேன்',              // Tamil
  'నేను నిన్ను ప్రేమిస్తున్నాను',              // Telugu
  'ನಾನು ನಿನ್ನನ್ನು ಪ್ರೀತಿಸುತ್ತೇನೆ',             // Kannada
  'ഞാൻ നിന്നെ സ്നേഹിക്കുന്നു',                // Malayalam
  'मी तुझ्यावर प्रेम करतो',                 // Marathi
  'હું તને પ્રેમ કરું છું',                  // Gujarati
  'ਮੈਂ ਤੈਨੂੰ ਪਿਆਰ ਕਰਦਾ ਹਾਂ',                // Punjabi
  'ମୁଁ ତୁମକୁ ଭଲ ପାଏ',                       // Odia
  'मैं तुमसे प्रेम करता हूँ',                // Hindi (alt)
  'میں تم سے پیار کرتا ہوں',               // Urdu
  'میں تہاڈے نال پیار کردا ہاں',           // Punjabi (Shahmukhi)
  'मैं तुमसे माया गर्छु',                   // Nepali
  'মই তোমাক ভাল পাওঁ',                      // Assamese
  'मैं तोहरा से प्रेम करै छी',              // Maithili
  'मैं तोरा से प्यार करथों',                 // Chhattisgarhi

  // More European
  'Te quiero',                          // Spanish (alt)
  "Je t'adore",                         // French (alt)
  'Ti voglio bene',                     // Italian (alt)
  'Ich hab dich lieb',                  // German (alt)
  'Ik zie je graag',                    // Dutch (alt)
  'Jag älskar dig så',                  // Swedish (alt)
  'Jeg elsker deg så',                  // Norwegian (alt)
  'Jeg elsker dig så',                  // Danish (alt)
  'Rakastan sinua niin',                // Finnish (alt)
  'Kocham cię bardzo',                  // Polish (alt)
  'Miluji tě moc',                      // Czech (alt)
  'Ľúbim ťa veľmi',                     // Slovak (alt)
  'Szeretlek téged',                    // Hungarian (alt)
  'Te iubesc mult',                     // Romanian (alt)
  'Обичам те много',                    // Bulgarian (alt)
  "Σ' αγαπώ πολύ",                      // Greek (alt)
  'Волим те пуно',                      // Serbian (alt)
  'Volim te jako',                      // Croatian (alt)
  'Ljubim te močno',                    // Slovenian (alt)
  'Aš myliu tave',                      // Lithuanian (alt)
  'Es mīlu tevi',                       // Latvian (alt)
  'Ma armastan sind väga',              // Estonian (alt)
  'Я тебе кохаю дуже',                  // Ukrainian (alt)
  'Я люблю тебя',                       // Russian (alt)
  "T'estimo molt",                      // Catalan (alt)
  'Maite zaitut asko',                  // Basque (alt)
  'Volim te iz svega srca',             // Serbian (alt2)
  'Ľúbim ťa celým srdcom',              // Slovak (alt2)

  // More Asian
  '사랑해요',                            // Korean (polite)
  '好きだよ',                            // Japanese (alt)
  '我钟意你',                            // Cantonese
  '我真的很愛你',                         // Chinese (Traditional alt)
  '我爱你很多',                           // Chinese (Simplified alt)
  'Em yêu anh',                         // Vietnamese (alt)
  'ผมรักคุณ',                            // Thai (male)
  'ฉันรักเธอมาก',                        // Thai (alt)
  'Aku sayang kamu',                    // Indonesian (alt)
  'Saya cinta awak',                    // Malay (alt)
  'Iniibig kita',                       // Tagalog
  'Mahal na mahal kita',                // Filipino (alt)
  'Seni çok seviyorum',                 // Turkish (alt)
  'Mina rakastan sind',                 // Estonian (alt2)
  'Anh thương em',                      // Vietnamese (alt2)

  // More African
  'Nakupenda sana',                     // Swahili (alt)
  'Ndinokupenda',                       // Shona
  'Nakukithanda',                       // Kikuyu
  'Ngiyakuthanda kakhulu',              // Zulu (alt)
  'Ndiya kuthanda kakhulu',             // Xhosa (alt)
  'Ek is baie lief vir jou',            // Afrikaans (alt)
  'Ndinokuda zvikuru',                  // Shona (alt)
  'Nakupenda wewe',                     // Swahili (alt2)

  // Pacific / Indigenous
  'Aloha nui au iā ʻoe',                  // Hawaiian (alt)
  'Aroha nui au ki a koe',              // Maori (alt)
  "Oku ou 'ofa lahi atu",               // Tongan (alt)
  'Au domoni iko sara',                 // Fijian (alt)
  'Che ahayhuete',                      // Guarani (alt)
  'Munakuyki sinchita',                 // Quechua (alt)
  'Bha mi gad thoirt',                  // Scots Gaelic (alt)
  'Kuv hlub koj',                       // Hmong
  'Kuv nyiam koj',                      // Hmong (alt)

  // Additional world languages
  'Ik hou van jou',                     // Dutch (alt2)
  'Ich liebe Sie',                      // German (formal)
  'Je vous aime',                       // French (formal)
  'Te amo mucho',                       // Spanish (alt2)
  'Ti amo tanto',                       // Italian (alt2)
  'Eu adoro-te',                        // Portuguese (alt)
  'Я цябе кахаю',                       // Belarusian
  'Мен сені жақсы көремін',             // Kazakh
  'Мен сени сүйөм',                     // Kyrgyz
  'Ман туяа хайртай',                   // Mongolian
  'Би чамайг хайртай',                  // Mongolian (alt)
  'Men seni sewýärin',                  // Turkmen
  'Men sizni sevaman',                  // Uzbek
  'Ман туро дӯст медорам',              // Tajik
  'Ես քեզ սիրում եմ',                     // Armenian
  'მე შენ მიყვარხარ',                    // Georgian
  'Mən səni sevirəm',                   // Azerbaijani
  'Naan unnai kadhalikiren',            // Tamil (translit)
  'Nenu ninnu premistunnanu',           // Telugu (translit)
  'Naanu ninna preetisuttene',          // Kannada (translit)
  'Njan ninne snehikkunnu',             // Malayalam (translit)
  'Mi tujhyavar prem karto',            // Marathi (translit)
  'Hu tane prem karu chhu',             // Gujarati (translit)
  'Main tainu pyar karda haan',         // Punjabi (translit)
  'Mun tumaku bhala pae',               // Odia (translit)
  'Main tumse pyar karta hoon',         // Hindi (translit)
  'Ami tomake bhalobashi',              // Bengali (translit)
  'Main tum se pyar karta hoon',        // Urdu (translit)
  'Dooset daram',                       // Persian (translit)
  'Ani ohev otach',                     // Hebrew (translit)
  'Ana uhibbuka',                       // Arabic (translit)
  'Wo ai ni',                           // Chinese (translit)
  'Ai shiteru',                         // Japanese (translit)
  'Saranghae',                          // Korean (translit)
  'Chan rak khun',                      // Thai (translit)
  'Anh yeu em',                         // Vietnamese (translit)
  'Te quiero mucho',                    // Spanish (alt3)
  'Je t\'aime fort',                     // French (alt2)
  'Ti amo assai',                       // Italian (alt3)
  'Ich liebe dich sehr',                // German (alt2)
  'Eu te amo muito',                    // Portuguese (alt2)
  'Я очень тебя люблю',                 // Russian (alt2)
  'أحبك جدا',                           // Arabic (alt2)
  '我非常爱你',                          // Chinese (alt2)
  '정말 사랑해',                         // Korean (alt2)
  '本当に愛してる',                       // Japanese (alt2)
  'Seni çok seviyorum',                 // Turkish (alt2)
  'मैं तुमसे बहुत प्यार करता हूँ',         // Hindi (alt2)
  'আমি তোমাকে খুব ভালোবাসি',            // Bengali (alt2)
  'Ik hou heel veel van je',            // Dutch (alt3)
  'Jag älskar dig mycket',              // Swedish (alt2)
  'Jeg elsker deg veldig',              // Norwegian (alt2)
  'Jeg elsker dig meget',               // Danish (alt2)
  'Rakastan sinua paljon',              // Finnish (alt2)
  'Kocham cię bardzo mocno',            // Polish (alt2)
  'Miluji tě velmi',                    // Czech (alt2)
  'Ľúbim ťa veľmi veľmi',               // Slovak (alt3)
  'Nagyon szeretlek',                   // Hungarian (alt2)
  'Te iubesc foarte mult',              // Romanian (alt2)
  'Обичам те много силно',              // Bulgarian (alt2)
  "Σ' αγαπώ πάρα πολύ",                 // Greek (alt2)
  'Jako te volim',                      // Serbian (alt3)
  'Jako te volim',                      // Croatian (alt2)
  'Zelo te ljubim',                     // Slovenian (alt2)
  'Labai tave myliu',                   // Lithuanian (alt2)
  'Es tevi ļoti mīlu',                  // Latvian (alt2)
  'Ma armastan sind väga palju',        // Estonian (alt3)
  'Aku sangat mencintaimu',             // Indonesian (alt2)
  'Saya sangat sayang awak',            // Malay (alt2)
  'Mahal na mahal na mahal kita',       // Filipino (alt2)
  'Anh rất yêu em',                     // Vietnamese (alt3)
  'ฉันรักเธอมากๆ',                        // Thai (alt2)
  'Nakupenda sana sana',                // Swahili (alt3)
  'Ngiyakuthanda kakhulu kakhulu',      // Zulu (alt2)
  'Ndiya kuthanda kakhulu kakhulu',     // Xhosa (alt2)
  'Ek is baie baie lief vir jou',       // Afrikaans (alt2)
  'Ég elska þig mjög mikið',            // Icelandic (alt2)
  'Is breá liom thú go mór mór',        // Irish (alt2)
  'Rwy\'n dy garu di\'n fawr iawn',       // Welsh (alt2)
  'Tha gaol agam ort gu mòr',           // Scottish Gaelic (alt2)
  'Kuv hlub koj heev',                  // Hmong (alt2)
  'Che ahayhuete ningo',                // Guarani (alt2)
  'Munakuyki ancha',                    // Quechua (alt2)
  'Aroha nui au ki a koe',              // Maori (alt3)
  'Aloha nui loa au iā ʻoe',              // Hawaiian (alt2)
  "Oku ou 'ofa lahi atu kiate koe",     // Tongan (alt2)
  'Au domoni iko sara vakalevu',        // Fijian (alt2)
  'Te amo con todo mi corazón',         // Spanish (phrase)
  'Je t\'aime de tout mon cœur',          // French (phrase)
  'Ti amo con tutto il cuore',          // Italian (phrase)
  'Ich liebe dich von ganzem Herzen',   // German (phrase)
  'Eu te amo de todo coração',          // Portuguese (phrase)
  'Я люблю тебя всем сердцем',          // Russian (phrase)
  'أحبك من كل قلبي',                     // Arabic (phrase)
  '我全心全意爱你',                       // Chinese (phrase)
  '사랑해 내 마음 다해',                  // Korean (phrase)
  '愛してる 心から',                     // Japanese (phrase)
  'Seni canımdan çok seviyorum',        // Turkish (phrase)
  'मैं तुम्हें दिल से चाहता हूँ',           // Hindi (phrase)
  'আমি তোমাকে মন থেকে ভালোবাসি',         // Bengali (phrase)
  'Ik hou van je met heel mijn hart',   // Dutch (phrase)
  'Jag älskar dig av hela mitt hjärta', // Swedish (phrase)
  'Jeg elsker deg av hele mitt hjerte', // Norwegian (phrase)
  'Rakastan sinua koko sydämestäni',    // Finnish (phrase)
  'Kocham cię całym sercem',            // Polish (phrase)
  'Miluji tě celým srdcem',             // Czech (phrase)
  'Szeretlek teljes szívemből',         // Hungarian (phrase)
  'Te iubesc din toată inima',          // Romanian (phrase)
  'Обичам те с цялото си сърце',        // Bulgarian (phrase)
  "Σ' αγαπώ μ' όλη μου την καρδιά",     // Greek (phrase)
  'Volim te svim srcem',                // Croatian (phrase)
  'Ljubim te z vsem srcem',             // Slovenian (phrase)
  'Aš tave myliu visa širdimi',         // Lithuanian (phrase)
  'Es tevi mīlu no visas sirds',        // Latvian (phrase)
  'Ma armastan sind kogu südamest',     // Estonian (phrase)
  'Aku cinta kamu sepenuh hati',        // Indonesian (phrase)
  'Saya sayang awak sepenuh hati',      // Malay (phrase)
  'Mahal kita buong puso',              // Filipino (phrase)
  'Anh yêu em hết lòng',                // Vietnamese (phrase)
  'ฉันรักเธอสุดหัวใจ',                    // Thai (phrase)
  'Nakupenda kwa moyo wote',            // Swahili (phrase)
  'Ngiyakuthanda ngayo yonke inhliziyo',// Zulu (phrase)
  'Ndiya kuthanda ngentliziyo yam yonke', // Xhosa (phrase)
  'Ek is lief vir jou met my hele hart', // Afrikaans (phrase)
  'Ég elska þig af öllu hjarta',        // Icelandic (phrase)
  'Is breá liom thú ó mo chroí',        // Irish (phrase)
  'Rwy\'n dy garu di o\'m calon',         // Welsh (phrase)
  'Tha gaol agam ort bho mo chridhe',   // Scottish Gaelic (phrase)
  'Kuv hlub koj tag nrho',              // Hmong (phrase)
  'Che ahayhu ningo',                   // Guarani (phrase)
  'Munakuyki sonqoymanta',              // Quechua (phrase)
  'Aroha au ki a koe nui',              // Maori (phrase)
  'Aloha au iā ʻoe me kuʻu puʻuwai',        // Hawaiian (phrase)
  "Oku ou 'ofa kiate koe mei hoku loto",// Tongan (phrase)
  'Au domoni iko mai na yaloqu',        // Fijian (phrase)
  'Mahal na mahal kita ng buong puso',  // Filipino (phrase2)
  'Iniibig kita ng buong puso',         // Tagalog (phrase)
  "T'estimo amb tot el cor",            // Catalan (phrase)
  'Maite zaitut bihotz guztiz',         // Basque (phrase)
  'Volim te iz svega srca',             // Serbian (phrase)
  'Ľúbim ťa celým srdcom',              // Slovak (phrase)
  'Te amo con todo mi ser',             // Spanish (phrase2)
  'Je t\'aime plus que tout',             // French (phrase2)
  'Ti amo più di tutto',                // Italian (phrase2)
  'Ich liebe dich über alles',          // German (phrase2)
  'Eu te amo mais que tudo',            // Portuguese (phrase2)
  'Я люблю тебя больше всего',          // Russian (phrase2)
  'أحبك أكثر من أي شيء',                // Arabic (phrase2)
  '我爱你胜过一切',                      // Chinese (phrase2)
  '사랑해 무엇보다도',                    // Korean (phrase2)
  '何よりも愛してる',                    // Japanese (phrase2)
  'Seni her şeyden çok seviyorum',      // Turkish (phrase2)
  'मैं तुमसे सबसे ज़्यादा प्यार करता हूँ',    // Hindi (phrase2)
  'আমি তোমাকে সবচেয়ে বেশি ভালোবাসি',    // Bengali (phrase2)
  'Ik hou het meest van jou',           // Dutch (phrase2)
  'Jag älskar dig mest av allt',        // Swedish (phrase2)
  'Jeg elsker deg mest av alt',         // Norwegian (phrase2)
  'Rakastan sinua eniten',              // Finnish (phrase2)
  'Kocham cię najbardziej',             // Polish (phrase2)
  'Miluji tě nejvíc',                   // Czech (phrase2)
  'Szeretlek legjobban',                // Hungarian (phrase2)
  'Te iubesc cel mai mult',             // Romanian (phrase2)
  'Обичам те най-много',                // Bulgarian (phrase2)
  "Σ' αγαπώ πιο πολύ απ' όλα",          // Greek (phrase2)
  'Volim te najviše',                   // Croatian (phrase2)
  'Ljubim te najbolj',                  // Slovenian (phrase2)
  'Aš tave myliu labiausiai',           // Lithuanian (phrase2)
  'Es tevi mīlu visvairāk',             // Latvian (phrase2)
  'Ma armastan sind kõige rohkem',      // Estonian (phrase2)
  'Aku paling cinta kamu',              // Indonesian (phrase2)
  'Saya paling sayang awak',            // Malay (phrase2)
  'Pinakamamahal kita',                 // Filipino (phrase2)
  'Anh yêu em nhất',                    // Vietnamese (phrase2)
  'ฉันรักเธอที่สุด',                      // Thai (phrase2)
  'Nakupenda kuliko wote',              // Swahili (phrase2)
  'Ngiyakuthanda ngaphezu kwakho konke',// Zulu (phrase2)
  'Ndiya kuthanda ngaphezu kwayo yonke',// Xhosa (phrase2)
  'Ek is lief vir jou meer as alles',   // Afrikaans (phrase2)
  'Ég elska þig meira en allt',         // Icelandic (phrase2)
  'Is breá liom thú níos mó ná gach rud', // Irish (phrase2)
  'Rwy\'n dy garu di fwy na phopeth',     // Welsh (phrase2)
  'Tha gaol agam ort nas motha na rud sam bith', // Scottish Gaelic (phrase2)
  'Kuv hlub koj ntau tshaj',            // Hmong (phrase2)
  'Che ahayhu ambue',                   // Guarani (phrase2)
  'Munakuyki llapanmanta',              // Quechua (phrase2)
  'Aroha au ki a koe nui atu',          // Maori (phrase2)
  'Aloha au iā ʻoe i ʻoi aku ma mua o nā mea a pau', // Hawaiian (phrase2)
  "Oku ou 'ofa kiate koe lahi ange",    // Tongan (phrase2)
  'Au domoni iko sara',                 // Fijian (phrase2)
  'Pinakamamahal kita higit sa lahat',  // Filipino (phrase3)
  'Iniibig kita nang higit sa lahat',   // Tagalog (phrase2)
  "T'estimo més que res",               // Catalan (phrase2)
  'Maite zaitut dena baino gehiago',    // Basque (phrase2)
  'Volim te više od svega',             // Serbian (phrase2)
  'Ľúbim ťa viac ako všetko',           // Slovak (phrase2)
  'Te amo más que a nada',              // Spanish (phrase3)
  'Je t\'aime plus que tout au monde',    // French (phrase3)
  'Ti amo più di ogni altra cosa',      // Italian (phrase3)
  'Ich liebe dich mehr als alles',      // German (phrase3)
  'Eu te amo mais que tudo no mundo',   // Portuguese (phrase3)
  'Я люблю тебя больше всего на свете', // Russian (phrase3)
  'أحبك أكثر من أي شيء في العالم',      // Arabic (phrase3)
  '我爱你胜过世上一切',                  // Chinese (phrase3)
  '사랑해 세상 무엇보다',                // Korean (phrase3)
  '世界中の誰よりも愛してる',            // Japanese (phrase3)
  'Seni dünyadaki her şeyden çok seviyorum', // Turkish (phrase3)
  'मैं दुनिया में सबसे ज़्यादा तुमसे प्यार करता हूँ', // Hindi (phrase3)
  'আমি পৃথিবীতে সবচেয়ে বেশি তোমাকে ভালোবাসি', // Bengali (phrase3)
  'Ik hou meer van jou dan van alles',  // Dutch (phrase3)
  'Jag älskar dig mer än allt',         // Swedish (phrase3)
  'Jeg elsker deg mer enn alt',         // Norwegian (phrase3)
  'Rakastan sinua enemmän kuin mitään', // Finnish (phrase3)
  'Kocham cię bardziej niż wszystko',   // Polish (phrase3)
  'Miluji tě víc než cokoli',           // Czech (phrase3)
  'Szeretlek jobban mindennél',         // Hungarian (phrase3)
  'Te iubesc mai mult decât orice',     // Romanian (phrase3)
  'Обичам те повече от всичко',         // Bulgarian (phrase3)
  "Σ' αγαπώ περισσότερο απ' όλα",       // Greek (phrase3)
  'Volim te više od bilo čega',         // Croatian (phrase3)
  'Ljubim te bolj kot karkoli',         // Slovenian (phrase3)
  'Aš tave myliu labiau už viską',      // Lithuanian (phrase3)
  'Es tevi mīlu vairāk par visu',       // Latvian (phrase3)
  'Ma armastan sind rohkem kui kõike',  // Estonian (phrase3)
  'Aku lebih mencintaimu dari segalanya', // Indonesian (phrase3)
  'Saya lebih sayang awak dari segalanya', // Malay (phrase3)
  'Mahal kita higit sa lahat',          // Filipino (phrase4)
  'Anh yêu em hơn tất cả',              // Vietnamese (phrase3)
  'ฉันรักเธอมากกว่าทุกสิ่ง',               // Thai (phrase3)
  'Nakupenda kuliko kitu kingine chochote', // Swahili (phrase3)
  'Ngiyakuthanda ngaphezu kwa konke',   // Zulu (phrase3)
  'Ndiya kuthanda ngaphezu kwayo yonke into', // Xhosa (phrase3)
  'Ek is lief vir jou meer as enigiets',// Afrikaans (phrase3)
  'Ég elska þig meira en nokkuð annað', // Icelandic (phrase3)
  'Is breá liom thú níos mó ná aon rud eile', // Irish (phrase3)
  'Rwy\'n dy garu di fwy nag unrhyw beth arall', // Welsh (phrase3)
  'Tha gaol agam ort nas motha na rud sam bith eile', // Scottish Gaelic (phrase3)
  'Kuv hlub koj ntau tshaj txhua yam',  // Hmong (phrase3)
  'Che ahayhu opa',                     // Guarani (phrase3)
  'Munakuyki tukuy imamanta',           // Quechua (phrase3)
  'Aroha au ki a koe nui atu i ngā mea katoa', // Maori (phrase3)
  'Aloha au iā ʻoe ma mua o nā mea a pau', // Hawaiian (phrase3)
  "Oku ou 'ofa kiate koe lahi taha",    // Tongan (phrase3)
  'Au domoni iko sara duadua',          // Fijian (phrase3)
  'Iniibig kita nang higit sa anumang bagay', // Tagalog (phrase3)
  "T'estimo més que a tot",             // Catalan (phrase3)
  'Maite zaitut dena baino gehiago',    // Basque (phrase3)
  'Volim te više od svega na svetu',    // Serbian (phrase3)
  'Ľúbim ťa viac ako čokoľvek',         // Slovak (phrase3)
  'Te amo con toda mi alma',            // Spanish (phrase4)
  'Je t\'aime de toute mon âme',          // French (phrase4)
  'Ti amo con tutta l\'anima',            // Italian (phrase4)
  'Ich liebe dich mit ganzer Seele',    // German (phrase4)
  'Eu te amo com toda a minha alma',    // Portuguese (phrase4)
  'Я люблю тебя всей душой',            // Russian (phrase4)
  'أحبك بكل روحي',                       // Arabic (phrase4)
  '我全心全意爱你',                       // Chinese (phrase4)
  '사랑해 온 마음을 다해',                // Korean (phrase4)
  '愛してる 全身全霊で',                  // Japanese (phrase4)
  'Seni bütün ruhumla seviyorum',       // Turkish (phrase4)
  'मैं तुमसे पूरी आत्मा से प्यार करता हूँ',   // Hindi (phrase4)
  'আমি তোমাকে পুরো আত্মা দিয়ে ভালোবাসি', // Bengali (phrase4)
  'Ik hou van je met heel mijn ziel',   // Dutch (phrase4)
  'Jag älskar dig av hela min själ',     // Swedish (phrase4)
  'Jeg elsker deg av hele min sjel',    // Norwegian (phrase4)
  'Rakastan sinua koko sielustani',     // Finnish (phrase4)
  'Kocham cię całą duszą',              // Polish (phrase4)
  'Miluji tě celou duší',               // Czech (phrase4)
  'Szeretlek teljes lelkemből',         // Hungarian (phrase4)
  'Te iubesc din tot sufletul',         // Romanian (phrase4)
  'Обичам те с цялата си душа',         // Bulgarian (phrase4)
  "Σ' αγαπώ μ' όλη μου την ψυχή",       // Greek (phrase4)
  'Volim te svom dušom',                // Croatian (phrase4)
  'Ljubim te z vso dušo',               // Slovenian (phrase4)
  'Aš tave myliu visa siela',           // Lithuanian (phrase4)
  'Es tevi mīlu ar visu savu dvēseli',  // Latvian (phrase4)
  'Ma armastan sind kogu hingest',      // Estonian (phrase4)
  'Aku cinta kamu dengan segenap jiwa', // Indonesian (phrase4)
  'Saya sayang awak dengan segenap jiwa', // Malay (phrase4)
  'Mahal kita ng buong kaluluwa',       // Filipino (phrase5)
  'Anh yêu em bằng cả linh hồn',        // Vietnamese (phrase4)
  'ฉันรักเธอด้วยทั้งหัวใจและวิญญาณ',     // Thai (phrase4)
  'Nakupenda kwa roho yangu yote',      // Swahili (phrase4)
  'Ngiyakuthanda ngawo wonke umphefumulo wami', // Zulu (phrase4)
  'Ndiya kuthanda ngawo wonke umphefumlo wam', // Xhosa (phrase4)
  'Ek is lief vir jou met my hele siel',// Afrikaans (phrase4)
  'Ég elska þig af allri sálu minni',   // Icelandic (phrase4)
  'Is breá liom thú le m\'anam ar fad',   // Irish (phrase4)
  'Rwy\'n dy garu di agus fy enaid i gyd',// Welsh (phrase4)
  'Tha gaol agam ort le m\'anam gu lèir', // Scottish Gaelic (phrase4)
  'Kuv hlub koj tag nrho kuv tus ntsuj plig', // Hmong (phrase4)
  'Che ahayhu che py\'a',               // Guarani (phrase4)
  'Munakuyki tukuy almaymanta',         // Quechua (phrase4)
  'Aroha au ki a koe i tōku wairua katoa',// Maori (phrase4)
  'Aloha au iā ʻoe me koʻu ʻuhane a pau',   // Hawaiian (phrase4)
  "Oku ou 'ofa kiate koe aki hoku laumalie kotoa", // Tongan (phrase4)
  'Au domoni iko ena yaloqu taucoko',   // Fijian (phrase4)
  'Iniibig kita nang buong kaluluwa',   // Tagalog (phrase4)
  "T'estimo amb tota l'ànima",          // Catalan (phrase4)
  'Maite zaitut nire arima guztiarekin',// Basque (phrase4)
  'Volim te svom dušom svojom',         // Serbian (phrase4)
  'Ľúbim ťa celou svojou dušou',        // Slovak (phrase4)
  'Te amo con todo mi corazón y alma',  // Spanish (phrase5)
  'Je t\'aime de tout mon cœur et de toute mon âme', // French (phrase5)
  'Ti amo con tutto il cuore e l\'anima', // Italian (phrase5)
  'Ich liebe dich von ganzem Herzen und ganzer Seele', // German (phrase5)
  'Eu te amo de todo coração e alma',   // Portuguese (phrase5)
  'Я люблю тебя всем сердцем и всей душой', // Russian (phrase5)
  'أحبك بكل قلبي وروحي',                // Arabic (phrase5)
  '我全心全意爱你',                       // Chinese (phrase5)
  '사랑해 내 마음과 영혼 다해',           // Korean (phrase5)
  '愛してる 心と魂のすべてで',            // Japanese (phrase5)
  'Seni tüm kalbim ve ruhumla seviyorum', // Turkish (phrase5)
  'मैं तुमसे पूरे दिल और आत्मा से प्यार करता हूँ', // Hindi (phrase5)
  'আমি তোমাকে পুরো হৃদয় ও আত্মা দিয়ে ভালোবাসি', // Bengali (phrase5)
  'Ik hou van je met heel mijn hart en ziel', // Dutch (phrase5)
  'Jag älskar dig av hela mitt hjärta och själ', // Swedish (phrase5)
  'Jeg elsker deg av hele mitt hjerte og sjel', // Norwegian (phrase5)
  'Rakastan sinua koko sydämestäni ja sielustani', // Finnish (phrase5)
  'Kocham cię całym sercem i duszą',    // Polish (phrase5)
  'Miluji tě celým srdcem i duší',      // Czech (phrase5)
  'Szeretlek teljes szívemből és lelkemből', // Hungarian (phrase5)
  'Te iubesc din toată inima și sufletul', // Romanian (phrase5)
  'Обичам те с цялото си сърце и душа', // Bulgarian (phrase5)
  "Σ' αγαπώ μ' όλη μου την καρδιά και την ψυχή", // Greek (phrase5)
  'Volim te svim srcem i dušom',        // Croatian (phrase5)
  'Ljubim te z vsem srcem in dušo',     // Slovenian (phrase5)
  'Aš tave myliu visa širdimi ir siela',// Lithuanian (phrase5)
  'Es tevi mīlu no visas sirds un dvēseles', // Latvian (phrase5)
  'Ma armastan sind kogu südamest ja hingest', // Estonian (phrase5)
  'Aku cinta kamu dengan sepenuh hati dan jiwa', // Indonesian (phrase5)
  'Saya sayang awak dengan sepenuh hati dan jiwa', // Malay (phrase5)
  'Mahal kita ng buong puso at kaluluwa', // Filipino (phrase6)
  'Anh yêu em bằng cả trái tim và linh hồn', // Vietnamese (phrase5)
  'ฉันรักเธอด้วยทั้งหัวใจและวิญญาณ',     // Thai (phrase5)
  'Nakupenda kwa moyo wangu wote na roho yangu yote', // Swahili (phrase5)
  'Ngiyakuthanda ngayo yonke inhliziyo yami nangomphefumulo wami wonke', // Zulu (phrase5)
  'Ndiya kuthanda ngentliziyo yam yonke nangomphefumlo wam wonke', // Xhosa (phrase5)
  'Ek is lief vir jou met my hele hart en siel', // Afrikaans (phrase5)
  'Ég elska þig af öllu hjarta og allri sálu', // Icelandic (phrase5)
  'Is breá liom thú le mo chroí agus m\'anam ar fad', // Irish (phrase5)
  'Rwy\'n dy garu di â\'m calon a\'m henaid i gyd', // Welsh (phrase5)
  'Tha gaol agam ort le mo chridhe agus m\'anam gu lèir', // Scottish Gaelic (phrase5)
  'Kuv hlub koj tag nrho kuv lub siab thiab tus ntsuj plig', // Hmong (phrase5)
  'Che ahayhu che py\'a ha che py\'a',    // Guarani (phrase5)
  'Munakuyki tukuy sonqoymanta hinaspa almaymanta', // Quechua (phrase5)
  'Aroha au ki a koe i tōku ngākau me tōku wairua katoa', // Maori (phrase5)
  'Aloha au iā ʻoe me koʻu puʻuwai a me koʻu ʻuhane a pau', // Hawaiian (phrase5)
  "Oku ou 'ofa kiate koe aki hoku loto mo hoku laumalie kotoa", // Tongan (phrase5)
  'Au domoni iko ena yaloqu kei na lomacqu taucoko', // Fijian (phrase5)
  'Iniibig kita nang buong puso at kaluluwa', // Tagalog (phrase5)
  "T'estimo amb tot el cor i l'ànima",   // Catalan (phrase5)
  'Maite zaitut nire bihotz eta arima guztiarekin', // Basque (phrase5)
  'Volim te svim srcem i dušom svojom', // Serbian (phrase5)
  'Ľúbim ťa celým srdcom a dušou'        // Slovak (phrase5)
];

/* ------------------------------------------------------------------ dom */
const cv    = $('stage');
const ctx   = cv.getContext('2d', { alpha: true });
const hint  = $('hint');
const badge = $('zoomBadge');

/* ------------------------------------------------------------------ state */
let photoCv = null, photoCtx = null;
let photoData = null, lumData = null;
let W = 0, H = 0;
let words = [], grid = new Map();
const CELL = 64;
let base = null;
let sideText = null;                 // pre-rendered dark side text layer
let cam = { x: 0, y: 0, z: 1 };
let mouse = { x: -9999, y: -9999 };
let photoReady = false;
let pinch = null;
let rebuildTimer = 0;
let badgeTimer = 0;

const measureCtx = document.createElement('canvas').getContext('2d');

/* ------------------------------------------------------------------ fit */
function fitCanvas() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = Math.floor(window.innerWidth  * dpr);
  const h = Math.floor(window.innerHeight * dpr);
  if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  cv.style.width  = window.innerWidth  + 'px';
  cv.style.height = window.innerHeight + 'px';
}

/* ------------------------------------------------------------------ load */
function loadPhoto() {
  const img = new Image();
  img.decoding = 'async';
  img.onload = () => {
    /* Full-resolution world for maximum sharpness */
    const MAX_DIM = 2000;
    const scale = Math.min(1, MAX_DIM / Math.max(img.width, img.height));
    W = Math.round(img.width  * scale);
    H = Math.round(img.height * scale);

    photoCv = document.createElement('canvas');
    photoCv.width = W; photoCv.height = H;
    photoCtx = photoCv.getContext('2d', { willReadFrequently: true });
    photoCtx.imageSmoothingEnabled = true;
    photoCtx.imageSmoothingQuality = 'high';
    photoCtx.drawImage(img, 0, 0, W, H);

    processPhoto();
    rebuild();
    fitCamera();
    photoReady = true;

    hint.classList.add('hidden');
    setTimeout(() => { hint.style.display = 'none'; }, 350);

    /* --- CRITICAL FIX: force immediate first paint --- */
    forceFirstPaint();
  };
  img.onerror = () => {
    hint.innerHTML = 'Could not load <b>mj.jpg</b>.<br>Put <b>mj.jpg</b> next to <b>index.html</b>.';
  };
  img.src = PHOTO_FILE;
}

function forceFirstPaint() {
  const t = performance.now() / 1000;
  /* synchronous draw */
  drawOnce(t);
  /* double rAF so browsers that defer compositing still show it immediately */
  requestAnimationFrame(() => {
    drawOnce(performance.now() / 1000);
    requestAnimationFrame(() => drawOnce(performance.now() / 1000));
  });
}

function processPhoto() {
  const n = W * H;
  const d = photoCtx.getImageData(0, 0, W, H).data;
  photoData = d;

  lumData = new Float32Array(n);
  for (let i = 0, p = 0; i < n; i++, p += 4) {
    lumData[i] = (0.299 * d[p] + 0.587 * d[p + 1] + 0.114 * d[p + 2]) / 255;
  }

  /* auto-levels (2% / 98%) */
  const hist = new Int32Array(256);
  for (let i = 0; i < n; i++) hist[(lumData[i] * 255) | 0]++;
  let lo = 0, hi = 255, acc = 0;
  const p2 = n * 0.02, p98 = n * 0.98;
  for (let i = 0; i < 256; i++) { acc += hist[i]; if (acc >= p2)  { lo = i; break; } }
  acc = 0;
  for (let i = 0; i < 256; i++) { acc += hist[i]; if (acc >= p98) { hi = i; break; } }
  if (hi - lo > 8) {
    const inv = 1 / (hi - lo);
    for (let i = 0; i < n; i++) lumData[i] = clamp((lumData[i] * 255 - lo) * inv, 0, 1);
  }
}

/* ------------------------------------------------------------------ layout */
function fontStr() { return `600 ${CFG.fontPx}px ${CFG.font}`; }

function sampleRegion(x0, y0, x1, y1) {
  const ax = Math.max(0, Math.floor(x0));
  const bx = Math.min(W - 1, Math.ceil(x1));
  const ay = Math.max(0, Math.floor(y0));
  const by = Math.min(H - 1, Math.ceil(y1));

  const stepX = Math.max(1, Math.round((bx - ax) / 9));
  const stepY = Math.max(1, Math.round((by - ay) / 4));

  let sr = 0, sg = 0, sb = 0, sl = 0, n = 0;
  for (let y = ay; y <= by; y += stepY) {
    const row = y * W;
    for (let x = ax; x <= bx; x += stepX) {
      const i = row + x, p = i * 4;
      sr += photoData[p];
      sg += photoData[p + 1];
      sb += photoData[p + 2];
      sl += lumData[i];
      n++;
    }
  }
  if (!n) return { lum: 0, r: 0, g: 0, b: 0 };
  return { lum: sl / n, r: sr / n, g: sg / n, b: sb / n };
}

function buildWords() {
  measureCtx.font = fontStr();
  words = [];
  if (!photoReady) return;

  const rowH = CFG.line;
  const gap  = CFG.gap;

  for (let y = rowH / 2; y < H; y += rowH) {
    let x = -Math.random() * 16;
    let guard = 0;

    while (x < W && guard++ < 900) {
      let text = LANGUAGES[(Math.random() * LANGUAGES.length) | 0];
      let tw = measureCtx.measureText(text).width;

      if (x + tw > W) {
        let found = null;
        for (let k = 0; k < 14; k++) {
          const c = LANGUAGES[(Math.random() * LANGUAGES.length) | 0];
          const cw = measureCtx.measureText(c).width;
          if (x + cw <= W) { found = c; tw = cw; break; }
        }
        if (!found) break;
        text = found;
      }

      const s = sampleRegion(x, y - rowH / 2, x + tw, y + rowH / 2);

      let lum = clamp((s.lum - 0.5) * CFG.contrast + 0.5, 0, 1);
      lum = clamp(lum * CFG.brightness, 0, 1);
      const grey = Math.round(255 * Math.pow(lum, 1.05));

      words.push({
        text,
        x, y, w: tw,
        cx: x + tw / 2,
        cy: y,
        grey,
        r: s.r, g: s.g, b: s.b,
        seed: Math.random() * 10
      });

      x += tw + gap;
    }
  }
}

function buildGrid() {
  grid = new Map();
  const half = CFG.line / 2;
  for (const w of words) {
    const x0 = Math.floor(w.x / CELL);
    const x1 = Math.floor((w.x + w.w) / CELL);
    const y0 = Math.floor((w.y - half) / CELL);
    const y1 = Math.floor((w.y + half) / CELL);
    for (let gx = x0; gx <= x1; gx++) {
      for (let gy = y0; gy <= y1; gy++) {
        const k = gx + ',' + gy;
        let a = grid.get(k);
        if (!a) { a = []; grid.set(k, a); }
        a.push(w);
      }
    }
  }
}

function queryRect(x0, y0, x1, y1) {
  const out = [], seen = new Set();
  const half = CFG.line / 2;
  const gx0 = Math.floor(x0 / CELL), gx1 = Math.floor(x1 / CELL);
  const gy0 = Math.floor(y0 / CELL), gy1 = Math.floor(y1 / CELL);

  for (let gx = gx0; gx <= gx1; gx++) {
    for (let gy = gy0; gy <= gy1; gy++) {
      const a = grid.get(gx + ',' + gy);
      if (!a) continue;
      for (const w of a) {
        if (seen.has(w)) continue;
        seen.add(w);
        if (w.x + w.w < x0 || w.x > x1) continue;
        if (w.y + half < y0 || w.y - half > y1) continue;
        out.push(w);
      }
    }
  }
  return out;
}

/* ------------------------------------------------------------------ base */
function buildBase() {
  base = document.createElement('canvas');
  base.width = W;
  base.height = H;
  const g = base.getContext('2d');

  g.fillStyle = '#050307';
  g.fillRect(0, 0, W, H);
  g.font = fontStr();
  g.textBaseline = 'middle';
  g.textAlign = 'start';

  const BUCKETS = 32;
  const buckets = Array.from({ length: BUCKETS }, () => []);
  for (const w of words) {
    const b = clamp(Math.round(w.grey / 255 * (BUCKETS - 1)), 0, BUCKETS - 1);
    buckets[b].push(w);
  }
  for (let b = 0; b < BUCKETS; b++) {
    if (!buckets[b].length) continue;
    const v = Math.round(b / (BUCKETS - 1) * 255);
    g.fillStyle = `rgb(${v},${v},${v})`;
    for (const w of buckets[b]) g.fillText(w.text, w.x, w.y);
  }
}

/* ------------------------------------------------------------------ side text */
function buildSideText() {
  /* Dark, low-contrast side text that fills empty dark areas of the portrait. */
  sideText = document.createElement('canvas');
  sideText.width = W;
  sideText.height = H;
  const g = sideText.getContext('2d');

  g.clearRect(0, 0, W, H);
  g.font = `500 ${Math.max(5, CFG.fontPx - 1)}px ${CFG.font}`;
  g.textBaseline = 'middle';
  g.textAlign = 'start';
  g.fillStyle = 'rgba(160,120,140,0.22)';

  const rowH = CFG.line * 1.35;
  const gap = 6;
  const marginX = 12;
  const maxW = Math.max(60, W * 0.28);

  for (let y = rowH / 2; y < H; y += rowH) {
    /* left strip */
    let x = marginX;
    let guard = 0;
    while (x < maxW && guard++ < 12) {
      const t = LANGUAGES[(Math.random() * LANGUAGES.length) | 0];
      const tw = measureCtx.measureText(t).width;
      if (x + tw > maxW) break;
      g.globalAlpha = 0.28 + Math.random() * 0.18;
      g.fillText(t, x, y);
      x += tw + gap;
    }

    /* right strip */
    x = W - marginX;
    guard = 0;
    while (x > W - maxW && guard++ < 12) {
      const t = LANGUAGES[(Math.random() * LANGUAGES.length) | 0];
      const tw = measureCtx.measureText(t).width;
      if (x - tw < W - maxW) break;
      g.globalAlpha = 0.28 + Math.random() * 0.18;
      g.fillText(t, x - tw, y);
      x -= tw + gap;
    }
  }
  g.globalAlpha = 1;
}

/* ------------------------------------------------------------------ camera */
function minZoom() { return Math.min(cv.width / W, cv.height / H); }
function maxZoom() { return minZoom() * 14; }

function fitCamera() {
  cam.z = minZoom();
  cam.x = W / 2;
  cam.y = H / 2;
}

function clampCamera() {
  cam.z = clamp(cam.z, minZoom(), maxZoom());
  const halfW = (cv.width  / cam.z) / 2;
  const halfH = (cv.height / cam.z) / 2;
  if (W <= halfW * 2) cam.x = W / 2; else cam.x = clamp(cam.x, halfW, W - halfW);
  if (H <= halfH * 2) cam.y = H / 2; else cam.y = clamp(cam.y, halfH, H - halfH);
}

function zoomAt(factor, worldX, worldY) {
  const oldZ = cam.z;
  const newZ = clamp(oldZ * factor, minZoom(), maxZoom());
  const k = newZ / oldZ;
  cam.x = worldX - (worldX - cam.x) / k;
  cam.y = worldY - (worldY - cam.y) / k;
  cam.z = newZ;
  clampCamera();
}

function screenToWorld(clientX, clientY) {
  const r = cv.getBoundingClientRect();
  const dpr = cv.width / r.width;
  const sx = (clientX - r.left) * dpr;
  const sy = (clientY - r.top)  * dpr;
  return {
    x: cam.x + (sx - cv.width  / 2) / cam.z,
    y: cam.y + (sy - cv.height / 2) / cam.z
  };
}

/* ------------------------------------------------------------------ draw */
function drawWordsDirect(g, list, t) {
  const r2 = CFG.hover * CFG.hover;
  const r2cull = r2 * 4.4;

  for (const wd of list) {
    let near = 0;
    if (mouse.x > -9000) {
      const dx = wd.cx - mouse.x;
      const dy = wd.cy - mouse.y;
      const d2 = dx * dx + dy * dy;
      if (d2 < r2cull) near = Math.exp(-d2 / r2);
    }

    if (near < 0.02) {
      const v = wd.grey | 0;
      g.fillStyle = `rgb(${v},${v},${v})`;
      g.fillText(wd.text, wd.x, wd.y);
      continue;
    }

    const r  = (wd.grey + (wd.r - wd.grey) * near) | 0;
    const gg = (wd.grey + (wd.g - wd.grey) * near) | 0;
    const b  = (wd.grey + (wd.b - wd.grey) * near) | 0;

    const lift = near * 5 * Math.sin(t * 2.4 + wd.seed);
    const sc   = 1 + near * 0.12;

    g.save();
    g.translate(wd.cx, wd.y - lift);
    g.scale(sc, sc);
    g.fillStyle = `rgb(${r},${gg},${b})`;
    g.fillText(wd.text, -wd.w / 2, 0);
    g.restore();
  }
}

function drawPortrait(g, viewW, viewH, t) {
  if (!words.length) return;

  const hw = (viewW / cam.z) / 2;
  const hh = (viewH / cam.z) / 2;
  const vx0 = cam.x - hw - 80;
  const vy0 = cam.y - hh - 60;
  const vx1 = cam.x + hw + 80;
  const vy1 = cam.y + hh + 60;

  /* draw dark side text underneath the main portrait */
  if (sideText) {
    g.save();
    g.globalAlpha = 0.9;
    g.drawImage(sideText, 0, 0, W, H);
    g.restore();
  }

  /* direct vector redraw when zoomed in → sharp text */
  if (cam.z >= minZoom() * 1.25) {
    const list = queryRect(vx0, vy0, vx1, vy1);
    drawWordsDirect(g, list, t);
    return;
  }

  /* wide view: blit pre-rendered grey layer + brush patch */
  g.imageSmoothingEnabled = true;
  g.imageSmoothingQuality = 'high';
  g.drawImage(base, 0, 0, W, H);

  if (mouse.x > -9000) {
    const R = CFG.hover;
    const reach = R * 2.4;
    const candidates = queryRect(
      mouse.x - reach, mouse.y - reach,
      mouse.x + reach, mouse.y + reach
    ).filter(wd => {
      const dx = wd.cx - mouse.x;
      const dy = wd.cy - mouse.y;
      return dx * dx + dy * dy < reach * reach;
    });

    if (candidates.length) {
      const half = CFG.line / 2;
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      for (const wd of candidates) {
        if (wd.x < x0) x0 = wd.x;
        if (wd.x + wd.w > x1) x1 = wd.x + wd.w;
        if (wd.y - half < y0) y0 = wd.y - half;
        if (wd.y + half > y1) y1 = wd.y + half;
      }
      const pad = 22;
      x0 -= pad; y0 -= pad; x1 += pad; y1 += pad;

      /* clear patch with transparency, then redraw words + side text */
      g.clearRect(x0, y0, x1 - x0, y1 - y0);
      if (sideText) {
        g.save();
        g.beginPath();
        g.rect(x0, y0, x1 - x0, y1 - y0);
        g.clip();
        g.drawImage(sideText, 0, 0, W, H);
        g.restore();
      }
      drawWordsDirect(g, queryRect(x0, y0, x1, y1), t);
    }
  }
}

function drawOnce(t) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, cv.width, cv.height);   /* transparent canvas */

  if (!photoReady) return;

  clampCamera();
  ctx.save();
  ctx.translate(cv.width  / 2, cv.height / 2);
  ctx.scale(cam.z, cam.z);
  ctx.translate(-cam.x, -cam.y);
  ctx.font = fontStr();
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'start';
  drawPortrait(ctx, cv.width, cv.height, t);
  ctx.restore();
}

function loop(now) {
  drawOnce(now / 1000);
  requestAnimationFrame(loop);
}

/* ------------------------------------------------------------------ input */
cv.addEventListener('pointermove', e => {
  if (!photoReady) return;
  const p = screenToWorld(e.clientX, e.clientY);
  mouse.x = p.x;
  mouse.y = p.y;
});

cv.addEventListener('pointerleave', () => {
  mouse.x = mouse.y = -9999;
});

cv.addEventListener('wheel', e => {
  if (!photoReady) return;
  e.preventDefault();
  const p = screenToWorld(e.clientX, e.clientY);
  const factor = Math.exp(-e.deltaY * 0.0015);
  zoomAt(factor, p.x, p.y);
  showZoomBadge();
}, { passive: false });

cv.addEventListener('touchstart', e => {
  if (e.touches.length === 2) {
    const [a, b] = e.touches;
    pinch = {
      d: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY),
      cx: (a.clientX + b.clientX) / 2,
      cy: (a.clientY + b.clientY) / 2,
      z: cam.z
    };
  }
}, { passive: true });

cv.addEventListener('touchmove', e => {
  if (pinch && e.touches.length === 2 && photoReady) {
    e.preventDefault();
    const [a, b] = e.touches;
    const d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
    const p = screenToWorld(pinch.cx, pinch.cy);
    const target = clamp(pinch.z * (d / pinch.d), minZoom(), maxZoom());
    zoomAt(target / cam.z, p.x, p.y);
    showZoomBadge();
  }
}, { passive: false });

cv.addEventListener('touchend', () => { pinch = null; });
cv.addEventListener('dblclick', resetView);

function resetView() {
  if (!photoReady) return;
  fitCamera();
  showZoomBadge();
}

function showZoomBadge() {
  if (!photoReady) return;
  const rel = cam.z / minZoom();
  badge.textContent = `× ${rel.toFixed(2)}`;
  badge.classList.add('on');
  clearTimeout(badgeTimer);
  badgeTimer = setTimeout(() => badge.classList.remove('on'), 1200);
}

/* ------------------------------------------------------------------ rebuild */
function scheduleRebuild() {
  clearTimeout(rebuildTimer);
  rebuildTimer = setTimeout(() => {
    if (!photoReady) return;
    requestAnimationFrame(rebuild);
  }, 120);
}

function rebuild() {
  buildWords();
  buildGrid();
  buildBase();
  buildSideText();
}

/* ------------------------------------------------------------------ save */
$('save').addEventListener('click', () => {
  if (!photoReady) return;

  const out = document.createElement('canvas');
  const ratio = window.innerWidth / window.innerHeight;
  const outW = ratio >= 1 ? 1920 : 1080;
  const outH = ratio >= 1 ? Math.round(outW / ratio) : 1920;
  out.width = outW;
  out.height = outH;

  const g = out.getContext('2d');
  g.fillStyle = '#050307';
  g.fillRect(0, 0, outW, outH);

  const s = Math.min(outW / cv.width, outH / cv.height);
  const offX = (outW - cv.width  * s) / 2;
  const offY = (outH - cv.height * s) / 2;

  g.save();
  g.translate(offX, offY);
  g.scale(s, s);
  g.translate(cv.width / 2, cv.height / 2);
  g.scale(cam.z, cam.z);
  g.translate(-cam.x, -cam.y);
  g.font = fontStr();
  g.textBaseline = 'middle';
  g.textAlign = 'start';

  if (sideText) g.drawImage(sideText, 0, 0, W, H);

  const hw = (cv.width  / cam.z) / 2;
  const hh = (cv.height / cam.z) / 2;
  const list = queryRect(
    cam.x - hw - 80, cam.y - hh - 60,
    cam.x + hw + 80, cam.y + hh + 60
  );
  drawWordsDirect(g, list, performance.now() / 1000);
  g.restore();

  const a = document.createElement('a');
  a.download = 'love-letter-portrait.png';
  a.href = out.toDataURL('image/png');
  a.click();
});

/* ------------------------------------------------------------------ panel */
$('panelBtn').addEventListener('click', () => $('panel').classList.toggle('on'));
$('reset').addEventListener('click', resetView);

function bindRange(id, valId, key, fmt, needsRebuild) {
  const el = $(id), out = $(valId);
  el.value = CFG[key];
  out.textContent = fmt(CFG[key]);

  el.addEventListener('input', () => {
    CFG[key] = parseFloat(el.value);
    out.textContent = fmt(CFG[key]);

    if (needsRebuild) {
      scheduleRebuild();
    } else if (photoReady && (key === 'contrast' || key === 'brightness')) {
      rebuild();
    }
  });
}

bindRange('sFont',     'vFont',     'fontPx',     v => v,            true);
bindRange('sLine',     'vLine',     'line',       v => v,            true);
bindRange('sHover',    'vHover',    'hover',      v => v,            false);
bindRange('sContrast', 'vContrast', 'contrast',   v => v.toFixed(2), false);
bindRange('sBright',   'vBright',   'brightness', v => v.toFixed(2), false);

/* ------------------------------------------------------------------ boot */
window.addEventListener('resize', () => {
  fitCanvas();
  if (photoReady) clampCamera();
});

fitCanvas();
fitCamera();
loadPhoto();
requestAnimationFrame(loop);

})();
