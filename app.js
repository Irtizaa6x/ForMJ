/* ==========================================================================
   Love Letter Portrait — app.js
   Sealed letter -> "For You MJ" -> pull-back -> word portrait.

   Phases (body[data-phase]): sealed > opening > reveal > done

   Rendering
   • The portrait is made of text only, in one colour. Opacity alone, taken
     from the photograph's light and shade, forms the face. The photograph
     itself appears only via "Words / Photo".
   • Two bitmaps of it are prepared once; close-ups are drawn as live text.
   • The words drift gently in a few prepared layers. The motion pauses in
     hidden tabs, in the photo view and with "reduce motion" on.
   • Cursor interaction: a natural text-based glow. The exact word under the
     cursor zooms, lifts and is clearly readable above the overlapping text.
     Nearby words within the cursor radius get a subtle zoom + soft glow in
     their photograph colour. Nothing but the text itself changes — no circle,
     no outline, no separate layer.
   ========================================================================== */

(function () {
  'use strict';

  /* ---- 1. Configuration ------------------------------------------------- */

  const PHOTO_FILE = 'mj.jpg';

  const CFG = {
    fontPx: 11,
    line: 12,
    gap: 5,
    hover: 40,          // cursor radius in photo pixels (slider-controlled)
    contrast: 1.00,
    brightness: 1.00,
    font: '"Cormorant Garamond", "Noto Serif", Georgia, serif'
  };

  const LOW_MEMORY      = (navigator.deviceMemory || 8) <= 2;
  const MAX_WORLD_DIM   = 2400;
  const MAX_DPR         = LOW_MEMORY ? 2 : 3;
  const BITMAP_SCALE    = LOW_MEMORY ? 1 : 1.5;
  const CELL            = 64;
  const LIVE_MAX_WORDS  = 900;
  const INK             = [255, 255, 255];
  const STROKE_W        = 0.09;
  const TONE_GAMMA      = 1.15;
  const DETAIL          = 1.4;
  const FACE            = { x: 0.53, y: 0.44, rx: 0.34, ry: 0.34 };
  const OUTSIDE_ALPHA   = 0.42;
  const LAYERS          = 4;
  const FLOAT_PX        = 2.4;
  const FLOAT_FRAME_MS  = 32;
  const WORD_OVERLAP    = 0.32;

  const HOVER_NEAR_MAX  = 0.85;  // max colour strength for nearby words
  const HOVER_ZOOM      = 0.20;  // direct-word zoom
  const HOVER_LIFT      = 1.1;   // direct-word upward lift (× fontPx)
  const NEAR_ZOOM       = 0.08;  // nearby-word zoom (subtle)
  const HOVER_GLOW      = 2.6;   // direct-word glow radius (× fontPx)
  const NEAR_GLOW       = 1.6;   // nearby-word glow radius (× fontPx)

  const SIDE_TEXT_ALPHA_MIN = 0.16;
  const SIDE_TEXT_ALPHA_MAX = 0.32;
  const HEART_COUNT     = 15;
  const SPARK_COUNT     = 40;

  const INITIAL_ZOOM_MULT = 14;
  const MAX_ZOOM_MULT     = 20;
  const RESET_TWEEN_MS    = 1800;
  const TOGGLE_MS         = 600;
  const FOCUS_WORD_TEXT   = 'For You MJ';

  const HOLD_MS  = 1000;
  const ZOOM_MS  = 3000;
  const PAUSE_MS = 800;

  const FONT_WAIT_MS      = 3500;
  const OPEN_FALLBACK_MS  = 2600;
  const INTRO_FALLBACK_MS = 1200;

  /* ---- 2. Utilities ------------------------------------------------------ */

  const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
  const lerp  = (a, b, t) => a + (b - a) * t;
  const easeInOutCubic = (t) =>
    t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const $ = (id) => document.getElementById(id);
  const makeCanvas = (w, h) => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  };
  const seeded = (seed) => () => {
    seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  /* ---- 3. Languages ------------------------------------------------------ */

  const LANGUAGES = [
    'MJ', 'MarJan', 'MarJan Sarker', 'For You My MJ', 'I love you MJ', 'For You MJ',
    'I love you', 'मैं तुमसे प्यार करता हूँ', 'मैं तुमसे प्यार करती हूँ',
    'আমি তোমাকে ভালোবাসি', "Je t'aime", 'Te amo', 'Ti amo', 'Ich liebe dich',
    '사랑해', '愛してる', 'Seni seviyorum', 'Eu te amo', 'Я тебя люблю', 'أحبك',
    '我爱你', '我愛你', 'Ik hou van je', 'Jag älskar dig', 'Jeg elsker deg',
    'Jeg elsker dig', 'Rakastan sinua', 'Kocham cię', 'Miluji tě', 'Ľúbim ťa',
    'Szeretlek', 'Te iubesc', 'Обичам те', "Σ' αγαπώ", 'Волим те', 'Volim te',
    'Ljubim te', 'Aš tave myliu', 'Es tevi mīlu', 'Ma armastan sind',
    'Aku cinta kamu', 'Saya sayang awak', 'Mahal kita', 'Anh yêu em', 'ฉันรักเธอ',
    'Я тебе кохаю', 'دوستت دارم', 'אני אוהב אותך', 'Nakupenda', 'Ngiyakuthanda',
    'Ek is lief vir jou', 'Ég elska þig', 'Is breá liom thú', "Rwy'n dy garu di",
    'Tha gaol agam ort', 'Maite zaitut', "T'estimo", 'Ndiya kuthanda', 'Ndinokuda',
    'Che ahayhu', 'Munakuyki', 'Aroha au ki a koe', 'E aloha au iā ʻoe',
    "Oku ou 'ofa kiate koe", 'Au domoni iko',
    'நான் உன்னை காதலிக்கிறேன்', 'నేను నిన్ను ప్రేమిస్తున్నాను',
    'ನಾನು ನಿನ್ನನ್ನು ಪ್ರೀತಿಸುತ್ತೇನೆ', 'ഞാൻ നിന്നെ സ്നേഹിക്കുന്നു',
    'मी तुझ्यावर प्रेम करतो', 'હું તને પ્રેમ કરું છું', 'ਮੈਂ ਤੈਨੂੰ ਪਿਆਰ ਕਰਦਾ ਹਾਂ',
    'ମୁଁ ତୁମକୁ ଭଲ ପାଏ', 'मैं तुमसे प्रेम करता हूँ', 'میں تم سے پیار کرتا ہوں',
    'میں تہاڈے نال پیار کردا ہاں', 'मैं तुमसे माया गर्छु', 'মই তোমাক ভাল পাওঁ',
    'मैं तोहरा से प्रेम करै छी', 'मैं तोरा से प्यार करथों',
    'Te quiero', "Je t'adore", 'Ti voglio bene', 'Ich hab dich lieb',
    'Ik zie je graag', 'Jag älskar dig så', 'Rakastan sinua niin',
    'Kocham cię bardzo', 'Miluji tě moc', 'Ľúbim ťa veľmi', 'Szeretlek téged',
    'Te iubesc mult', 'Обичам те много', "Σ' αγαπώ πολύ", 'Волим те пуно',
    'Volim te jako', 'Ljubim te močno', 'Aš myliu tave', 'Es mīlu tevi',
    'Ma armastan sind väga', 'Я тебе кохаю дуже', 'Я люблю тебя', "T'estimo molt",
    'Maite zaitut asko', 'Volim te iz svega srca', 'Ľúbim ťa celým srdcom',
    '사랑해요', '好きだよ', '我钟意你', '我真的很愛你', '我爱你很多', 'Em yêu anh',
    'ผมรักคุณ', 'ฉันรักเธอมาก', 'Aku sayang kamu', 'Saya cinta awak',
    'Iniibig kita', 'Mahal na mahal kita', 'Seni çok seviyorum', 'Anh thương em',
    'Nakupenda sana', 'Ndinokupenda', 'Nakukithanda', 'Ngiyakuthanda kakhulu',
    'Ndiya kuthanda kakhulu', 'Ek is baie lief vir jou', 'Ndinokuda zvikuru',
    'Nakupenda wewe', 'Aloha nui au iā ʻoe', 'Aroha nui au ki a koe',
    "Oku ou 'ofa lahi atu", 'Au domoni iko sara', 'Che ahayhuete',
    'Munakuyki sinchita', 'Bha mi gad thoirt', 'Kuv hlub koj', 'Kuv nyiam koj',
    'Ik hou van jou', 'Ich liebe Sie', 'Je vous aime', 'Te amo mucho',
    'Ti amo tanto', 'Eu adoro-te', 'Я цябе кахаю', 'Мен сені жақсы көремін',
    'Мен сени сүйөм', 'Ман туяа хайртай', 'Би чамайг хайртай', 'Men seni sewýärin',
    'Men sizni sevaman', 'Ман туро дӯст медорам', 'Ես քեզ սիրում եմ',
    'მე შენ მიყვარხარ', 'Mən səni sevirəm',
    'Naan unnai kadhalikiren', 'Nenu ninnu premistunnanu', 'Naanu ninna preetisuttene',
    'Njan ninne snehikkunnu', 'Mi tujhyavar prem karto', 'Hu tane prem karu chhu',
    'Main tainu pyar karda haan', 'Mun tumaku bhala pae', 'Main tumse pyar karta hoon',
    'Ami tomake bhalobashi', 'Main tum se pyar karta hoon', 'Dooset daram',
    'Ani ohev otach', 'Ana uhibbuka', 'Wo ai ni', 'Ai shiteru', 'Saranghae',
    'Chan rak khun', 'Anh yeu em',
    'Tiyânîza', 'Te quiero mucho', "Je t'aime fort", 'Ti amo assai',
    'Ich liebe dich sehr', 'Eu te amo muito', 'Я очень тебя люблю', 'أحبك جدا',
    '我非常爱你', '정말 사랑해', '本当に愛してる', 'मैं तुमसे बहुत प्यार करता हूँ',
    'আমি তোমাকে খুব ভালোবাসি', 'Ik hou heel veel van je', 'Jag älskar dig mycket',
    'Jeg elsker deg veldig', 'Rakastan sinua paljon', 'Kocham cię bardzo mocno',
    'Miluji tě velmi', 'Nagyon szeretlek', 'Te iubesc foarte mult',
    'Обичам те много силно', "Σ' αγαπώ πάρα πολύ", 'Volim te svim srcem',
    'Ljubim te z vsem srcem', 'Aš tave myliu visa širdimi',
    'Es tevi mīlu no visas sirds', 'Ma armastan sind kogu südamest',
    'Aku cinta kamu sepenuh hati', 'Saya sayang awak sepenuh hati',
    'Mahal kita buong puso', 'Anh yêu em hết lòng', 'ฉันรักเธอสุดหัวใจ',
    'Nakupenda kwa moyo wote', 'Ngiyakuthanda ngayo yonke inhliziyo',
    'Ndiya kuthanda ngentliziyo yam yonke', 'Ek is lief vir jou met my hele hart',
    'Ég elska þig af öllu hjarta', 'Is breá liom thú ó mo chroí',
    "Rwy'n dy garu di o'm calon", 'Tha gaol agam ort bho mo chridhe',
    'Kuv hlub koj tag nrho', 'Che ahayhu ningo', 'Munakuyki sonqoymanta',
    'Aroha au ki a koe nui', 'Aloha au iā ʻoe me kuʻu puʻuwai',
    "Oku ou 'ofa kiate koe mei hoku loto", 'Au domoni iko mai na yaloqu',
    'Iniibig kita ng buong puso', "T'estimo amb tot el cor",
    'Maite zaitut bihotz guztiz', 'Te amo con todo mi corazón',
    "Je t'aime de tout mon cœur", 'Ti amo con tutto il cuore',
    'Ich liebe dich von ganzem Herzen', 'Eu te amo de todo coração',
    'Я люблю тебя всем сердцем', 'أحبك من كل قلبي', '我全心全意爱你',
    '사랑해 내 마음 다해', '愛してる 心から', 'Seni canımdan çok seviyorum',
    'मैं तुम्हें दिल से चाहता हूँ', 'আমি তোমাকে মন থেকে ভালোবাসি',
    'Ik hou van je met heel mijn hart', 'Jag älskar dig av hela mitt hjärta',
    'Jeg elsker deg av hele mitt hjerte', 'Rakastan sinua koko sydämestäni',
    'Kocham cię całym sercem', 'Miluji tě celým srdcem', 'Szeretlek teljes szívemből',
    'Te iubesc din toată inima', 'Обичам те с цялото си сърце',
    "Σ' αγαπώ μ' όλη μου την καρδιά", 'Volim te iz svega srca',
    'Ľúbim ťa celým srdcom', 'Te amo con toda mi alma',
    "Je t'aime de toute mon âme", "Ti amo con tutta l'anima",
    'Ich liebe dich mit ganzer Seele', 'Eu te amo com toda a minha alma',
    'Я люблю тебя всей душой', 'أحبك بكل روحي', '사랑해 온 마음을 다해',
    '愛してる 全身全霊で', 'Seni bütün ruhumla seviyorum',
    'मैं तुमसे पूरी आत्मा से प्यार करता हूँ', 'আমি তোমাকে পুরো আত্মা দিয়ে ভালোবাসি',
    'Ik hou van je met heel mijn ziel', 'Jag älskar dig av hela min själ',
    'Jeg elsker deg av hele min sjel', 'Rakastan sinua koko sielustani',
    'Kocham cię całą duszą', 'Miluji tě celou duší', 'Szeretlek teljes lelkemből',
    'Te iubesc din tot sufletul', 'Обичам те с цялата си душа',
    "Σ' αγαπώ μ' όλη μου την ψυχή", 'Volim te svom dušom', 'Ljubim te z vso dušo',
    'Aš tave myliu visa siela', 'Es tevi mīlu ar visu savu dvēseli',
    'Ma armastan sind kogu hingest', 'Aku cinta kamu dengan segenap jiwa',
    'Saya sayang awak dengan segenap jiwa', 'Mahal kita ng buong kaluluwa',
    'Anh yêu em bằng cả linh hồn', 'ฉันรักเธอด้วยทั้งหัวใจและวิญญาณ',
    'Nakupenda kwa roho yangu yote', 'Ngiyakuthanda ngawo wonke umphefumulo wami',
    'Ndiya kuthanda ngawo wonke umphefumlo wam', 'Ek is lief vir jou met my hele siel',
    'Ég elska þig af allri sálu minni', "Is breá liom thú le m'anam ar fad",
    "Rwy'n dy garu di agus fy enaid i gyd", "Tha gaol agam ort le m'anam gu lèir",
    'Kuv hlub koj tag nrho kuv tus ntsuj plig', "Che ahayhu che py'a",
    'Munakuyki tukuy almaymanta', 'Aroha au ki a koe i tōku wairua katoa',
    'Aloha au iā ʻoe me koʻu ʻuhane a pau',
    "Oku ou 'ofa kiate koe aki hoku laumalie kotoa",
    'Au domoni iko ena yaloqu taucoko', 'Iniibig kita nang buong kaluluwa',
    "T'estimo amb tota l'ànima", 'Maite zaitut nire arima guztiarekin',
    'Volim te svom dušom svojom', 'Ľúbim ťa celou svojou dušou'
  ];

  /* ---- 4. DOM & state ---------------------------------------------------- */

  const cv       = $('stage');
  const ctx      = cv ? cv.getContext('2d', { alpha: true }) : null;
  const hint     = $('hint');
  const badge    = $('zoomBadge');
  const intro    = $('intro');
  const envelope = $('envelope');
  const toggle   = $('viewToggle');

  if (!cv || !ctx) {
    console.error('[love-letter-portrait] Canvas #stage not found.');
    return;
  }

  const state = {
    img: null, photoData: null, toneCv: null, localLight: null,
    W: 0, H: 0,
    words: [], grid: new Map(),
    layersBig: [], layersSmall: [], lastDraw: 0,
    sideTextItems: [], sideTextSize: 0,
    cam: { x: 0, y: 0, z: 1 },
    mouse: { x: -9999, y: -9999 },
    photoReady: false,
    focusPoint: null, focusCenter: null, focusWord: null,
    lastMinZoom: 0,
    reveal: null, tween: null, photoAlpha: 0, fade: null,
    showPhoto: false, pinch: null,
    rebuildTimer: 0, badgeTimer: 0,
    usedFallbackFont: false, fontArrived: false,
    frame: 0, sceneDirty: true,
    hoverWords: new Set(),
    hoverLast: 0,
    pointer: { cx: 0, cy: 0, inside: false }
  };

  const measureCtx = makeCanvas(1, 1).getContext('2d');
  const sceneCv = makeCanvas(1, 1);
  const layerCv = makeCanvas(1, 1);
  const calm = window.matchMedia
    ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };

  const phase = () => document.body.dataset.phase;
  const setPhase = (p) => { document.body.dataset.phase = p; };
  const isDone = () => phase() === 'done';

  /* ---- 5. Canvas sizing -------------------------------------------------- */

  function fitCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
    const cw = window.innerWidth;
    const ch = window.innerHeight;
    const pw = Math.max(1, Math.floor(cw * dpr));
    const ph = Math.max(1, Math.floor(ch * dpr));
    state.dpr = dpr;
    cv.style.width  = cw + 'px';
    cv.style.height = ch + 'px';
    if (cv.width === pw && cv.height === ph) return false;
    cv.width = sceneCv.width = pw;
    cv.height = sceneCv.height = ph;
    return true;
  }

  /* ---- 6. Resource preparation ------------------------------------------ */

  function loadImage() {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.decoding = 'async';
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        const ok = () => resolve(img);
        if (img.decode) img.decode().then(ok, ok);
        else ok();
      };
      img.onerror = () => reject(new Error('load'));
      img.src = PHOTO_FILE;
    });
  }

  function loadFonts() {
    if (!document.fonts || !document.fonts.load) return Promise.resolve();
    const text = LANGUAGES.join('');
    const load = Promise.all([
      document.fonts.load(`600 6px "Cormorant Garamond"`, text),
      document.fonts.load(`500 12px "Cormorant Garamond"`, text)
    ]).then((faces) => {
      if (!faces[0].length) state.usedFallbackFont = true;
    }, () => { state.usedFallbackFont = true; });

    const timeout = new Promise((done) => setTimeout(() => done('late'), FONT_WAIT_MS));
    return Promise.race([load, timeout]).then((r) => {
      if (r === 'late') state.usedFallbackFont = true;
    });
  }

  function watchLateFonts() {
    if (!document.fonts || !document.fonts.addEventListener) return;
    document.fonts.addEventListener('loadingdone', (e) => {
      const ours = Array.from(e.fontfaces || [])
        .some((f) => f.family.indexOf('Cormorant') !== -1);
      if (ours && state.usedFallbackFont) {
        state.fontArrived = true;
        applyLateFont();
      }
    });
  }

  function applyLateFont() {
    if (!state.fontArrived || !state.photoReady) return;
    if (phase() === 'opening' || phase() === 'reveal') return;
    state.fontArrived = state.usedFallbackFont = false;
    rebuild();
    if (phase() === 'sealed') setInitialCamera();
    invalidate();
  }

  function showError() {
    if (envelope) envelope.disabled = true;
    if (!hint) return;
    hint.innerHTML = location.protocol === 'file:'
      ? 'Could not load <b>mj.jpg</b>.<br>Open this page through a web server, not by double-clicking the file.'
      : 'Could not load <b>mj.jpg</b>.<br>Put <b>mj.jpg</b> next to <b>index.html</b> and reload.';
    hint.classList.remove('hidden');
    hint.classList.add('error');
    hint.style.display = '';
  }

  function ingestImage(img) {
    const srcW = img.naturalWidth || img.width;
    const srcH = img.naturalHeight || img.height;
    if (!srcW || !srcH) throw new Error('Image has zero dimensions');

    const scale = Math.min(1, MAX_WORLD_DIM / Math.max(srcW, srcH));
    state.img = img;
    state.W = Math.round(srcW * scale);
    state.H = Math.round(srcH * scale);

    const pc = makeCanvas(state.W, state.H);
    const pctx = pc.getContext('2d', { willReadFrequently: true });
    pctx.imageSmoothingQuality = 'high';
    pctx.drawImage(img, 0, 0, state.W, state.H);
    state.photoData = pctx.getImageData(0, 0, state.W, state.H).data;

    state.photoReady = true;
    buildLocalLight();
    state.focusPoint = pickInitialFocus();
    rebuild();
    buildSideText();
    setInitialCamera();

    if (hint) {
      hint.classList.add('hidden');
      hint.style.display = 'none';
    }
    invalidate();
  }

  const ready = () => Promise.all([loadImage(), loadFonts()])
    .then(([img]) => ingestImage(img));

  /* ---- 7. Opacity map ---------------------------------------------------- */

  function buildLocalLight() {
    const { W, H, img } = state;
    const sw = Math.max(1, Math.round(W / 40)), sh = Math.max(1, Math.round(H / 40));
    const small = makeCanvas(sw, sh);
    const sg = small.getContext('2d');
    sg.imageSmoothingQuality = 'high';
    sg.drawImage(img, 0, 0, sw, sh);
    const big = makeCanvas(W, H);
    const bg = big.getContext('2d', { willReadFrequently: true });
    bg.imageSmoothingQuality = 'high';
    bg.drawImage(small, 0, 0, W, H);
    state.localLight = bg.getImageData(0, 0, W, H).data;
  }

  function buildTone() {
    const { W, H, photoData, localLight } = state;
    const tone = state.toneCv || makeCanvas(W, H);
    const g = tone.getContext('2d');
    const out = g.createImageData(W, H);
    const d = out.data;
    const lum = (a, i) => (0.299 * a[i] + 0.587 * a[i + 1] + 0.114 * a[i + 2]) / 255;

    for (let y = 0, i = 0; y < H; y++) {
      for (let x = 0; x < W; x++, i += 4) {
        const l = lum(photoData, i);
        let v = l + (l - lum(localLight, i)) * DETAIL;
        v = clamp(((v - 0.5) * CFG.contrast + 0.5) * CFG.brightness, 0, 1);
        v = Math.pow(clamp((v - 0.08) / 0.72, 0, 1), TONE_GAMMA);

        const r = Math.hypot((x / W - FACE.x) / FACE.rx, (y / H - FACE.y) / FACE.ry);
        const t = clamp((r - 0.8) / 0.7, 0, 1);
        const depth = lerp(1, OUTSIDE_ALPHA, t * t * (3 - 2 * t));

        d[i] = INK[0];
        d[i + 1] = INK[1];
        d[i + 2] = INK[2];
        d[i + 3] = 255 * (0.07 + 0.93 * v) * depth;
      }
    }
    g.putImageData(out, 0, 0);
    state.toneCv = tone;
  }

  /* ---- 8. Word layout ---------------------------------------------------- */

  function fontStr() { return `600 ${CFG.fontPx}px ${CFG.font}`; }

  function makeWord(text, x, y, w, seed) {
    return { text, x, y, w, cx: x + w / 2, cy: y, seed,
             layer: Math.floor(seed * 997) % LAYERS };
  }

  function buildWords() {
    const { W, H } = state;
    const random = seeded(20260214);
    const pick = () => LANGUAGES[(random() * LANGUAGES.length) | 0];
    state.words = [];
    measureCtx.font = fontStr();

    for (let y = CFG.line / 2; y < H; y += CFG.line) {
      let x = -random() * 16;
      let guard = 0;
      while (x < W && guard++ < 900) {
        let text = pick();
        let tw = measureCtx.measureText(text).width;
        if (x + tw > W) {
          for (let k = 0; k < 14 && x + tw > W; k++) {
            const c = pick();
            const cw = measureCtx.measureText(c).width;
            if (cw < tw) { text = c; tw = cw; }
          }
        }
        state.words.push(makeWord(text, x, y, tw, random() * 10));
        x += Math.max(CFG.fontPx * 0.75, tw * (1 - WORD_OVERLAP)) +
             CFG.gap * 0.35;
      }
    }
  }

  function pickInitialFocus() {
    const { W, H, photoData } = state;
    const random = seeded(7);
    const lum = (x, y) => {
      const p = (clamp(y | 0, 0, H - 1) * W + clamp(x | 0, 0, W - 1)) * 4;
      return (0.299 * photoData[p] + 0.587 * photoData[p + 1] +
              0.114 * photoData[p + 2]) / 255;
    };
    let best = { x: W / 2, y: H / 2 };
    let bestScore = -Infinity;
    for (let i = 0; i < 24; i++) {
      const x = W * (0.3 + random() * 0.4);
      const y = H * (0.3 + random() * 0.4);
      let sum = 0, sq = 0;
      for (let dy = -8; dy <= 8; dy += 8) {
        for (let dx = -8; dx <= 8; dx += 8) {
          const v = lum(x + dx, y + dy);
          sum += v;
          sq += v * v;
        }
      }
      const score = (sq / 9 - (sum / 9) * (sum / 9)) * 2 +
                    (1 - Math.abs(lum(x, y) - 0.5) * 1.5);
      if (score > bestScore) { bestScore = score; best = { x, y }; }
    }
    return best;
  }

  function forceFocusWord() {
    const focus = state.focusPoint;
    measureCtx.font = fontStr();
    const w = measureCtx.measureText(FOCUS_WORD_TEXT).width;
    const half = CFG.line / 2;
    const y = Math.round((focus.y - half) / CFG.line) * CFG.line + half;
    const left = focus.x - w / 2;

    let gapStart = left, gapEnd = left + w;
    state.words = state.words.filter((wd) => {
      if (Math.abs(wd.y - y) > half ||
          wd.x + wd.w < left - 2 || wd.x > left + w + 2) return true;
      gapStart = Math.min(gapStart, wd.x);
      gapEnd = Math.max(gapEnd, wd.x + wd.w);
      return false;
    });

    [[gapStart, left - CFG.gap], [left + w + CFG.gap, gapEnd]].forEach(([a, b]) => {
      if (b - a < 2) return;
      const filler = makeWord('I love you', a, y, b - a, 0);
      filler.max = b - a;
      state.words.push(filler);
    });

    state.focusWord = makeWord(FOCUS_WORD_TEXT, left, y, w, 0);
    state.words.push(state.focusWord);
    state.focusCenter = { x: focus.x, y };
  }

  function buildGrid() {
    const grid = new Map();
    const half = CFG.line / 2;
    state.words.forEach((w, i) => { w._i = i; });
    for (const w of state.words) {
      for (let gx = Math.floor(w.x / CELL); gx <= Math.floor((w.x + w.w) / CELL); gx++) {
        for (let gy = Math.floor((w.y - half) / CELL); gy <= Math.floor((w.y + half) / CELL); gy++) {
          const k = gx + ',' + gy;
          let a = grid.get(k);
          if (!a) grid.set(k, a = []);
          a.push(w);
        }
      }
    }
    state.grid = grid;
  }

  /* Results sorted by layer then original index to match the bitmap order. */
  function queryRect(x0, y0, x1, y1) {
    const out = [], seen = new Set();
    const half = CFG.line / 2;
    x0 = Math.max(x0, -CELL);
    y0 = Math.max(y0, -CELL);
    x1 = Math.min(x1, state.W + CELL);
    y1 = Math.min(y1, state.H + CELL);
    for (let gx = Math.floor(x0 / CELL); gx <= Math.floor(x1 / CELL); gx++) {
      for (let gy = Math.floor(y0 / CELL); gy <= Math.floor(y1 / CELL); gy++) {
        const a = state.grid.get(gx + ',' + gy);
        if (!a) continue;
        for (const w of a) {
          if (seen.has(w)) continue;
          seen.add(w);
          if (w.x + w.w < x0 || w.x > x1 || w.y + half < y0 || w.y - half > y1) continue;
          out.push(w);
        }
      }
    }
    out.sort((a, b) => a.layer - b.layer || a._i - b._i);
    return out;
  }

  /* ---- 9. Letters and drift ---------------------------------------------- */

  function textSetup(g) {
    g.font = fontStr();
    g.textBaseline = 'middle';
    g.textAlign = 'start';
  }

  function drift(layer, t, zoom = 1) {
    if (t === null) return { x: 0, y: 0, a: 1 };
    const p = (layer / LAYERS) * Math.PI * 2;
    const reach = FLOAT_PX * Math.min(1, 4 / zoom);
    return {
      x: reach * 0.6 * Math.sin(t * 0.65 + p * 1.7),
      y: reach * Math.sin(t * 0.95 + p),
      a: 0.9 + 0.1 * Math.sin(t * 0.8 + p)
    };
  }

  /* Base white letters, then alpha from the tone map. */
  function stencil(g, words, t, zoom = 1) {
    const sorted = words.slice().sort((a, b) => a.layer - b.layer || a._i - b._i);
    textSetup(g);
    g.fillStyle = g.strokeStyle = '#fff';
    g.lineWidth = CFG.fontPx * STROKE_W * Math.min(1, 1.5 / zoom);
    const offsets = [];
    for (let i = 0; i < LAYERS; i++) offsets.push(drift(i, t, zoom));
    for (const w of sorted) {
      const o = offsets[w.layer];
      const max = w.max || 10000;
      g.globalAlpha = o.a;
      g.fillText(w.text, w.x + o.x, w.y + o.y, max);
      g.strokeText(w.text, w.x + o.x, w.y + o.y, max);
    }
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'destination-in';
    g.imageSmoothingQuality = 'high';
    g.drawImage(state.toneCv, 0, 0, state.W, state.H);
    g.globalCompositeOperation = 'source-over';
  }

  /* Hover-aware letters. Same word order as stencil (layer then index), so
     the hovered region lines up pixel-for-pixel with the bitmap backdrop.

     Pass 1 — white base. Direct word zoomed & lifted; nearby words subtly
              zoomed. Then destination-in with the tone map.
     Pass 2 — nearby words overlaid with their photograph colour + glow,
              at the same near-zoomed position as pass 1.
     Pass 3 — direct word overlaid with colour + strong glow, on top. */
  function stencilHover(g, words, t, zoom = 1) {
    const sorted = words.slice().sort((a, b) => a.layer - b.layer || a._i - b._i);
    textSetup(g);
    const baseLineW = CFG.fontPx * STROKE_W * Math.min(1, 1.5 / zoom);
    g.lineWidth = baseLineW;
    const offsets = [];
    for (let i = 0; i < LAYERS; i++) offsets.push(drift(i, t, zoom));

    /* Pass 1: white base (direct & nearby zoomed so pass 2/3 align) */
    g.fillStyle = g.strokeStyle = '#fff';
    for (const w of sorted) {
      const o = offsets[w.layer];
      const max = w.max || 10000;
      const dp = w._direct || 0;
      const hp = w._hover || 0;
      g.globalAlpha = o.a;

      const s = 1 + HOVER_ZOOM * dp + NEAR_ZOOM * (dp > 0.005 ? 0 : hp);
      const lift = -CFG.fontPx * HOVER_LIFT * dp;

      if (s > 1.001 || lift !== 0) {
        g.save();
        g.translate(w.x + o.x + w.w / 2, w.y + o.y + lift);
        g.scale(s, s);
        g.fillText(w.text, -w.w / 2, 0, max);
        g.lineWidth = baseLineW * (1 + 0.7 * dp);
        g.strokeText(w.text, -w.w / 2, 0, max);
        g.restore();
        g.lineWidth = baseLineW;
      } else {
        g.fillText(w.text, w.x + o.x, w.y + o.y, max);
        g.strokeText(w.text, w.x + o.x, w.y + o.y, max);
      }
    }
    g.globalAlpha = 1;

    g.globalCompositeOperation = 'destination-in';
    g.imageSmoothingQuality = 'high';
    g.drawImage(state.toneCv, 0, 0, state.W, state.H);
    g.globalCompositeOperation = 'source-over';

    /* Pass 2: nearby coloured words, glow + near zoom */
    for (const w of sorted) {
      const hp = w._hover || 0;
      const dp = w._direct || 0;
      if (hp <= 0.005 || dp > 0.005) continue;
      const o = offsets[w.layer];
      const max = w.max || 10000;
      const col = w._col || INK;

      /* Colour blended from white at hp=0 to full photo colour at hp=1 */
      const r  = Math.round(255 + (col[0] - 255) * hp);
      const gr = Math.round(255 + (col[1] - 255) * hp);
      const b  = Math.round(255 + (col[2] - 255) * hp);

      g.fillStyle = g.strokeStyle = `rgb(${r},${gr},${b})`;
      g.globalAlpha = Math.min(1, hp * 1.15);

      /* Soft glow directly on the text itself */
      g.shadowColor = `rgba(${col[0]},${col[1]},${col[2]},${Math.min(1, hp * 0.85)})`;
      g.shadowBlur = CFG.fontPx * NEAR_GLOW * hp;
      g.shadowOffsetX = 0;
      g.shadowOffsetY = 0;

      const s = 1 + NEAR_ZOOM * hp;
      if (s > 1.001) {
        g.save();
        g.translate(w.x + o.x + w.w / 2, w.y + o.y);
        g.scale(s, s);
        g.fillText(w.text, -w.w / 2, 0, max);
        g.strokeText(w.text, -w.w / 2, 0, max);
        g.restore();
      } else {
        g.fillText(w.text, w.x + o.x, w.y + o.y, max);
        g.strokeText(w.text, w.x + o.x, w.y + o.y, max);
      }
    }
    g.shadowBlur = 0;
    g.shadowColor = 'transparent';
    g.globalAlpha = 1;

    /* Pass 3: direct word — colour + strong glow + lift + zoom, on top */
    for (const w of sorted) {
      const dp = w._direct || 0;
      if (dp <= 0.005) continue;
      const o = offsets[w.layer];
      const max = w.max || 10000;
      const col = w._col || INK;
      const r  = Math.min(255, Math.round(col[0] * 1.10 + 18));
      const gr = Math.min(255, Math.round(col[1] * 1.10 + 18));
      const b  = Math.min(255, Math.round(col[2] * 1.10 + 18));

      g.fillStyle = g.strokeStyle = `rgb(${r},${gr},${b})`;
      g.shadowColor = `rgba(${r},${gr},${b},0.95)`;
      g.shadowBlur = CFG.fontPx * HOVER_GLOW * dp;
      g.shadowOffsetX = 0;
      g.shadowOffsetY = 0;

      const s = 1 + HOVER_ZOOM * dp;
      const lift = -CFG.fontPx * HOVER_LIFT * dp;

      g.save();
      g.translate(w.x + o.x + w.w / 2, w.y + o.y + lift);
      g.scale(s, s);
      g.globalAlpha = Math.min(1, dp * 1.2);
      g.fillText(w.text, -w.w / 2, 0, max);
      g.lineWidth = baseLineW * (1 + 0.7 * dp);
      g.strokeText(w.text, -w.w / 2, 0, max);
      g.restore();
      g.lineWidth = baseLineW;
    }
    g.shadowBlur = 0;
    g.shadowColor = 'transparent';
    g.globalAlpha = 1;
  }

  function buildBitmaps() {
    const { W, H } = state;
    const s = BITMAP_SCALE;
    for (let i = 0; i < LAYERS; i++) {
      const big = state.layersBig[i] || makeCanvas(Math.round(W * s), Math.round(H * s));
      const bg = big.getContext('2d');
      bg.setTransform(1, 0, 0, 1, 0, 0);
      bg.clearRect(0, 0, big.width, big.height);
      bg.setTransform(s, 0, 0, s, 0, 0);
      stencil(bg, state.words.filter((w) => w.layer === i), null);

      const small = state.layersSmall[i] || makeCanvas(W, H);
      const sg = small.getContext('2d');
      sg.clearRect(0, 0, W, H);
      sg.imageSmoothingQuality = 'high';
      sg.drawImage(big, 0, 0, W, H);

      state.layersBig[i] = big;
      state.layersSmall[i] = small;
    }
  }

  function rebuild() {
    state.hoverWords.clear();
    buildTone();
    buildWords();
    forceFocusWord();
    buildGrid();
    buildBitmaps();
    state.sceneDirty = true;
  }

  /* ---- 10. Side text ----------------------------------------------------- */

  function buildSideText() {
    const random = seeded(99);
    const fontPx = Math.round(Math.max(10, Math.round(window.innerWidth / 150)) * state.dpr);
    const rowH = Math.round(fontPx * 2);
    const gap = Math.round(fontPx * 0.8);
    measureCtx.font = `500 ${fontPx}px ${CFG.font}`;

    const items = [];
    for (let y = rowH / 2; y < cv.height; y += rowH) {
      let x = -random() * fontPx * 3;
      let guard = 0;
      while (x < cv.width && guard++ < 200) {
        const text = LANGUAGES[(random() * LANGUAGES.length) | 0];
        const w = measureCtx.measureText(text).width;
        items.push({ text, x, y, w,
          alpha: lerp(SIDE_TEXT_ALPHA_MIN, SIDE_TEXT_ALPHA_MAX, random()) });
        x += w + gap;
      }
    }
    state.sideTextItems = items;
    state.sideTextSize = fontPx;
    state.sceneDirty = true;
  }

  function drawSideText(g, cam, vw, vh, k) {
    const left = vw / 2 - cam.x * cam.z;
    const top = vh / 2 - cam.y * cam.z;
    const right = left + state.W * cam.z;
    const bottom = top + state.H * cam.z;
    const size = state.sideTextSize * k;

    g.font = `500 ${size}px ${CFG.font}`;
    g.textBaseline = 'middle';
    g.textAlign = 'start';
    for (const item of state.sideTextItems) {
      const x = item.x * k, y = item.y * k, w = item.w * k;
      if (x + w > left && x < right && y + size / 2 > top && y - size / 2 < bottom) continue;
      g.fillStyle = `rgba(${INK}, ${item.alpha * 0.6})`;
      g.fillText(item.text, x, y);
    }
  }

  /* ---- 11. Camera ------------------------------------------------------- */

  const minZoom = () => Math.min(cv.width / state.W, cv.height / state.H);
  const maxZoom = () => minZoom() * MAX_ZOOM_MULT;

  function clampedCentre(x, y, z) {
    const halfW = cv.width / z / 2;
    const halfH = cv.height / z / 2;
    return {
      x: state.W <= halfW * 2 ? state.W / 2 : clamp(x, halfW, state.W - halfW),
      y: state.H <= halfH * 2 ? state.H / 2 : clamp(y, halfH, state.H - halfH)
    };
  }

  function clampCamera() {
    const cam = state.cam;
    cam.z = clamp(cam.z, minZoom(), maxZoom());
    Object.assign(cam, clampedCentre(cam.x, cam.y, cam.z));
  }

  function zoomAt(factor, wx, wy) {
    const cam = state.cam;
    const z = clamp(cam.z * factor, minZoom(), maxZoom());
    const k = z / cam.z;
    cam.x = wx - (wx - cam.x) / k;
    cam.y = wy - (wy - cam.y) / k;
    cam.z = z;
    clampCamera();
    invalidate(true);
  }

  function screenToWorld(clientX, clientY) {
    const rect = cv.getBoundingClientRect();
    const d = cv.width / rect.width;
    const cam = state.cam;
    return {
      x: cam.x + ((clientX - rect.left) * d - cv.width / 2) / cam.z,
      y: cam.y + ((clientY - rect.top) * d - cv.height / 2) / cam.z
    };
  }

  function closeUp() {
    const z = minZoom() * INITIAL_ZOOM_MULT;
    const c = clampedCentre(state.focusCenter.x, state.focusCenter.y, z);
    return { x: c.x, y: c.y, z };
  }

  function fullView() {
    return { x: state.W / 2, y: state.H / 2, z: minZoom() };
  }

  function setInitialCamera() {
    Object.assign(state.cam, closeUp());
    state.lastMinZoom = minZoom();
    state.sceneDirty = true;
  }

  function cameraBetween(from, to, anchor, e) {
    const z = from.z * Math.pow(to.z / from.z, e);
    const sx = lerp((anchor.x - from.x) * from.z, (anchor.x - to.x) * to.z, e);
    const sy = lerp((anchor.y - from.y) * from.z, (anchor.y - to.y) * to.z, e);
    state.cam.x = anchor.x - sx / z;
    state.cam.y = anchor.y - sy / z;
    state.cam.z = z;
    state.sceneDirty = true;
  }

  function resetView() {
    if (!state.photoReady || !isDone()) return;
    state.tween = {
      from: Object.assign({}, state.cam),
      anchor: { x: state.cam.x, y: state.cam.y },
      start: performance.now()
    };
    invalidate();
  }

  /* ---- 12. Renderer ------------------------------------------------------ */

  function visibleWords(cam, vw, vh) {
    const hw = vw / cam.z / 2 + 20;
    const hh = vh / cam.z / 2 + 10;
    return queryRect(cam.x - hw, cam.y - hh, cam.x + hw, cam.y + hh);
  }

  function applyCamera(g, cam, vw, vh) {
    g.setTransform(cam.z, 0, 0, cam.z, vw / 2 - cam.x * cam.z, vh / 2 - cam.y * cam.z);
  }

  function drawScene(g, vw, vh, cam, k) {
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, vw, vh);
    drawSideText(g, cam, vw, vh, k);
    applyCamera(g, cam, vw, vh);
    g.fillStyle = '#050307';
    g.fillRect(0, 0, state.W, state.H);
    g.setTransform(1, 0, 0, 1, 0, 0);
  }

  function drawPortrait(g, cam, vw, vh, t, moving) {
    const list = cam.z > BITMAP_SCALE * 1.05 ? visibleWords(cam, vw, vh) : null;

    if (list && (!moving || list.length <= LIVE_MAX_WORDS)) {
      if (layerCv.width !== vw || layerCv.height !== vh) {
        layerCv.width = vw;
        layerCv.height = vh;
      }
      const lg = layerCv.getContext('2d');
      lg.setTransform(1, 0, 0, 1, 0, 0);
      lg.clearRect(0, 0, vw, vh);
      applyCamera(lg, cam, vw, vh);
      stencil(lg, list, t, cam.z);
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.drawImage(layerCv, 0, 0);
    } else {
      applyCamera(g, cam, vw, vh);
      g.imageSmoothingEnabled = true;
      g.imageSmoothingQuality = 'high';
      const set = cam.z <= 1 ? state.layersSmall : state.layersBig;
      for (let i = 0; i < LAYERS; i++) {
        const o = drift(i, t);
        g.globalAlpha = o.a;
        g.drawImage(set[i], o.x, o.y, state.W, state.H);
      }
      g.globalAlpha = 1;
      g.setTransform(1, 0, 0, 1, 0, 0);
    }
  }

  /* Redraws only the hovered words' region as live text with colour + glow.
     Same words, same order as the backdrop → no overlay, no ghosting, no
     visible boundary. The clear rect is built strictly from hovered words'
     extents (including their zoom + lift), so non-hovered words straddling
     the boundary are redrawn identically (white) and stay continuous. */
  function drawHoverRegion(g, cam, vw, vh, t) {
    const set = state.hoverWords;
    if (!set.size) return;

    const zoom = cam.z > BITMAP_SCALE * 1.05 ? cam.z : 1;
    const margin = CFG.fontPx * 4;

    let bx0 = Infinity, by0 = Infinity, bx1 = -Infinity, by1 = -Infinity;

    /* Extent of a word including near-zoom / direct-zoom / lift */
    const extend = (w) => {
      const o = drift(w.layer, t, zoom);
      const dp = w._direct || 0;
      const hp = w._hover || 0;
      const s = 1 + HOVER_ZOOM * dp + NEAR_ZOOM * (dp > 0.005 ? 0 : hp);
      const lift = -CFG.fontPx * HOVER_LIFT * dp;
      const cx = w.x + o.x + w.w / 2;
      const cy = w.y + o.y + lift;
      const hw = (w.w / 2) * s + margin;
      const hh = (CFG.line / 2) * s + margin;
      bx0 = Math.min(bx0, cx - hw);
      bx1 = Math.max(bx1, cx + hw);
      by0 = Math.min(by0, cy - hh);
      by1 = Math.max(by1, cy + hh);
    };

    /* Box = union of hovered words' full extents (+ margin) */
    for (const w of set) extend(w);
    if (!isFinite(bx0)) return;

    /* Any word whose drifted extent can overlap the box must be redrawn.
       drift ≤ FLOAT_PX, so querying base positions with pad = FLOAT_PX
       captures every such word. */
    const pad = FLOAT_PX + 0.5;
    const regionWords = queryRect(bx0 - pad, by0 - pad, bx1 + pad, by1 + pad);
    if (!regionWords.length) return;

    /* Screen rect (clamped to canvas) */
    const sx0 = (bx0 - cam.x) * cam.z + vw / 2;
    const sy0 = (by0 - cam.y) * cam.z + vh / 2;
    const sx1 = (bx1 - cam.x) * cam.z + vw / 2;
    const sy1 = (by1 - cam.y) * cam.z + vh / 2;

    const cx0 = Math.max(0, Math.floor(sx0));
    const cy0 = Math.max(0, Math.floor(sy0));
    const cx1 = Math.min(vw, Math.ceil(sx1));
    const cy1 = Math.min(vh, Math.ceil(sy1));
    const cw = cx1 - cx0;
    const ch = cy1 - cy0;
    if (cw <= 0 || ch <= 0) return;

    /* Render regionWords fresh with hover effects into the scratch canvas */
    if (layerCv.width !== vw || layerCv.height !== vh) {
      layerCv.width = vw;
      layerCv.height = vh;
    }
    const lg = layerCv.getContext('2d');
    lg.setTransform(1, 0, 0, 1, 0, 0);
    lg.clearRect(0, 0, vw, vh);
    applyCamera(lg, cam, vw, vh);
    stencilHover(lg, regionWords, t, zoom);

    /* Clear the region on the main canvas and composite the fresh render.
       Because regionWords covers every word whose pixels live in this rect,
       the clear never exposes a hole. */
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.save();
    g.beginPath();
    g.rect(cx0, cy0, cw, ch);
    g.clip();
    g.clearRect(cx0, cy0, cw, ch);
    g.drawImage(layerCv, 0, 0);
    g.restore();
  }

  function drawFocusGlow(g, strength, t) {
    const w = state.focusWord;
    if (!w || strength <= 0) return;
    const o = drift(w.layer, t, state.cam.z);
    applyCamera(g, state.cam, cv.width, cv.height);
    textSetup(g);
    g.globalAlpha = strength;
    g.fillStyle = `rgb(${INK})`;
    g.fillText(w.text, w.x + o.x, w.y + o.y);
    g.globalAlpha = 1;
    g.setTransform(1, 0, 0, 1, 0, 0);
  }

  function drawPhoto(g, cam, vw, vh, alpha) {
    applyCamera(g, cam, vw, vh);
    g.globalAlpha = alpha;
    g.imageSmoothingEnabled = true;
    g.imageSmoothingQuality = 'high';
    g.drawImage(state.img, 0, 0, state.W, state.H);
    g.globalAlpha = 1;
    g.setTransform(1, 0, 0, 1, 0, 0);
  }

  /* ---- 12b. Hover colour (direct on the words) -------------------------- */

  function sampleColour(w) {
    const { W, H, photoData } = state;
    const cx = clamp(Math.round(w.cx), 0, W - 1);
    const cy = clamp(Math.round(w.cy), 0, H - 1);
    let r = 0, g = 0, b = 0, n = 0;

    for (let y = cy - 2; y <= cy + 2; y++) {
      if (y < 0 || y >= H) continue;
      for (let x = cx - 2; x <= cx + 2; x++) {
        if (x < 0 || x >= W) continue;
        const i = (y * W + x) * 4;
        r += photoData[i];
        g += photoData[i + 1];
        b += photoData[i + 2];
        n++;
      }
    }

    return n
      ? [Math.round(r / n), Math.round(g / n), Math.round(b / n)]
      : [255, 255, 255];
  }

  function updateHover(now, t) {
    const dt = Math.min(80, Math.max(0, now - state.hoverLast));
    state.hoverLast = now;
    const set = state.hoverWords;

    const targets = new Map();
    let directWord = null;

    if (isDone() && state.photoAlpha < 1 &&
        !state.tween && !state.fade && state.pointer.inside) {
      Object.assign(
        state.mouse,
        screenToWorld(state.pointer.cx, state.pointer.cy)
      );
      const mx = state.mouse.x, my = state.mouse.y;
      const zoom = state.cam.z > BITMAP_SCALE * 1.05 ? state.cam.z : 1;
      const R = Math.max(CFG.hover, CFG.fontPx * 2);
      const half = CFG.line / 2;

      const list = queryRect(mx - R, my - R, mx + R, my + R);

      let best = null, bestCDist = Infinity;
      const info = [];

      for (const w of list) {
        const o = drift(w.layer, t, zoom);
        const cx = w.x + o.x + w.w / 2;
        const cy = w.y + o.y;
        const dx = Math.max(0, Math.abs(mx - cx) - w.w / 2);
        const dy = Math.max(0, Math.abs(my - cy) - half);
        const rectDist = Math.hypot(dx, dy);
        const cdist = Math.hypot(mx - cx, my - cy);
        info.push({ w, cx, cy, cdist });

        if (rectDist < 0.5 && cdist < bestCDist) {
          bestCDist = cdist;
          best = w;
        }
      }

      directWord = best;

      for (const { w, cdist } of info) {
        let strength;
        if (w === best) {
          strength = 1;
        } else if (cdist < R) {
          const u = 1 - cdist / R;
          strength = u * u * HOVER_NEAR_MAX;
        } else {
          continue;
        }
        if (strength > 0.005) {
          targets.set(w, strength);
          if (!w._col) w._col = sampleColour(w);
        }
      }
    }

    for (const w of targets.keys()) {
      if (!set.has(w)) {
        w._hover = w._hover || 0;
        w._direct = w._direct || 0;
        set.add(w);
      }
    }

    let changed = false;
    const kH = 1 - Math.exp(-dt / 110);
    const kD = 1 - Math.exp(-dt / 90);

    for (const w of Array.from(set)) {
      const goal = targets.get(w) || 0;
      const goalD = (w === directWord) ? 1 : 0;

      const cur = w._hover || 0;
      let next = cur + (goal - cur) * kH;
      if (goal === 0 && next < 0.005) next = 0;
      if (goal === 1 && next > 0.995) next = 1;
      if (next !== cur) changed = true;
      w._hover = next;

      const curD = w._direct || 0;
      let nextD = curD + (goalD - curD) * kD;
      if (goalD === 0 && nextD < 0.005) nextD = 0;
      if (goalD === 1 && nextD > 0.995) nextD = 1;
      if (nextD !== curD) changed = true;
      w._direct = nextD;

      if (next === 0 && nextD === 0) set.delete(w);
    }

    return changed;
  }

  /* ---- 13. Frame scheduling --------------------------------------------- */

  function invalidate(sceneChanged) {
    if (sceneChanged) state.sceneDirty = true;
    if (!state.frame) state.frame = requestAnimationFrame(render);
  }

  function updateReveal(now) {
    const r = state.reveal;
    r.t += Math.min(100, Math.max(0, now - r.last));
    r.last = now;

    const from = closeUp();
    const to = fullView();
    const zoomT = clamp((r.t - HOLD_MS) / ZOOM_MS, 0, 1);

    if (r.reduced) {
      const cam = zoomT > 0 ? to : from;
      if (state.cam.z !== cam.z) { Object.assign(state.cam, cam); state.sceneDirty = true; }
    } else if (zoomT !== r.zoomT) {
      cameraBetween(from, to, state.focusCenter, easeInOutCubic(zoomT));
    }
    r.zoomT = zoomT;

    if (r.t >= HOLD_MS + ZOOM_MS + PAUSE_MS) finishReveal();
  }

  function render(now) {
    state.frame = 0;
    if (!state.photoReady) return;

    const floating = !calm.matches && state.photoAlpha < 1 &&
      (phase() === 'reveal' || isDone());
    const busy = state.reveal || state.tween || state.fade || state.pinch ||
      state.sceneDirty || state.pointer.inside;

    if (floating && !busy && now - state.lastDraw < FLOAT_FRAME_MS) {
      invalidate();
      return;
    }

    state.lastDraw = now;
    const t = floating ? now / 1000 : null;

    if (state.reveal) updateReveal(now);

    if (state.tween) {
      const tw = state.tween;
      const tt = clamp((now - tw.start) / RESET_TWEEN_MS, 0, 1);
      cameraBetween(tw.from, fullView(), tw.anchor, easeInOutCubic(tt));
      if (tt >= 1) {
        state.tween = null;
        showZoomBadge();
      }
    }

    if (state.fade) {
      const ft = clamp((now - state.fade.start) / TOGGLE_MS, 0, 1);
      state.photoAlpha = lerp(state.fade.from, state.fade.to, ft);
      if (ft >= 1) state.fade = null;
    }

    const hoverChanged = updateHover(now, t);

    const moving = !!(state.tween || state.pinch ||
      (state.reveal && state.reveal.zoomT > 0 && state.reveal.zoomT < 1));

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, cv.width, cv.height);

    if (state.photoAlpha < 1) {
      if (state.sceneDirty) {
        drawScene(sceneCv.getContext('2d'), cv.width, cv.height, state.cam, 1);
        state.sceneDirty = false;
      }
      ctx.drawImage(sceneCv, 0, 0);
      drawPortrait(ctx, state.cam, cv.width, cv.height, t, moving);

      if (state.hoverWords.size > 0) {
        drawHoverRegion(ctx, state.cam, cv.width, cv.height, t);
      }

      if (state.reveal) {
        drawFocusGlow(ctx, 1 - easeInOutCubic(state.reveal.zoomT || 0), t);
      } else if (!isDone()) {
        drawFocusGlow(ctx, 1, t);
      }
    } else {
      drawSideText(ctx, state.cam, cv.width, cv.height, 1);
    }

    if (state.photoAlpha > 0) {
      drawPhoto(ctx, state.cam, cv.width, cv.height, state.photoAlpha);
    }

    if (state.reveal || state.tween || state.fade ||
        hoverChanged || floating) {
      invalidate();
    }
  }

  /* ---- 14. Opening sequence --------------------------------------------- */

  function once(el, type, matches, fallbackMs, done) {
    let fired = false;
    const run = (e) => {
      if (fired || (e && !matches(e))) return;
      fired = true;
      clearTimeout(timer);
      if (el) el.removeEventListener(type, run);
      done();
    };
    if (el) el.addEventListener(type, run);
    const timer = setTimeout(run, fallbackMs);
  }

  function openLetter() {
    setPhase('opening');
    const letter = envelope && envelope.querySelector('.envelope-letter');
    once(letter, 'animationend', (e) => e.target === letter, OPEN_FALLBACK_MS, () => {
      once(intro, 'transitionend',
        (e) => e.target === intro && e.propertyName === 'opacity',
        INTRO_FALLBACK_MS, startReveal);
      setPhase('reveal');
    });
  }

  function startReveal() {
    setInitialCamera();
    state.reveal = {
      t: 0,
      last: performance.now(),
      zoomT: 0,
      reduced: !!(window.matchMedia &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches)
    };
    invalidate();
  }

  function finishReveal() {
    state.reveal = null;
    state.photoAlpha = 0;
    state.showPhoto = false;
    Object.assign(state.cam, fullView());
    state.sceneDirty = true;
    setPhase('done');
    ['ui', 'panel', 'credit'].forEach((id) => {
      const el = $(id);
      if (el) el.removeAttribute('inert');
    });
    if (toggle) toggle.setAttribute('aria-pressed', 'false');
    applyLateFont();
  }

  function toggleView() {
    if (!state.photoReady || !isDone()) return;
    state.showPhoto = !state.showPhoto;
    state.fade = {
      from: state.photoAlpha,
      to: state.showPhoto ? 1 : 0,
      start: performance.now()
    };
    if (toggle) toggle.setAttribute('aria-pressed', String(state.showPhoto));
    invalidate();
  }

  /* ---- 15. Interactions -------------------------------------------------- */

  function bindInteractions(whenReady) {
    if (envelope) {
      envelope.addEventListener('click', () => {
        if (envelope.disabled || phase() !== 'sealed') return;
        envelope.disabled = true;
        whenReady.then((ok) => { if (ok) openLetter(); });
      });
    }

    const pointer = (e) => {
      state.pointer.cx = e.clientX;
      state.pointer.cy = e.clientY;
      state.pointer.inside = true;

      if (!state.photoReady || !isDone()) return;
      Object.assign(state.mouse, screenToWorld(e.clientX, e.clientY));
      invalidate();
    };
    cv.addEventListener('pointermove', pointer);
    cv.addEventListener('pointerleave', () => {
      state.pointer.inside = false;
      state.mouse.x = state.mouse.y = -9999;
      invalidate();
    });

    cv.addEventListener('wheel', (e) => {
      e.preventDefault();
      if (!state.photoReady || !isDone()) return;
      state.tween = null;
      const p = screenToWorld(e.clientX, e.clientY);
      zoomAt(Math.exp(-e.deltaY * 0.0015), p.x, p.y);

      state.pointer.cx = e.clientX;
      state.pointer.cy = e.clientY;
      state.pointer.inside = true;
      Object.assign(state.mouse, screenToWorld(e.clientX, e.clientY));

      showZoomBadge();
    }, { passive: false });

    cv.addEventListener('touchstart', (e) => {
      if (!isDone() || e.touches.length !== 2) return;
      state.tween = null;
      const [a, b] = e.touches;
      state.pinch = {
        d: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) || 1,
        cx: (a.clientX + b.clientX) / 2,
        cy: (a.clientY + b.clientY) / 2,
        z: state.cam.z
      };
    }, { passive: true });

    cv.addEventListener('touchmove', (e) => {
      if (!state.pinch || e.touches.length !== 2) return;
      e.preventDefault();
      const [a, b] = e.touches;
      const d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
      const p = screenToWorld(state.pinch.cx, state.pinch.cy);
      const target = clamp(state.pinch.z * (d / state.pinch.d), minZoom(), maxZoom());
      zoomAt(target / state.cam.z, p.x, p.y);
      showZoomBadge();
    }, { passive: false });

    const endPinch = () => {
      if (!state.pinch) return;
      state.pinch = null;
      invalidate(true);
    };
    cv.addEventListener('touchend', endPinch);
    cv.addEventListener('touchcancel', endPinch);

    cv.addEventListener('dblclick', resetView);

    const panel = $('panel');
    if ($('reset')) $('reset').addEventListener('click', resetView);
    if ($('save')) $('save').addEventListener('click', savePNG);
    if (toggle) toggle.addEventListener('click', toggleView);
    if ($('panelBtn') && panel) {
      $('panelBtn').addEventListener('click', () => panel.classList.toggle('on'));
    }

    bindRange('sFont',     'vFont',     'fontPx',     (v) => v,            true);
    bindRange('sLine',     'vLine',     'line',       (v) => v,            true);
    bindRange('sHover',    'vHover',    'hover',      (v) => v,            false);
    bindRange('sContrast', 'vContrast', 'contrast',   (v) => v.toFixed(2), true);
    bindRange('sBright',   'vBright',   'brightness', (v) => v.toFixed(2), true);

    let resizeFrame = 0;
    const onResize = () => {
      cancelAnimationFrame(resizeFrame);
      resizeFrame = requestAnimationFrame(handleResize);
    };
    window.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', onResize);
  }

  function bindRange(id, outId, key, fmt, needsRebuild) {
    const el = $(id);
    const out = $(outId);
    if (!el) return;
    el.value = CFG[key];
    if (out) out.textContent = fmt(CFG[key]);
    el.addEventListener('input', () => {
      CFG[key] = parseFloat(el.value);
      if (out) out.textContent = fmt(CFG[key]);
      if (needsRebuild) scheduleRebuild();
    });
  }

  function showZoomBadge() {
    if (!badge || !state.photoReady) return;
    badge.textContent = `× ${(state.cam.z / minZoom()).toFixed(2)}`;
    badge.classList.add('on');
    clearTimeout(state.badgeTimer);
    state.badgeTimer = setTimeout(() => badge.classList.remove('on'), 1200);
  }

  function handleResize() {
    const changed = fitCanvas();
    if (!state.photoReady || !changed) return;
    buildSideText();
    if (phase() === 'sealed' || phase() === 'opening') {
      setInitialCamera();
    } else if (!state.reveal && !state.tween) {
      state.cam.z = minZoom() * (state.cam.z / state.lastMinZoom);
      clampCamera();
    }
    if (state.reveal) state.reveal.zoomT = -1;
    state.lastMinZoom = minZoom();
    invalidate(true);
  }

  /* ---- 16. Rebuild & Save PNG ------------------------------------------- */

  function scheduleRebuild() {
    clearTimeout(state.rebuildTimer);
    state.rebuildTimer = setTimeout(() => {
      if (!state.photoReady) return;
      rebuild();
      invalidate();
    }, 160);
  }

  function savePNG() {
    if (!state.photoReady || !isDone()) return;
    const ratio = cv.width / cv.height;
    const outW = ratio >= 1 ? 1920 : 1080;
    const outH = ratio >= 1 ? Math.round(outW / ratio) : Math.round(1080 / ratio);
    const k = outW / cv.width;
    const cam = { x: state.cam.x, y: state.cam.y, z: state.cam.z * k };

    const art = makeCanvas(outW, outH);
    const ag = art.getContext('2d');
    if (state.showPhoto) {
      drawSideText(ag, cam, outW, outH, k);
      drawPhoto(ag, cam, outW, outH, 1);
    } else {
      drawScene(ag, outW, outH, cam, k);
      drawPortrait(ag, cam, outW, outH, null, false);
    }

    const out = makeCanvas(outW, outH);
    const g = out.getContext('2d');
    g.fillStyle = '#050307';
    g.fillRect(0, 0, outW, outH);
    g.drawImage(art, 0, 0);

    out.toBlob((blob) => {
      if (!blob) return;
      const a = document.createElement('a');
      a.download = 'love-letter-portrait.png';
      a.href = URL.createObjectURL(blob);
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 10000);
    }, 'image/png');
  }

  /* ---- 17. Background effects ------------------------------------------- */

  function buildEffects() {
    const fx = $('fx');
    if (!fx) return;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }

    const rand = (a, b) => a + Math.random() * (b - a);

    for (let i = 0; i < HEART_COUNT; i++) {
      const h = document.createElement('span');
      h.className = 'heart';
      h.textContent = '♥';
      h.setAttribute('aria-hidden', 'true');
      h.style.left = rand(2, 98).toFixed(2) + 'vw';
      h.style.fontSize = rand(9, 15).toFixed(1) + 'px';
      h.style.opacity = rand(0.24, 0.42).toFixed(2);
      h.style.animationDuration = rand(18, 34).toFixed(1) + 's';
      h.style.animationDelay = (-rand(0, 26)).toFixed(1) + 's';
      fx.appendChild(h);
    }

    for (let j = 0; j < SPARK_COUNT; j++) {
      const s = document.createElement('span');
      s.className = 'spark';
      s.setAttribute('aria-hidden', 'true');
      s.style.left = rand(0, 100).toFixed(2) + 'vw';
      s.style.bottom = rand(-20, 10).toFixed(1) + 'vh';
      s.style.animationDuration = rand(16, 40).toFixed(1) + 's';
      s.style.animationDelay = (-rand(0, 34)).toFixed(1) + 's';
      const sz = rand(2.0, 4.0).toFixed(1);
      s.style.width = sz + 'px';
      s.style.height = sz + 'px';
      fx.appendChild(s);
    }
  }

  /* ---- 18. Boot ---------------------------------------------------------- */

  function boot() {
    fitCanvas();
    buildEffects();
    watchLateFonts();
    const whenReady = ready().then(() => true, (err) => {
      console.error('[love-letter-portrait] Could not prepare the portrait.', err);
      showError();
      return false;
    });
    bindInteractions(whenReady);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, { once: true });
  } else {
    boot();
  }

})();
