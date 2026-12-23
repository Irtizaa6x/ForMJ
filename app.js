/* ==========================================================================
   Love Letter Portrait — app.js
   Renders a portrait of "I love you" in many languages over the user's photo.

   Sections
   --------
   1.  Configuration
   2.  Utilities
   3.  Languages
   4.  DOM & State
   5.  Canvas & Resize
   6.  Photo loading (decode-aware, race-free, first-paint safe)
   7.  Photo processing (luminance + auto-levels)
   8.  Word layout (multi-sample + spatial hash)
   9.  Base layer (pre-rendered greys)
   10. Side text (low-opacity, empty areas only)
   11. Camera (contain-fit, cursor-centred zoom, cinematic tween)
   12. Renderer (wide-view blit, zoomed-in vector, brush patch)
   13. Main loop (advances active tween)
   14. Interactions (pointer, wheel, pinch, controls)
   15. Rebuild & Save PNG
   16. Background effects (hearts + sparks)
   17. Boot
   ========================================================================== */

(function () {
  'use strict';

  /* ======================================================================== *
   * 1. CONFIGURATION
   * ======================================================================== */

  const PHOTO_FILE = 'mj.jpg';

  const CFG = {
    fontPx: 6,
    line: 7,
    gap: 4,
    hover: 40,          // default brush radius in pixels
    contrast: 1.30,
    brightness: 1.02,
    font: '"Cormorant Garamond", "Noto Serif", Georgia, serif'
  };

  const MAX_WORLD_DIM          = 2000;   // cap world resolution for layout speed
  const MAX_DPR                = 2;      // cap devicePixelRatio for perf
  const CELL                   = 64;     // spatial hash cell size (world px)
  const ZOOM_DIRECT_THRESH     = 1.25;   // above this zoom, draw words directly
  const SIDE_TEXT_ALPHA_MIN    = 0.16;
  const SIDE_TEXT_ALPHA_MAX    = 0.32;   // < 0.5 as required
  const HEART_COUNT            = 15;     // moderate increase from 12
  const SPARK_COUNT            = 40;     // moderate increase from 28

  const INITIAL_ZOOM_MULT      = 14;     // opening zoom relative to fit view
  const MAX_ZOOM_MULT          = 20;     // allow zooming in slightly beyond initial
  const RESET_TWEEN_MS         = 1800;   // cinematic reset duration
  const FOCUS_WORD_TEXT        = 'For You MJ';

  /* ======================================================================== *
   * 2. UTILITIES
   * ======================================================================== */

  const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
  const lerp  = (a, b, t) => a + (b - a) * t;
  const easeInOutCubic = (t) =>
    t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const $ = (id) => document.getElementById(id);

  /* ======================================================================== *
   * 3. LANGUAGES — "I love you" in 160+ languages + personal phrases
   * ======================================================================== */

  const LANGUAGES = [
    // Personal phrases (distributed naturally — same selection weight as
    // every other entry — but "For You MJ" is additionally forced at the
    // initial focus word by forceFocusWord()).
    'MJ',
    'MarJan',
    'MarJan Sarker',
    'For You My MJ',
    'I love you MJ',
    'For You MJ',

    // Major world languages
    'I love you',
    'मैं तुमसे प्यार करता हूँ',
    'मैं तुमसे प्यार करती हूँ',
    'আমি তোমাকে ভালোবাসি',
    "Je t'aime",
    'Te amo',
    'Ti amo',
    'Ich liebe dich',
    '사랑해',
    '愛してる',
    'Seni seviyorum',
    'Eu te amo',
    'Я тебя люблю',
    'أحبك',
    '我爱你',
    '我愛你',
    'Ik hou van je',
    'Jag älskar dig',
    'Jeg elsker deg',
    'Jeg elsker dig',
    'Rakastan sinua',
    'Kocham cię',
    'Miluji tě',
    'Ľúbim ťa',
    'Szeretlek',
    'Te iubesc',
    'Обичам те',
    "Σ' αγαπώ",
    'Волим те',
    'Volim te',
    'Ljubim te',
    'Aš tave myliu',
    'Es tevi mīlu',
    'Ma armastan sind',
    'Aku cinta kamu',
    'Saya sayang awak',
    'Mahal kita',
    'Anh yêu em',
    'ฉันรักเธอ',
    'Я тебе кохаю',
    'دوستت دارم',
    'אני אוהב אותך',
    'Nakupenda',
    'Ngiyakuthanda',
    'Ek is lief vir jou',
    'Ég elska þig',
    'Is breá liom thú',
    "Rwy'n dy garu di",
    'Tha gaol agam ort',
    'Maite zaitut',
    "T'estimo",
    'Ndiya kuthanda',
    'Ndinokuda',
    'Che ahayhu',
    'Munakuyki',
    'Aroha au ki a koe',
    'E aloha au iā ʻoe',
    "Oku ou 'ofa kiate koe",
    'Au domoni iko',

    // Indian languages
    'நான் உன்னை காதலிக்கிறேன்',
    'నేను నిన్ను ప్రేమిస్తున్నాను',
    'ನಾನು ನಿನ್ನನ್ನು ಪ್ರೀತಿಸುತ್ತೇನೆ',
    'ഞാൻ നിന്നെ സ്നേഹിക്കുന്നു',
    'मी तुझ्यावर प्रेम करतो',
    'હું તને પ્રેમ કરું છું',
    'ਮੈਂ ਤੈਨੂੰ ਪਿਆਰ ਕਰਦਾ ਹਾਂ',
    'ମୁଁ ତୁମକୁ ଭଲ ପାଏ',
    'मैं तुमसे प्रेम करता हूँ',
    'میں تم سے پیار کرتا ہوں',
    'میں تہاڈے نال پیار کردا ہاں',
    'मैं तुमसे माया गर्छु',
    'মই তোমাক ভাল পাওঁ',
    'मैं तोहरा से प्रेम करै छी',
    'मैं तोरा से प्यार करथों',

    // European variations
    'Te quiero',
    "Je t'adore",
    'Ti voglio bene',
    'Ich hab dich lieb',
    'Ik zie je graag',
    'Jag älskar dig så',
    'Rakastan sinua niin',
    'Kocham cię bardzo',
    'Miluji tě moc',
    'Ľúbim ťa veľmi',
    'Szeretlek téged',
    'Te iubesc mult',
    'Обичам те много',
    "Σ' αγαπώ πολύ",
    'Волим те пуно',
    'Volim te jako',
    'Ljubim te močno',
    'Aš myliu tave',
    'Es mīlu tevi',
    'Ma armastan sind väga',
    'Я тебе кохаю дуже',
    'Я люблю тебя',
    "T'estimo molt",
    'Maite zaitut asko',
    'Volim te iz svega srca',
    'Ľúbim ťa celým srdcom',

    // Asian languages & variations
    '사랑해요',
    '好きだよ',
    '我钟意你',
    '我真的很愛你',
    '我爱你很多',
    'Em yêu anh',
    'ผมรักคุณ',
    'ฉันรักเธอมาก',
    'Aku sayang kamu',
    'Saya cinta awak',
    'Iniibig kita',
    'Mahal na mahal kita',
    'Seni çok seviyorum',
    'Anh thương em',

    // African languages
    'Nakupenda sana',
    'Ndinokupenda',
    'Nakukithanda',
    'Ngiyakuthanda kakhulu',
    'Ndiya kuthanda kakhulu',
    'Ek is baie lief vir jou',
    'Ndinokuda zvikuru',
    'Nakupenda wewe',

    // Pacific / Indigenous
    'Aloha nui au iā ʻoe',
    'Aroha nui au ki a koe',
    "Oku ou 'ofa lahi atu",
    'Au domoni iko sara',
    'Che ahayhuete',
    'Munakuyki sinchita',
    'Bha mi gad thoirt',
    'Kuv hlub koj',
    'Kuv nyiam koj',

    // Additional world languages
    'Ik hou van jou',
    'Ich liebe Sie',
    'Je vous aime',
    'Te amo mucho',
    'Ti amo tanto',
    'Eu adoro-te',
    'Я цябе кахаю',
    'Мен сені жақсы көремін',
    'Мен сени сүйөм',
    'Ман туяа хайртай',
    'Би чамайг хайртай',
    'Men seni sewýärin',
    'Men sizni sevaman',
    'Ман туро дӯст медорам',
    'Ես քեզ սիրում եմ',
    'მე შენ მიყვარხარ',
    'Mən səni sevirəm',

    // Transliterations — common languages
    'Naan unnai kadhalikiren',
    'Nenu ninnu premistunnanu',
    'Naanu ninna preetisuttene',
    'Njan ninne snehikkunnu',
    'Mi tujhyavar prem karto',
    'Hu tane prem karu chhu',
    'Main tainu pyar karda haan',
    'Mun tumaku bhala pae',
    'Main tumse pyar karta hoon',
    'Ami tomake bhalobashi',
    'Main tum se pyar karta hoon',
    'Dooset daram',
    'Ani ohev otach',
    'Ana uhibbuka',
    'Wo ai ni',
    'Ai shiteru',
    'Saranghae',
    'Chan rak khun',
    'Anh yeu em',

    // Extra variations
    'Tiyânîza',
    'Te quiero mucho',
    "Je t'aime fort",
    'Ti amo assai',
    'Ich liebe dich sehr',
    'Eu te amo muito',
    'Я очень тебя люблю',
    'أحبك جدا',
    '我非常爱你',
    '정말 사랑해',
    '本当に愛してる',
    'मैं तुमसे बहुत प्यार करता हूँ',
    'আমি তোমাকে খুব ভালোবাসি',
    'Ik hou heel veel van je',
    'Jag älskar dig mycket',
    'Jeg elsker deg veldig',
    'Rakastan sinua paljon',
    'Kocham cię bardzo mocno',
    'Miluji tě velmi',
    'Nagyon szeretlek',
    'Te iubesc foarte mult',
    'Обичам те много силно',
    "Σ' αγαπώ πάρα πολύ",
    'Volim te svim srcem',
    'Ljubim te z vsem srcem',
    'Aš tave myliu visa širdimi',
    'Es tevi mīlu no visas sirds',
    'Ma armastan sind kogu südamest',
    'Aku cinta kamu sepenuh hati',
    'Saya sayang awak sepenuh hati',
    'Mahal kita buong puso',
    'Anh yêu em hết lòng',
    'ฉันรักเธอสุดหัวใจ',
    'Nakupenda kwa moyo wote',
    'Ngiyakuthanda ngayo yonke inhliziyo',
    'Ndiya kuthanda ngentliziyo yam yonke',
    'Ek is lief vir jou met my hele hart',
    'Ég elska þig af öllu hjarta',
    'Is breá liom thú ó mo chroí',
    "Rwy'n dy garu di o'm calon",
    'Tha gaol agam ort bho mo chridhe',
    'Kuv hlub koj tag nrho',
    'Che ahayhu ningo',
    'Munakuyki sonqoymanta',
    'Aroha au ki a koe nui',
    'Aloha au iā ʻoe me kuʻu puʻuwai',
    "Oku ou 'ofa kiate koe mei hoku loto",
    'Au domoni iko mai na yaloqu',
    'Iniibig kita ng buong puso',
    "T'estimo amb tot el cor",
    'Maite zaitut bihotz guztiz',
    'Te amo con todo mi corazón',
    "Je t'aime de tout mon cœur",
    'Ti amo con tutto il cuore',
    'Ich liebe dich von ganzem Herzen',
    'Eu te amo de todo coração',
    'Я люблю тебя всем сердцем',
    'أحبك من كل قلبي',
    '我全心全意爱你',
    '사랑해 내 마음 다해',
    '愛してる 心から',
    'Seni canımdan çok seviyorum',
    'मैं तुम्हें दिल से चाहता हूँ',
    'আমি তোমাকে মন থেকে ভালোবাসি',
    'Ik hou van je met heel mijn hart',
    'Jag älskar dig av hela mitt hjärta',
    'Jeg elsker deg av hele mitt hjerte',
    'Rakastan sinua koko sydämestäni',
    'Kocham cię całym sercem',
    'Miluji tě celým srdcem',
    'Szeretlek teljes szívemből',
    'Te iubesc din toată inima',
    'Обичам те с цялото си сърце',
    "Σ' αγαπώ μ' όλη μου την καρδιά",
    'Volim te iz svega srca',
    'Ľúbim ťa celým srdcom',
    'Te amo con toda mi alma',
    "Je t'aime de toute mon âme",
    "Ti amo con tutta l'anima",
    'Ich liebe dich mit ganzer Seele',
    'Eu te amo com toda a minha alma',
    'Я люблю тебя всей душой',
    'أحبك بكل روحي',
    '사랑해 온 마음을 다해',
    '愛してる 全身全霊で',
    'Seni bütün ruhumla seviyorum',
    'मैं तुमसे पूरी आत्मा से प्यार करता हूँ',
    'আমি তোমাকে পুরো আত্মা দিয়ে ভালোবাসি',
    'Ik hou van je met heel mijn ziel',
    'Jag älskar dig av hela min själ',
    'Jeg elsker deg av hele min sjel',
    'Rakastan sinua koko sielustani',
    'Kocham cię całą duszą',
    'Miluji tě celou duší',
    'Szeretlek teljes lelkemből',
    'Te iubesc din tot sufletul',
    'Обичам те с цялата си душа',
    "Σ' αγαπώ μ' όλη μου την ψυχή",
    'Volim te svom dušom',
    'Ljubim te z vso dušo',
    'Aš tave myliu visa siela',
    'Es tevi mīlu ar visu savu dvēseli',
    'Ma armastan sind kogu hingest',
    'Aku cinta kamu dengan segenap jiwa',
    'Saya sayang awak dengan segenap jiwa',
    'Mahal kita ng buong kaluluwa',
    'Anh yêu em bằng cả linh hồn',
    'ฉันรักเธอด้วยทั้งหัวใจและวิญญาณ',
    'Nakupenda kwa roho yangu yote',
    'Ngiyakuthanda ngawo wonke umphefumulo wami',
    'Ndiya kuthanda ngawo wonke umphefumlo wam',
    'Ek is lief vir jou met my hele siel',
    'Ég elska þig af allri sálu minni',
    "Is breá liom thú le m'anam ar fad",
    "Rwy'n dy garu di agus fy enaid i gyd",
    "Tha gaol agam ort le m'anam gu lèir",
    'Kuv hlub koj tag nrho kuv tus ntsuj plig',
    "Che ahayhu che py'a",
    'Munakuyki tukuy almaymanta',
    'Aroha au ki a koe i tōku wairua katoa',
    'Aloha au iā ʻoe me koʻu ʻuhane a pau',
    "Oku ou 'ofa kiate koe aki hoku laumalie kotoa",
    'Au domoni iko ena yaloqu taucoko',
    'Iniibig kita nang buong kaluluwa',
    "T'estimo amb tota l'ànima",
    'Maite zaitut nire arima guztiarekin',
    'Volim te svom dušom svojom',
    'Ľúbim ťa celou svojou dušou'
  ];

  /* ======================================================================== *
   * 4. DOM & STATE
   * ======================================================================== */

  const cv    = $('stage');
  const ctx   = cv ? cv.getContext('2d', { alpha: true }) : null;
  const hint  = $('hint');
  const badge = $('zoomBadge');

  if (!cv || !ctx) {
    console.error('[love-letter-portrait] Canvas #stage not found.');
    return;
  }

  const state = {
    photoCv:       null,
    photoCtx:      null,
    photoData:     null,
    lumData:       null,
    W:             0,
    H:             0,
    words:         [],
    grid:          new Map(),
    base:          null,
    sideTextItems: [],
    sideTextSize:  0,
    cam:           { x: 0, y: 0, z: 1 },
    mouse:         { x: -9999, y: -9999 },
    photoReady:    false,
    pinch:         null,
    rebuildTimer:  0,
    badgeTimer:    0,
    dpr:           1,
    focusPoint:    null,   // world coords of the initial focal area
    tween:         null    // active camera tween, if any
  };

  const measureCtx = document.createElement('canvas').getContext('2d');

  /* ======================================================================== *
   * 5. CANVAS & RESIZE
   * ======================================================================== */

  function fitCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
    state.dpr = dpr;
    const cw = window.innerWidth;
    const ch = window.innerHeight;
    const pw = Math.max(1, Math.floor(cw * dpr));
    const ph = Math.max(1, Math.floor(ch * dpr));
    if (cv.width !== pw || cv.height !== ph) {
      cv.width  = pw;
      cv.height = ph;
    }
    cv.style.width  = cw + 'px';
    cv.style.height = ch + 'px';
  }

  /* ======================================================================== *
   * 6. PHOTO LOADING (decode-aware, race-free, first-paint safe)
   * ======================================================================== */

  function loadPhoto() {
    const img = new Image();
    img.decoding = 'async';
    img.crossOrigin = 'anonymous';

    const onReady = () => {
      try {
        ingestImage(img);
      } catch (err) {
        console.error('[love-letter-portrait] Failed to ingest image.', err);
        showError('Could not process <b>mj.jpg</b>.');
      }
    };

    img.onload = () => {
      if (typeof img.decode === 'function') {
        img.decode().then(onReady, onReady);
      } else {
        onReady();
      }
    };

    img.onerror = () => {
      showError('Could not load <b>mj.jpg</b>.<br>Put <b>mj.jpg</b> next to <b>index.html</b>.');
    };

    img.src = PHOTO_FILE;
  }

  function showError(html) {
    if (!hint) return;
    hint.innerHTML = html;
    hint.classList.remove('hidden');
    hint.style.display = 'flex';
  }

  function ingestImage(img) {
    /* Fit to a capped world resolution, preserving aspect ratio exactly. */
    const srcW = img.naturalWidth || img.width;
    const srcH = img.naturalHeight || img.height;
    if (!srcW || !srcH) throw new Error('Image has zero dimensions');

    const scale = Math.min(1, MAX_WORLD_DIM / Math.max(srcW, srcH));
    state.W = Math.round(srcW * scale);
    state.H = Math.round(srcH * scale);

    /* Offscreen world canvas at native-ish resolution — no upscaling. */
    const pc = document.createElement('canvas');
    pc.width = state.W;
    pc.height = state.H;
    const pctx = pc.getContext('2d', { willReadFrequently: true });
    pctx.imageSmoothingEnabled = true;
    pctx.imageSmoothingQuality = 'high';
    pctx.drawImage(img, 0, 0, state.W, state.H);

    state.photoCv  = pc;
    state.photoCtx = pctx;

    /* CRITICAL: photoReady must be set BEFORE buildWords so that layout runs
       on the very first pass. Previously photoReady was set AFTER rebuild,
       leaving `words` empty and requiring a slider nudge to trigger layout. */
    state.photoReady = true;

    processPhoto();
    state.focusPoint = pickInitialFocus();
    buildWords();
    const focalCenter = forceFocusWord() || { x: state.W / 2, y: state.H / 2 };
    buildGrid();
    buildBase();
    setInitialCamera(focalCenter);

    if (hint) {
      hint.classList.add('hidden');
      setTimeout(() => { hint.style.display = 'none'; }, 400);
    }

    ensureFirstPaint();
  }

  /* Guaranteed first paint — multiple redundant paths, all idempotent.
     Synchronous draw covers most cases; RAF double-draw covers browsers
     that defer compositing; the load-listener covers deferred script exec. */
  function ensureFirstPaint() {
    drawOnce(performance.now() / 1000);

    requestAnimationFrame((ts) => {
      drawOnce(ts / 1000);
      requestAnimationFrame((ts2) => drawOnce(ts2 / 1000));
    });

    if (document.readyState === 'complete') {
      setTimeout(() => drawOnce(performance.now() / 1000), 0);
    } else {
      window.addEventListener('load', () => {
        drawOnce(performance.now() / 1000);
      }, { once: true });
    }
  }

  /* ======================================================================== *
   * 7. PHOTO PROCESSING — luminance + percentile auto-levels
   * ======================================================================== */

  function processPhoto() {
    const { W, H, photoCtx } = state;
    const n = W * H;
    const imgData = photoCtx.getImageData(0, 0, W, H);
    const d = imgData.data;
    state.photoData = d;

    const lum = new Float32Array(n);
    for (let i = 0, p = 0; i < n; i++, p += 4) {
      lum[i] = (0.299 * d[p] + 0.587 * d[p + 1] + 0.114 * d[p + 2]) / 255;
    }

    /* Auto-levels via 2% / 98% percentiles — preserves look, boosts contrast. */
    const hist = new Int32Array(256);
    for (let i = 0; i < n; i++) hist[(lum[i] * 255) | 0]++;

    let lo = 0, hi = 255, acc = 0;
    const p2 = n * 0.02, p98 = n * 0.98;
    for (let i = 0; i < 256; i++) { acc += hist[i]; if (acc >= p2)  { lo = i; break; } }
    acc = 0;
    for (let i = 0; i < 256; i++) { acc += hist[i]; if (acc >= p98) { hi = i; break; } }

    if (hi - lo > 8) {
      const inv = 1 / (hi - lo);
      for (let i = 0; i < n; i++) {
        lum[i] = clamp((lum[i] * 255 - lo) * inv, 0, 1);
      }
    }

    state.lumData = lum;
  }

  /* ======================================================================== *
   * 8. WORD LAYOUT — multi-sample per word + spatial hash
   * ======================================================================== */

  function fontStr() { return `600 ${CFG.fontPx}px ${CFG.font}`; }

  function sampleRegion(x0, y0, x1, y1) {
    const { W, H, photoData, lumData } = state;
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
        const i = row + x;
        const p = i * 4;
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
    state.words = [];
    const { W, H, photoData, lumData } = state;
    if (!photoData || !lumData) return;

    measureCtx.font = fontStr();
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

        state.words.push({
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
    const grid = new Map();
    const half = CFG.line / 2;
    for (const w of state.words) {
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
    state.grid = grid;
  }

  function queryRect(x0, y0, x1, y1) {
    const out = [], seen = new Set();
    const half = CFG.line / 2;
    const grid = state.grid;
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

  /* ======================================================================== *
   * 9. BASE LAYER — pre-rendered greys, one drawImage per frame
   * ======================================================================== */

  function buildBase() {
    const { W, H } = state;
    const base = document.createElement('canvas');
    base.width  = W;
    base.height = H;
    const g = base.getContext('2d');

    g.fillStyle = '#050307';
    g.fillRect(0, 0, W, H);
    g.font = fontStr();
    g.textBaseline = 'middle';
    g.textAlign = 'start';

    const BUCKETS = 32;
    const buckets = Array.from({ length: BUCKETS }, () => []);
    for (const w of state.words) {
      const b = clamp(Math.round(w.grey / 255 * (BUCKETS - 1)), 0, BUCKETS - 1);
      buckets[b].push(w);
    }
    for (let b = 0; b < BUCKETS; b++) {
      if (!buckets[b].length) continue;
      const v = Math.round(b / (BUCKETS - 1) * 255);
      g.fillStyle = `rgb(${v},${v},${v})`;
      for (const w of buckets[b]) g.fillText(w.text, w.x, w.y);
    }

    state.base = base;
  }

  /* ======================================================================== *
   * 10. SIDE TEXT — subtle low-opacity "I love you" filling empty space
   * ======================================================================== */

  function buildSideText() {
    const { dpr } = state;
    const viewW = cv.width;
    const viewH = cv.height;

    const cssFontPx = Math.max(10, Math.round(window.innerWidth / 150));
    const fontPx = Math.round(cssFontPx * dpr);
    const rowH = Math.round(fontPx * 2);
    const gap = Math.round(fontPx * 0.8);

    measureCtx.font = `500 ${fontPx}px ${CFG.font}`;

    const items = [];
    for (let y = rowH / 2; y < viewH; y += rowH) {
      let x = -Math.random() * fontPx * 3;
      let guard = 0;
      while (x < viewW && guard++ < 200) {
        const text = LANGUAGES[(Math.random() * LANGUAGES.length) | 0];
        const w = measureCtx.measureText(text).width;
        items.push({
          text,
          x, y,
          w,
          alpha: SIDE_TEXT_ALPHA_MIN +
                 Math.random() * (SIDE_TEXT_ALPHA_MAX - SIDE_TEXT_ALPHA_MIN)
        });
        x += w + gap;
      }
    }

    state.sideTextItems = items;
    state.sideTextSize  = fontPx;
  }

  /* ======================================================================== *
   * 11. CAMERA — contain-fit, cursor-centred zoom, cinematic tween
   * ======================================================================== */

  function minZoom() {
    return Math.min(cv.width / state.W, cv.height / state.H);
  }
  function maxZoom() {
    return minZoom() * MAX_ZOOM_MULT;
  }

  function fitCamera() {
    state.cam.z = minZoom();
    state.cam.x = state.W / 2;
    state.cam.y = state.H / 2;
  }

  function clampCamera() {
    const { W, H } = state;
    const cam = state.cam;
    cam.z = clamp(cam.z, minZoom(), maxZoom());

    const halfW = (cv.width  / cam.z) / 2;
    const halfH = (cv.height / cam.z) / 2;

    if (W <= halfW * 2) cam.x = W / 2;
    else cam.x = clamp(cam.x, halfW, W - halfW);

    if (H <= halfH * 2) cam.y = H / 2;
    else cam.y = clamp(cam.y, halfH, H - halfH);
  }

  function zoomAt(factor, worldX, worldY) {
    const cam = state.cam;
    const oldZ = cam.z;
    const newZ = clamp(oldZ * factor, minZoom(), maxZoom());
    const k = newZ / oldZ;
    cam.x = worldX - (worldX - cam.x) / k;
    cam.y = worldY - (worldY - cam.y) / k;
    cam.z = newZ;
    clampCamera();
  }

  function screenToWorld(clientX, clientY) {
    const rect = cv.getBoundingClientRect();
    const dpr = cv.width / rect.width;
    const sx = (clientX - rect.left) * dpr;
    const sy = (clientY - rect.top)  * dpr;
    const cam = state.cam;
    return {
      x: cam.x + (sx - cv.width  / 2) / cam.z,
      y: cam.y + (sy - cv.height / 2) / cam.z
    };
  }

  function getImageScreenRect() {
    const cam = state.cam;
    const viewW = cv.width, viewH = cv.height;
    return {
      left:   -cam.x * cam.z + viewW / 2,
      top:    -cam.y * cam.z + viewH / 2,
      right:  (state.W - cam.x) * cam.z + viewW / 2,
      bottom: (state.H - cam.y) * cam.z + viewH / 2
    };
  }

  /* ---- Initial focus selection ------------------------------------------- *
   * Picks a random point inside the central 50% of the image, preferring
   * mid-tone luminance and local contrast (more detail). Returns world
   * coords — no clamping here; forceFocusWord() adjusts around whatever we
   * choose. */
  function pickInitialFocus() {
    const { W, H, lumData } = state;
    if (!W || !H || !lumData) return { x: W / 2 || 0, y: H / 2 || 0 };

    const cx0 = W * 0.25, cx1 = W * 0.75;
    const cy0 = H * 0.25, cy1 = H * 0.75;

    let best = null;
    let bestScore = -Infinity;

    for (let i = 0; i < 24; i++) {
      const x = cx0 + Math.random() * (cx1 - cx0);
      const y = cy0 + Math.random() * (cy1 - cy0);
      const px = Math.min(W - 1, Math.max(0, Math.floor(x)));
      const py = Math.min(H - 1, Math.max(0, Math.floor(y)));
      const lum = lumData[py * W + px];

      /* Local variance over a 3×3 window — higher variance = more detail. */
      let sum = 0, sumSq = 0, count = 0;
      for (let dy = -8; dy <= 8; dy += 8) {
        for (let dx = -8; dx <= 8; dx += 8) {
          const nx = Math.min(W - 1, Math.max(0, px + dx));
          const ny = Math.min(H - 1, Math.max(0, py + dy));
          const v = lumData[ny * W + nx];
          sum += v;
          sumSq += v * v;
          count++;
        }
      }
      const mean = sum / count;
      const variance = sumSq / count - mean * mean;

      /* Prefer mid-tones and detailed regions. */
      const score = variance * 2 + (1 - Math.abs(lum - 0.5) * 1.5);
      if (score > bestScore) {
        bestScore = score;
        best = { x, y };
      }
    }

    return best || { x: W / 2, y: H / 2 };
  }

  /* ---- Focal word override ------------------------------------------------ *
   * Finds the word closest to the initial focal point, replaces it with
   * "For You MJ" centred on the same spot, removes same-row overlaps so the
   * focal word reads cleanly at 14×, and returns its centre. */
  function forceFocusWord() {
    const focus = state.focusPoint;
    const words = state.words;
    if (!focus || !words.length) return null;

    /* Nearest word by centre distance. */
    let nearest = null;
    let nearestD = Infinity;
    for (const wd of words) {
      const dx = wd.cx - focus.x;
      const dy = wd.cy - focus.y;
      const d = dx * dx + dy * dy;
      if (d < nearestD) { nearestD = d; nearest = wd; }
    }
    if (!nearest) return null;

    measureCtx.font = fontStr();
    const newW = measureCtx.measureText(FOCUS_WORD_TEXT).width;

    const centerX = nearest.cx;
    const centerY = nearest.cy;

    /* Replace text and re-centre horizontally on the original centre. */
    nearest.text = FOCUS_WORD_TEXT;
    nearest.w = newW;
    nearest.x = centerX - newW / 2;
    nearest.cx = centerX;

    /* Ensure the focal word is readable — clamp its grey to a visible range
       so it never disappears into a dark background or vanishes on white. */
    nearest.grey = clamp(nearest.grey, 60, 220);

    /* Remove same-row neighbours that now overlap the extended focal word. */
    const focalLeft  = nearest.x;
    const focalRight = nearest.x + newW;
    const pad = 1;

    state.words = words.filter((wd) => {
      if (wd === nearest) return true;
      if (Math.abs(wd.cy - nearest.cy) > CFG.line * 0.5) return true; // other row
      if (wd.x + wd.w < focalLeft - pad) return true;                 // ends before
      if (wd.x > focalRight + pad) return true;                       // starts after
      return false;                                                    // overlap
    });

    return { x: centerX, y: centerY };
  }

  /* ---- Initial camera: 14× zoom centred on the focal word ---------------- */
  function setInitialCamera(center) {
    const z = minZoom() * INITIAL_ZOOM_MULT;
    state.cam.z = z;
    state.cam.x = center.x;
    state.cam.y = center.y;
    clampCamera();
  }

  /* ---- Cinematic reset tween --------------------------------------------- */
  function easeInOutCubicTween(t) { return easeInOutCubic(t); }

  function resetView() {
    if (!state.photoReady) return;

    state.tween = {
      fromX: state.cam.x,
      fromY: state.cam.y,
      fromZ: state.cam.z,
      toX: state.W / 2,
      toY: state.H / 2,
      toZ: minZoom(),
      start: performance.now(),
      duration: RESET_TWEEN_MS
    };
  }

  function updateTween(now) {
    const tw = state.tween;
    if (!tw) return;

    const elapsed = now - tw.start;
    const t = clamp(elapsed / tw.duration, 0, 1);
    const e = easeInOutCubicTween(t);

    state.cam.x = lerp(tw.fromX, tw.toX, e);
    state.cam.y = lerp(tw.fromY, tw.toY, e);
    /* Exponential interpolation for zoom feels more natural. */
    state.cam.z = tw.fromZ * Math.pow(tw.toZ / tw.fromZ, e);

    if (t >= 1) {
      state.tween = null;
      state.cam.x = tw.toX;
      state.cam.y = tw.toY;
      state.cam.z = tw.toZ;
      showZoomBadge();
    }
  }

  /* ======================================================================== *
   * 12. RENDERER
   * ======================================================================== */

  function drawWords(g, list, t) {
    const r2 = CFG.hover * CFG.hover;
    const r2cull = r2 * 4.4;
    const hasMouse = state.mouse.x > -9000;

    for (const wd of list) {
      let near = 0;
      if (hasMouse) {
        const dx = wd.cx - state.mouse.x;
        const dy = wd.cy - state.mouse.y;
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

  function drawPortrait(g, t) {
    if (!state.words.length) return;

    const cam = state.cam;
    const viewW = cv.width, viewH = cv.height;
    const hw = (viewW / cam.z) / 2;
    const hh = (viewH / cam.z) / 2;

    const vx0 = cam.x - hw - 80;
    const vy0 = cam.y - hh - 60;
    const vx1 = cam.x + hw + 80;
    const vy1 = cam.y + hh + 60;

    /* Direct vector redraw when zoomed in — maximum sharpness. */
    if (cam.z >= minZoom() * ZOOM_DIRECT_THRESH) {
      const list = queryRect(vx0, vy0, vx1, vy1);
      drawWords(g, list, t);
      return;
    }

    /* Wide view: blit pre-rendered base with high-quality smoothing. */
    g.imageSmoothingEnabled = true;
    g.imageSmoothingQuality = 'high';
    g.drawImage(state.base, 0, 0, state.W, state.H);

    /* Brush patch — restore base in the patch area, then draw coloured words. */
    if (state.mouse.x > -9000) {
      const R = CFG.hover;
      const reach = R * 2.4;
      const candidates = queryRect(
        state.mouse.x - reach, state.mouse.y - reach,
        state.mouse.x + reach, state.mouse.y + reach
      ).filter(wd => {
        const dx = wd.cx - state.mouse.x;
        const dy = wd.cy - state.mouse.y;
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

        g.save();
        g.beginPath();
        g.rect(x0, y0, x1 - x0, y1 - y0);
        g.clip();
        g.drawImage(state.base, 0, 0, state.W, state.H);
        g.restore();
        drawWords(g, queryRect(x0, y0, x1, y1), t);
      }
    }
  }

  function drawSideText(g) {
    const items = state.sideTextItems;
    if (!items.length) return;

    const rect = getImageScreenRect();
    const viewW = cv.width, viewH = cv.height;

    g.textBaseline = 'middle';
    g.textAlign = 'start';

    let currentFont = '';
    for (const item of items) {
      if (item.x + item.w > rect.left && item.x < rect.right &&
          item.y + state.sideTextSize / 2 > rect.top &&
          item.y - state.sideTextSize / 2 < rect.bottom) {
        continue;
      }
      if (item.x > viewW || item.x + item.w < 0 || item.y > viewH || item.y < 0) continue;

      const font = `500 ${state.sideTextSize}px ${CFG.font}`;
      if (font !== currentFont) { g.font = font; currentFont = font; }
      g.fillStyle = `rgba(190, 150, 175, ${item.alpha})`;
      g.fillText(item.text, item.x, item.y);
    }
  }

  function drawOnce(t) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, cv.width, cv.height);

    if (!state.photoReady) return;

    /* 1. Side text in screen space. */
    drawSideText(ctx);

    /* 2. Portrait in camera-transformed world space. */
    if (!state.tween) clampCamera();
    const cam = state.cam;
    ctx.save();
    ctx.translate(cv.width  / 2, cv.height / 2);
    ctx.scale(cam.z, cam.z);
    ctx.translate(-cam.x, -cam.y);
    ctx.font = fontStr();
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'start';
    drawPortrait(ctx, t);
    ctx.restore();
  }

  /* ======================================================================== *
   * 13. MAIN LOOP
   * ======================================================================== */

  function loop(now) {
    if (state.tween) updateTween(now);
    drawOnce(now / 1000);
    requestAnimationFrame(loop);
  }

  /* ======================================================================== *
   * 14. INTERACTIONS
   * ======================================================================== */

  function bindInteractions() {
    /* Pointer move → world-space brush position. */
    cv.addEventListener('pointermove', (e) => {
      if (!state.photoReady) return;
      const p = screenToWorld(e.clientX, e.clientY);
      state.mouse.x = p.x;
      state.mouse.y = p.y;
    });

    cv.addEventListener('pointerleave', () => {
      state.mouse.x = state.mouse.y = -9999;
    });

    /* Wheel → cursor-centred zoom (cancels any active reset tween). */
    cv.addEventListener('wheel', (e) => {
      if (!state.photoReady) return;
      e.preventDefault();
      state.tween = null;
      const p = screenToWorld(e.clientX, e.clientY);
      const factor = Math.exp(-e.deltaY * 0.0015);
      zoomAt(factor, p.x, p.y);
      showZoomBadge();
    }, { passive: false });

    /* Touch pinch — cancels any active reset tween. */
    cv.addEventListener('touchstart', (e) => {
      if (e.touches.length === 2) {
        state.tween = null;
        const [a, b] = e.touches;
        state.pinch = {
          d:  Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY),
          cx: (a.clientX + b.clientX) / 2,
          cy: (a.clientY + b.clientY) / 2,
          z:  state.cam.z
        };
      }
    }, { passive: true });

    cv.addEventListener('touchmove', (e) => {
      if (state.pinch && e.touches.length === 2 && state.photoReady) {
        e.preventDefault();
        const [a, b] = e.touches;
        const d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
        const p = screenToWorld(state.pinch.cx, state.pinch.cy);
        const target = clamp(state.pinch.z * (d / state.pinch.d), minZoom(), maxZoom());
        zoomAt(target / state.cam.z, p.x, p.y);
        showZoomBadge();
      }
    }, { passive: false });

    cv.addEventListener('touchend', () => { state.pinch = null; });

    /* Double-click → cinematic reset. */
    cv.addEventListener('dblclick', resetView);

    /* Controls. */
    const resetBtn = $('reset');
    const saveBtn  = $('save');
    const panelBtn = $('panelBtn');
    const panel    = $('panel');

    if (resetBtn) resetBtn.addEventListener('click', resetView);
    if (saveBtn)  saveBtn.addEventListener('click', savePNG);
    if (panelBtn && panel) {
      panelBtn.addEventListener('click', () => panel.classList.toggle('on'));
    }

    /* Panel sliders. */
    bindRange('sFont',     'vFont',     'fontPx',     v => v,             true);
    bindRange('sLine',     'vLine',     'line',       v => v,             true);
    bindRange('sHover',    'vHover',    'hover',      v => v,             false);
    bindRange('sContrast', 'vContrast', 'contrast',   v => v.toFixed(2),  true);
    bindRange('sBright',   'vBright',   'brightness', v => v.toFixed(2),  true);

    /* Resize + orientation change. */
    window.addEventListener('resize', handleResize);
    window.addEventListener('orientationchange', handleResize);
  }

  function bindRange(id, outId, key, fmt, needsRebuild) {
    const el  = $(id);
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
    if (!badge) return;
    if (!state.photoReady) return;
    const rel = state.cam.z / minZoom();
    badge.textContent = `× ${rel.toFixed(2)}`;
    badge.classList.add('on');
    clearTimeout(state.badgeTimer);
    state.badgeTimer = setTimeout(() => badge.classList.remove('on'), 1200);
  }

  function handleResize() {
    fitCanvas();
    if (state.photoReady) {
      if (!state.tween) clampCamera();
      buildSideText();
      drawOnce(performance.now() / 1000);
    }
  }

  /* ======================================================================== *
   * 15. REBUILD (debounced) + SAVE PNG
   * ======================================================================== */

  function scheduleRebuild() {
    clearTimeout(state.rebuildTimer);
    state.rebuildTimer = setTimeout(() => {
      if (!state.photoReady) return;
      requestAnimationFrame(() => {
        rebuild();
        drawOnce(performance.now() / 1000);
      });
    }, 120);
  }

  function rebuild() {
    buildWords();
    buildGrid();
    buildBase();
  }

  function savePNG() {
    if (!state.photoReady) return;

    const out = document.createElement('canvas');
    const ratio = window.innerWidth / window.innerHeight;
    const outW = ratio >= 1 ? 1920 : 1080;
    const outH = ratio >= 1 ? Math.round(outW / ratio) : 1920;
    out.width = outW;
    out.height = outH;

    const g = out.getContext('2d');
    g.fillStyle = '#050307';
    g.fillRect(0, 0, outW, outH);

    /* Letterbox side text at output resolution. */
    g.save();
    g.scale(outW / cv.width, outH / cv.height);
    drawSideText(g);
    g.restore();

    /* Portrait. */
    const s = Math.min(outW / cv.width, outH / cv.height);
    const offX = (outW - cv.width  * s) / 2;
    const offY = (outH - cv.height * s) / 2;

    g.save();
    g.translate(offX, offY);
    g.scale(s, s);
    g.translate(cv.width / 2, cv.height / 2);
    g.scale(state.cam.z, state.cam.z);
    g.translate(-state.cam.x, -state.cam.y);
    g.font = fontStr();
    g.textBaseline = 'middle';
    g.textAlign = 'start';

    const hw = (cv.width  / state.cam.z) / 2;
    const hh = (cv.height / state.cam.z) / 2;
    const list = queryRect(
      state.cam.x - hw - 80, state.cam.y - hh - 60,
      state.cam.x + hw + 80, state.cam.y + hh + 60
    );
    drawWords(g, list, performance.now() / 1000);
    g.restore();

    const a = document.createElement('a');
    a.download = 'love-letter-portrait.png';
    a.href = out.toDataURL('image/png');
    a.click();
  }

  /* ======================================================================== *
   * 16. BACKGROUND EFFECTS — floating hearts + glowing sparks
   * ======================================================================== */

  function buildEffects() {
    const fx = $('fx');
    if (!fx) return;

    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }

    const rand = (a, b) => a + Math.random() * (b - a);

    /* Floating hearts — slightly more noticeable than before, still subtle. */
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

    /* Glowing sparks — more of them, slightly larger. */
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

  /* ======================================================================== *
   * 17. BOOT
   * ======================================================================== */

  function boot() {
    fitCanvas();
    buildEffects();
    bindInteractions();
    loadPhoto();
    requestAnimationFrame(loop);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, { once: true });
  } else {
    boot();
  }

})();
