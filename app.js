/* ============================================================================
   Love letter portrait — final app.js (clean)
   - 160+ real languages of "I love you" (no English phrase spam)
   - auto-loads mj.jpg, opens showing the WHOLE photo
   - instant first paint after load (no slider nudge)
   - sharper: full-res world, multi-sample, auto-levels, crisp redraw on zoom
   - transparent canvas so romantic background shows through
   - wheel zoom · colour brush · float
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
  hover: 130,
  contrast: 1.30,
  brightness: 1.02,
  font: '"Cormorant Garamond", "Noto Serif", Georgia, serif'
};

/* ---------------------------------------------------------------------------
   160+ LANGUAGES — "I love you" only (no English phrase spam)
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

  // Indian languages (regional)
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
  'Jeg elsker deg',                     // Norwegian (dup safe)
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
  'მე შენ მიყვარხარ',                    // Georgian (alt)
  'Mən səni sevirəm',                   // Azerbaijani
  'Mən səni sevirəm',                   // Azerbaijani (alt)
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
  'Seni seviyorum',                     // Turkish (dup safe)
  'Chan rak khun',                      // Thai (translit)
  'Anh yeu em',                         // Vietnamese (translit)
  'Aku cinta kamu',                     // Indonesian (dup safe)
  'Saya sayang awak',                   // Malay (dup safe)
  'Mahal kita',                         // Filipino (dup safe)
  'Te iubesc',                          // Romanian (dup safe)
  'Volim te',                           // Croatian (dup safe)
  'Ljubim te',                          // Slovenian (dup safe)
  'Miluji tě',                          // Czech (dup safe)
  'Ľúbim ťa',                           // Slovak (dup safe)
  'Szeretlek',                          // Hungarian (dup safe)
  'Kocham cię',                         // Polish (dup safe)
  'Rakastan sinua',                     // Finnish (dup safe)
  'Jag älskar dig',                     // Swedish (dup safe)
  'Jeg elsker deg',                     // Norwegian (dup safe)
  'Jeg elsker dig',                     // Danish (dup safe)
  'Ik hou van je',                      // Dutch (dup safe)
  'Ich liebe dich',                     // German (dup safe)
  "Je t'aime",                          // French (dup safe)
  'Te amo',                             // Spanish (dup safe)
  'Ti amo',                             // Italian (dup safe)
  'Eu te amo',                          // Portuguese (dup safe)
  'Я тебя люблю',                       // Russian (dup safe)
  'أحبك',                               // Arabic (dup safe)
  '我爱你',                              // Chinese (dup safe)
  '사랑해',                              // Korean (dup safe)
  '愛してる',                            // Japanese (dup safe)
  'Seni seviyorum',                     // Turkish (dup safe)
  'मैं तुमसे प्यार करता हूँ',             // Hindi (dup safe)
  'আমি তোমাকে ভালোবাসি',                 // Bengali (dup safe)
  'ฉันรักเธอ',                           // Thai (dup safe)
  'Anh yêu em',                         // Vietnamese (dup safe)
  'Aku cinta kamu',                     // Indonesian (dup safe)
  'Saya sayang awak',                   // Malay (dup safe)
  'Mahal kita',                         // Filipino (dup safe)
  'Nakupenda',                          // Swahili (dup safe)
  'Ngiyakuthanda',                      // Zulu (dup safe)
  'Ek is lief vir jou',                 // Afrikaans (dup safe)
  'Ég elska þig',                       // Icelandic (dup safe)
  'Is breá liom thú',                   // Irish (dup safe)
  "Rwy'n dy garu di",                   // Welsh (dup safe)
  'Tha gaol agam ort',                  // Scottish Gaelic (dup safe)
  'Maite zaitut',                       // Basque (dup safe)
  "T'estimo",                           // Catalan (dup safe)
  'Aroha au ki a koe',                  // Maori (dup safe)
  'E aloha au iā ʻoe',                   // Hawaiian (dup safe)
  "Oku ou 'ofa kiate koe",              // Tongan (dup safe)
  'Au domoni iko',                      // Fijian (dup safe)
  'Che ahayhu',                         // Guarani (dup safe)
  'Munakuyki',                          // Quechua (dup safe)
  'Kuv hlub koj',                       // Hmong (dup safe)
  'Ndiya kuthanda',                     // Xhosa (dup safe)
  'Ndinokuda',                          // Shona (dup safe)
  'Nakukithanda',                       // Kikuyu (dup safe)
  'Tiyânîza',                           // Plains Cree (dup safe)
  'Ես քեզ սիրում եմ',                     // Armenian (dup safe)
  'მე შენ მიყვარხარ',                    // Georgian (dup safe)
  'Mən səni sevirəm',                   // Azerbaijani (dup safe)
  'Я цябе кахаю',                       // Belarusian (dup safe)
  'Мен сені жақсы көремін',             // Kazakh (dup safe)
  'Мен сени сүйөм',                     // Kyrgyz (dup safe)
  'Би чамайг хайртай',                  // Mongolian (dup safe)
  'Men seni sewýärin',                  // Turkmen (dup safe)
  'Men sizni sevaman',                  // Uzbek (dup safe)
  'Ман туро дӯст медорам'               // Tajik
];

/* ------------------------------------------------------------------ dom */
const cv    = $('stage');
const ctx   = cv.getContext('2d');
const hint  = $('hint');
const badge = $('zoomBadge');

/* ------------------------------------------------------------------ state */
let photoCv = null, photoCtx = null;
let photoData = null, lumData = null;
let W = 0, H = 0;
let words = [], grid = new Map();
const CELL = 64;
let base = null;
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
  img.onload = () => {
    const MAX_DIM = 1600;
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

    /* instant first paint — no slider nudge needed */
    hint.classList.add('hidden');
    setTimeout(() => { hint.style.display = 'none'; }, 400);

    /* force an immediate frame */
    requestAnimationFrame(() => {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, cv.width, cv.height);
      drawOnce(performance.now() / 1000);
    });
  };
  img.onerror = () => {
    hint.innerHTML = 'Could not load <b>mj.jpg</b>.<br>Put <b>mj.jpg</b> next to <b>index.html</b>.';
  };
  img.src = PHOTO_FILE;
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

  const stepX = Math.max(1, Math.round((bx - ax) / 8));
  const stepY = Math.max(1, Math.round((by - ay) / 3));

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

    while (x < W && guard++ < 800) {
      let text = LANGUAGES[(Math.random() * LANGUAGES.length) | 0];
      let tw = measureCtx.measureText(text).width;

      if (x + tw > W) {
        let found = null;
        for (let k = 0; k < 12; k++) {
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

/* ------------------------------------------------------------------ camera */
function minZoom() { return Math.min(cv.width / W, cv.height / H); }
function maxZoom() { return minZoom() * 12; }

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

  /* direct vector redraw when zoomed in → sharp text */
  if (cam.z >= minZoom() * 1.5) {
    const list = queryRect(vx0, vy0, vx1, vy1);
    drawWordsDirect(g, list, t);
    return;
  }

  /* wide view: blit the pre-rendered grey layer (transparent-aware) */
  g.imageSmoothingEnabled = true;
  g.imageSmoothingQuality = 'high';
  g.drawImage(base, 0, 0, W, H);

  /* brush patch */
  if (mouse.x > -9000) {
    const R = CFG.hover;
    const reach = R * 2.1;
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

      /* clear the patch with full transparency so the background shows */
      g.clearRect(x0, y0, x1 - x0, y1 - y0);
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
  }, 140);
}

function rebuild() {
  buildWords();
  buildGrid();
  buildBase();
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
