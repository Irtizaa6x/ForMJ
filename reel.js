/* ============================================================================
   Love letter portrait — REEL EDITION
   Original concept and starter by @arpita_techai.
   Independent re-implementation of the full reel: camera story, opening line,
   background cut-out, per-pixel sampling, 52 languages, glow/shine, guided
   cursor tour, counter, loop, motion-blur capture to 1080×1920 video.
   ========================================================================== */
(function () {
'use strict';

/* ------------------------------------------------------------------ maths */
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp  = (a, b, t) => a + (b - a) * t;
const easeOutCubic   = t => 1 - Math.pow(1 - t, 3);
const easeInOutCubic = t => t < .5 ? 4*t*t*t : 1 - Math.pow(-2*t + 2, 3) / 2;
const easeOutExpo    = t => t >= 1 ? 1 : 1 - Math.pow(2, -10 * t);

/* ----------------------------------------------------------------- config */
const WORLD_W = 1080, WORLD_H = 1920;   // reel frame, 9:16
const BG      = '#050307';
const BASE_SCALE = 2;                   // static layer oversampling
const CELL    = 64;                     // spatial hash cell (world px)
const REEL_SECONDS = 18;

const CFG = {
  fontPx: 9,
  line: 11,
  gap: 5,
  hover: 110,
  cutout: 0.80,
  glow: 0.55,
  blur: 0.35,
  labels: true,
  counter: true,
  font: '"Cormorant Garamond","Noto Serif",Georgia,serif'
};

/* -------------------------------------------------------- 52 languages */
const LANGUAGES = [
  { name:'English',    text:'I love you' },
  { name:'हिन्दी',      text:'मैं तुमसे प्यार करता हूँ' },
  { name:'বাংলা',      text:'আমি তোমাকে ভালোবাসি' },
  { name:'Français',   text:"Je t'aime" },
  { name:'Español',    text:'Te amo' },
  { name:'Italiano',   text:'Ti amo' },
  { name:'Deutsch',    text:'Ich liebe dich' },
  { name:'한국어',      text:'사랑해' },
  { name:'日本語',      text:'愛してる' },
  { name:'Türkçe',     text:'Seni seviyorum' },
  { name:'Português',  text:'Eu te amo' },
  { name:'Русский',    text:'Я тебя люблю' },
  { name:'العربية',    text:'أحبك' },
  { name:'中文',       text:'我爱你' },
  { name:'Nederlands', text:'Ik hou van je' },
  { name:'Svenska',    text:'Jag älskar dig' },
  { name:'Norsk',      text:'Jeg elsker deg' },
  { name:'Dansk',      text:'Jeg elsker dig' },
  { name:'Suomi',      text:'Rakastan sinua' },
  { name:'Polski',     text:'Kocham cię' },
  { name:'Čeština',    text:'Miluji tě' },
  { name:'Slovenčina', text:'Ľúbim ťa' },
  { name:'Magyar',     text:'Szeretlek' },
  { name:'Română',     text:'Te iubesc' },
  { name:'Български',  text:'Обичам те' },
  { name:'Ελληνικά',   text:"Σ' αγαπώ" },
  { name:'Українська', text:'Я тебе кохаю' },
  { name:'Српски',     text:'Волим те' },
  { name:'Hrvatski',   text:'Volim te' },
  { name:'Slovenščina',text:'Ljubim te' },
  { name:'Lietuvių',   text:'Aš tave myliu' },
  { name:'Latviešu',   text:'Es tevi mīlu' },
  { name:'Eesti',      text:'Ma armastan sind' },
  { name:'Indonesia',  text:'Aku cinta kamu' },
  { name:'Melayu',     text:'Saya sayang awak' },
  { name:'Filipino',   text:'Mahal kita' },
  { name:'Tiếng Việt', text:'Anh yêu em' },
  { name:'ไทย',        text:'ฉันรักเธอ' },
  { name:'தமிழ்',      text:'நான் உன்னை காதலிக்கிறேன்' },
  { name:'తెలుగు',     text:'నేను నిన్ను ప్రేమిస్తున్నాను' },
  { name:'मराठी',      text:'मी तुझ्यावर प्रेम करतो' },
  { name:'ગુજરાતી',    text:'હું તને પ્રેમ કરું છું' },
  { name:'ਪੰਜਾਬੀ',      text:'ਮੈਂ ਤੈਨੂੰ ਪਿਆਰ ਕਰਦਾ ਹਾਂ' },
  { name:'اردو',       text:'میں تم سے پیار کرتا ہوں' },
  { name:'فارسی',      text:'دوستت دارم' },
  { name:'עברית',      text:'אני אוהב אותך' },
  { name:'Kiswahili',  text:'Nakupenda' },
  { name:'isiZulu',    text:'Ngiyakuthanda' },
  { name:'Afrikaans',  text:'Ek is lief vir jou' },
  { name:'Íslenska',   text:'Ég elska þig' },
  { name:'Gaeilge',    text:'Is breá liom thú' },
  { name:'Cymraeg',    text:"Rwy'n dy garu di" }
];

/* -------------------------------------------------------------------- dom */
const cv   = document.getElementById('stage');
const ctx  = cv.getContext('2d');
const hint = document.getElementById('hint');

/* ------------------------------------------------------------------ state */
let words      = [];          // laid-out phrases
let grid       = new Map();   // spatial hash
let photoData  = null;        // RGBA of the world-sized photo
let lumData    = null;        // Float32 luminance 0..1
let maskData   = null;        // Float32 subject mask 0..1
let subjectBox = { x: 0, y: 0, w: WORLD_W, h: WORLD_H };
let focus      = { x: WORLD_W / 2, y: WORLD_H * 0.32 };
let camKeys    = [];
let photoReady = false;

let base = document.createElement('canvas');     // static grey layer
let blurBuf = document.createElement('canvas');  // motion-blur feedback buffer
let blurBufCtx = blurBuf.getContext('2d');

let mode = 'reel';
let mouseWorld = { x: -9999, y: -9999 };
let reelStart = performance.now();

const photoCv = document.createElement('canvas');
photoCv.width = WORLD_W; photoCv.height = WORLD_H;
const photoCtx = photoCv.getContext('2d', { willReadFrequently: true });

const measureCtx = document.createElement('canvas').getContext('2d');

/* ==========================================================================
   1. PHOTO  →  luminance, subject mask, auto-levels
   ========================================================================== */

function loadFile(file) {
  const url = URL.createObjectURL(file);
  const img = new Image();
  img.onload = () => {
    URL.revokeObjectURL(url);
    // cover-fit the photo into the 9:16 frame
    const s = Math.max(WORLD_W / img.width, WORLD_H / img.height);
    const w = img.width * s, h = img.height * s;
    photoCtx.setTransform(1, 0, 0, 1, 0, 0);
    photoCtx.clearRect(0, 0, WORLD_W, WORLD_H);
    photoCtx.fillStyle = '#000';
    photoCtx.fillRect(0, 0, WORLD_W, WORLD_H);
    photoCtx.drawImage(img, (WORLD_W - w) / 2, (WORLD_H - h) / 2, w, h);

    processPhoto();
    rebuild();
    photoReady = true;
    hint.style.display = 'none';
  };
  img.onerror = () => { hint.innerHTML = 'That file could not be read. Try a JPG or PNG.'; };
  img.src = url;
}

function processPhoto() {
  const W = WORLD_W, H = WORLD_H, n = W * H;
  const d = photoCtx.getImageData(0, 0, W, H).data;
  photoData = d;

  /* --- luminance -------------------------------------------------------- */
  lumData = new Float32Array(n);
  for (let i = 0, p = 0; i < n; i++, p += 4) {
    lumData[i] = (0.299 * d[p] + 0.587 * d[p + 1] + 0.114 * d[p + 2]) / 255;
  }

  /* --- background colour = median of the border ring -------------------- */
  const samples = [];
  const step = Math.max(1, Math.round(W / 80));
  for (let x = 0; x < W; x += step) {
    samples.push(px(x, 2), px(x, H - 3));
  }
  for (let y = 0; y < H; y += step) {
    samples.push(px(2, y), px(W - 3, y));
  }
  const bg = [0, 1, 2].map(c => {
    const a = samples.map(v => v[c]).sort((p, q) => p - q);
    return a[a.length >> 1];
  });

  /* --- subject mask = colour distance from background ------------------- */
  maskData = new Float32Array(n);
  for (let i = 0, p = 0; i < n; i++, p += 4) {
    const dr = (d[p]     - bg[0]) / 255;
    const dg = (d[p + 1] - bg[1]) / 255;
    const db = (d[p + 2] - bg[2]) / 255;
    const dist = Math.sqrt(dr * dr + dg * dg + db * db);
    maskData[i] = clamp((dist - 0.07) / 0.38, 0, 1);
  }
  blurFloat(maskData, W, H, 6);           // feather the edge

  /* --- auto levels over the subject ------------------------------------- */
  const hist = new Int32Array(256);
  let cnt = 0;
  for (let i = 0; i < n; i++) if (maskData[i] > 0.5) { hist[(lumData[i] * 255) | 0]++; cnt++; }
  if (cnt > 500) {
    let lo = 0, hi = 255, acc = 0;
    const p2 = cnt * 0.02, p98 = cnt * 0.98;
    for (let i = 0; i < 256; i++) { acc += hist[i]; if (acc >= p2)  { lo = i; break; } }
    acc = 0;
    for (let i = 0; i < 256; i++) { acc += hist[i]; if (acc >= p98) { hi = i; break; } }
    if (hi - lo > 8) {
      const inv = 1 / (hi - lo);
      for (let i = 0; i < n; i++) lumData[i] = clamp((lumData[i] * 255 - lo) * inv, 0, 1);
    }
  }

  /* --- subject bounding box --------------------------------------------- */
  let x0 = W, y0 = H, x1 = 0, y1 = 0, c = 0;
  for (let y = 0; y < H; y++) {
    const row = y * W;
    for (let x = 0; x < W; x++) {
      if (maskData[row + x] > 0.6) {
        if (x < x0) x0 = x; if (x > x1) x1 = x;
        if (y < y0) y0 = y; if (y > y1) y1 = y;
        c++;
      }
    }
  }
  if (c < 2000) { x0 = 0; y0 = 0; x1 = W - 1; y1 = H - 1; }
  subjectBox = { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
  focus = { x: (x0 + x1) / 2, y: y0 + (y1 - y0) * 0.32 };

  function px(x, y) { const p = (y * W + x) * 4; return [d[p], d[p + 1], d[p + 2]]; }
}

/* separable box blur on a Float32Array (in place) */
function blurFloat(arr, w, h, r) {
  const tmp = new Float32Array(w * h);
  const norm = 1 / (2 * r + 1);

  for (let y = 0; y < h; y++) {
    const row = y * w;
    let sum = 0;
    for (let x = -r; x <= r; x++) sum += arr[row + clamp(x, 0, w - 1)];
    for (let x = 0; x < w; x++) {
      tmp[row + x] = sum * norm;
      sum -= arr[row + clamp(x - r, 0, w - 1)];
      sum += arr[row + clamp(x + r + 1, 0, w - 1)];
    }
  }
  for (let x = 0; x < w; x++) {
    let sum = 0;
    for (let y = -r; y <= r; y++) sum += tmp[clamp(y, 0, h - 1) * w + x];
    for (let y = 0; y < h; y++) {
      arr[y * w + x] = sum * norm;
      sum -= tmp[clamp(y - r, 0, h - 1) * w + x];
      sum += tmp[clamp(y + r + 1, 0, h - 1) * w + x];
    }
  }
}

/* ==========================================================================
   2. LAYOUT  →  words[]
   ========================================================================== */

function fontStr() { return `600 ${CFG.fontPx}px ${CFG.font}`; }

/* average colour/luminance/mask over a small box, several samples */
function sampleRegion(x0, y0, x1, y1) {
  const W = WORLD_W, H = WORLD_H;
  const ax = Math.max(0, Math.floor(x0)), bx = Math.min(W - 1, Math.ceil(x1));
  const ay = Math.max(0, Math.floor(y0)), by = Math.min(H - 1, Math.ceil(y1));
  const stepX = Math.max(1, Math.round((bx - ax) / 6));
  const stepY = Math.max(1, Math.round((by - ay) / 2));

  let sr = 0, sg = 0, sb = 0, sl = 0, sa = 0, n = 0;
  for (let y = ay; y <= by; y += stepY) {
    const row = y * W;
    for (let x = ax; x <= bx; x += stepX) {
      const i = row + x, p = i * 4;
      sr += photoData[p]; sg += photoData[p + 1]; sb += photoData[p + 2];
      sl += lumData[i];   sa += maskData[i];
      n++;
    }
  }
  if (!n) return { lum: 0, mask: 0, r: 0, g: 0, b: 0 };
  return { lum: sl / n, mask: sa / n, r: sr / n, g: sg / n, b: sb / n };
}

function buildWords() {
  measureCtx.font = fontStr();
  words = [];
  if (!photoReady) return;

  const rowH = CFG.line, gap = CFG.gap, W = WORLD_W, H = WORLD_H;
  const cut = CFG.cutout;

  for (let y = rowH / 2; y < H; y += rowH) {
    let x = -Math.random() * 24;
    let guard = 0;

    while (x < W && guard++ < 500) {
      let lang = LANGUAGES[(Math.random() * LANGUAGES.length) | 0];
      let tw = measureCtx.measureText(lang.text).width;

      if (x + tw > W) {                       // too long for what's left
        let found = null;
        for (let k = 0; k < 8; k++) {
          const c = LANGUAGES[(Math.random() * LANGUAGES.length) | 0];
          const cw = measureCtx.measureText(c.text).width;
          if (x + cw <= W) { found = c; tw = cw; break; }
        }
        if (!found) break;
        lang = found;
      }

      const s = sampleRegion(x, y - rowH / 2, x + tw, y + rowH / 2);
      // cutout: 0 → keep everything, 1 → keep only the subject
      const alpha = 1 - cut * (1 - s.mask);
      if (alpha < 0.04) { x += tw + gap; continue; }

      const grey = Math.round(255 * Math.pow(clamp(s.lum, 0, 1), 1.15) * alpha);

      words.push({
        text: lang.text,
        lang: lang.name,
        x, y, w: tw,
        cx: x + tw / 2, cy: y,
        grey,
        r: s.r, g: s.g, b: s.b,
        seed: Math.random() * 10
      });

      x += tw + gap;
    }
  }
}

/* spatial hash */
function buildGrid() {
  grid = new Map();
  const half = CFG.line / 2;
  for (const w of words) {
    const x0 = Math.floor(w.x / CELL), x1 = Math.floor((w.x + w.w) / CELL);
    const y0 = Math.floor((w.y - half) / CELL), y1 = Math.floor((w.y + half) / CELL);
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

/* ==========================================================================
   3. STATIC GREY LAYER  (one drawImage per frame instead of thousands)
   ========================================================================== */

function buildBase() {
  base.width  = Math.round(WORLD_W * BASE_SCALE);
  base.height = Math.round(WORLD_H * BASE_SCALE);
  const g = base.getContext('2d');

  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, base.width, base.height);
  g.scale(BASE_SCALE, BASE_SCALE);
  g.font = fontStr();
  g.textBaseline = 'middle';
  g.textAlign = 'start';

  const BUCKETS = 28;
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

/* ==========================================================================
   4. CAMERA STORY
   ========================================================================== */

function buildCameraKeys() {
  const f = focus;
  const cx = WORLD_W / 2, cy = WORLD_H / 2;
  camKeys = [
    { t: 0,    x: cx, y: cy, z: 1 },
    { t: 3.0,  x: cx, y: cy, z: 1 },
    { t: 3.0,  x: f.x, y: f.y, z: 6.5, cut: true },   // hard cut into a word
    { t: 8.0,  x: cx, y: cy, z: 1 },                  // pull back → reveal
    { t: 12.2, x: cx, y: cy, z: 1 },
    { t: 14.8, x: f.x, y: f.y, z: 1.75 },             // push in
    { t: 17.2, x: cx, y: cy, z: 1 },                  // settle
    { t: 18,   x: cx, y: cy, z: 1 }
  ];
}

function cameraAt(t) {
  const K = camKeys;
  if (!K.length) return { x: WORLD_W / 2, y: WORLD_H / 2, z: 1 };

  let start = 0;
  for (let i = 0; i < K.length; i++) if (K[i].cut && K[i].t <= t) start = i;

  let i = start;
  while (i + 1 < K.length && K[i + 1].t <= t) i++;
  if (i + 1 >= K.length) return { x: K[i].x, y: K[i].y, z: K[i].z };

  const a = K[i], b = K[i + 1];
  const span = b.t - a.t;
  const u = easeInOutCubic(clamp(span > 0 ? (t - a.t) / span : 1, 0, 1));
  return { x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u), z: lerp(a.z, b.z, u) };
}

function revealAt(t) {
  if (t < 3.0) return 0;
  if (t < 4.6) return easeOutCubic((t - 3.0) / 1.6);
  return 1;
}

/* guided cursor tour — a figure-eight over the subject */
function tourAt(t) {
  const u = clamp((t - 7.6) / 4.6, 0, 1);
  const b = subjectBox;
  const cx = b.x + b.w * 0.5, cy = b.y + b.h * 0.34;
  const rx = Math.max(70, b.w * 0.28), ry = Math.max(50, b.h * 0.16);
  const a = u * Math.PI * 4;
  return { x: cx + Math.sin(a) * rx, y: cy + Math.sin(a * 2) * ry * 0.7 };
}

/* hover state for the reel timeline */
function reelHover(t) {
  const on = t > 7.4 && t < 13.0;
  if (!on) return { active: false, x: 0, y: 0, r: CFG.hover };
  const p = tourAt(t);
  const fade = Math.min(
    clamp((t - 7.4) / 0.6, 0, 1),
    clamp((13.0 - t) / 0.6, 0, 1)
  );
  return { active: true, x: p.x, y: p.y, r: CFG.hover * (0.7 + 0.5 * fade) };
}

/* ==========================================================================
   5. DRAWING
   ========================================================================== */

function drawList(g, list, hover, t) {
  const r2 = hover.r * hover.r;
  const r2cull = r2 * 4.4;

  for (const wd of list) {
    let near = 0;
    if (hover.active) {
      const dx = wd.cx - hover.x, dy = wd.cy - hover.y;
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

    const lift = near * 7 * Math.sin(t * 2.4 + wd.seed);
    const sc   = 1 + near * 0.16;

    g.save();
    g.translate(wd.cx, wd.y - lift);
    g.scale(sc, sc);
    g.fillStyle = `rgb(${r},${gg},${b})`;
    if (CFG.glow > 0 && near > 0.45) {
      g.shadowColor = `rgba(${r},${gg},${b},0.85)`;
      g.shadowBlur  = 16 * CFG.glow * near;
    }
    g.fillText(wd.text, -wd.w / 2, 0);
    g.restore();
  }
}

/* repaint only the patch around the brush — the background is uniform black,
   so clearing a rect and redrawing the words inside it is exact */
function drawHot(g, hover, t) {
  const R = hover.r;
  const reach = R * 2.1;

  const candidates = queryRect(hover.x - reach, hover.y - reach,
                               hover.x + reach, hover.y + reach)
    .filter(wd => {
      const dx = wd.cx - hover.x, dy = wd.cy - hover.y;
      return dx * dx + dy * dy < reach * reach;
    });
  if (!candidates.length) return;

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

  g.fillStyle = BG;
  g.fillRect(x0, y0, x1 - x0, y1 - y0);
  drawList(g, queryRect(x0, y0, x1, y1), hover, t);
}

function drawPortrait(g, W, H, s, cam, t, hover, reel) {
  if (!words.length) return;
  const reveal = reel ? revealAt(t) : 1;

  if (cam.z >= 2.2) {
    /* zoomed in: draw the visible words directly — crisp at any scale */
    const hw = (W / (s * cam.z)) / 2;
    const hh = (H / (s * cam.z)) / 2;
    const list = queryRect(cam.x - hw - 80, cam.y - hh - 60,
                           cam.x + hw + 80, cam.y + hh + 60);
    g.globalAlpha = reveal;
    drawList(g, list, hover, t);
    g.globalAlpha = 1;
  } else {
    /* wide shot: one blit of the pre-rendered grey layer + brush patch */
    g.globalAlpha = reveal;
    g.imageSmoothingQuality = 'high';
    g.drawImage(base, 0, 0, WORLD_W, WORLD_H);
    g.globalAlpha = 1;
    if (hover.active && reveal > 0.6) drawHot(g, hover, t);
  }
}

/* -------------------------------------------------------------- overlays */

function drawOpening(g, W, H, t) {
  const a = t < 2.2 ? 1 : clamp((3.0 - t) / 0.8, 0, 1);
  if (a <= 0.001) return;

  const lines = ['I wrote “I love you” thousands of times…', 'till the letter became you.'];
  const family = '"Cormorant Garamond","Noto Serif",Georgia,serif';

  g.save();
  g.textBaseline = 'middle';
  g.textAlign = 'left';

  let size = Math.round(W * 0.072);
  g.font = `600 ${size}px ${family}`;
  let maxW = 0;
  for (const l of lines) maxW = Math.max(maxW, g.measureText(l).width);
  if (maxW > W * 0.86) size = Math.floor(size * (W * 0.86) / maxW);
  g.font = `600 ${size}px ${family}`;

  const lh = size * 1.35;
  const y0 = H * 0.46 - lh * 0.5;

  lines.forEach((line, li) => {
    const chars = Array.from(line);
    const widths = chars.map(c => g.measureText(c).width);
    const total = widths.reduce((p, q) => p + q, 0);
    let x = W / 2 - total / 2;
    const y = y0 + li * lh;

    for (let i = 0; i < chars.length; i++) {
      const t0 = li * 0.34 + i * 0.021;
      const p = clamp((t - t0) / 0.45, 0, 1);
      const e = easeOutCubic(p);
      if (chars[i] !== ' ') {
        g.globalAlpha = a * e;
        g.fillStyle = `hsl(${(205 + i * 9 + li * 45) % 360} 85% 72%)`;
        g.fillText(chars[i], x, y + (1 - e) * size * 0.25);
      }
      x += widths[i];
    }
  });
  g.restore();
}

function drawShine(g, W, H, u) {
  const bx = -W * 0.6 + W * 2.2 * u;
  const grad = g.createLinearGradient(bx, 0, bx + W * 0.45, H);
  grad.addColorStop(0,   'rgba(255,255,255,0)');
  grad.addColorStop(0.5, 'rgba(255,255,255,0.10)');
  grad.addColorStop(1,   'rgba(255,255,255,0)');
  g.save();
  g.globalCompositeOperation = 'lighter';
  g.fillStyle = grad;
  g.fillRect(0, 0, W, H);
  g.restore();
}

function drawCounter(g, W, H, t) {
  if (!CFG.counter || !words.length) return;
  if (t < 7.5 || t > 17.6) return;

  const p = easeOutCubic(clamp((t - 7.9) / 3.2, 0, 1));
  const n = Math.round(words.length * p);
  const fade = Math.min(clamp((t - 7.5) / 0.5, 0, 1), clamp((17.6 - t) / 0.6, 0, 1));

  g.save();
  g.globalAlpha = fade;
  g.textAlign = 'center';
  g.textBaseline = 'middle';

  g.font = `600 ${Math.round(W * 0.085)}px "Cormorant Garamond", Georgia, serif`;
  g.fillStyle = '#ffd6ea';
  g.fillText(n.toLocaleString(), W / 2, H * 0.865);

  g.font = `500 ${Math.round(W * 0.024)}px Inter, system-ui, sans-serif`;
  g.fillStyle = 'rgba(246,230,238,0.62)';
  g.fillText('times  “I love you”', W / 2, H * 0.865 + W * 0.075);
  g.restore();
}

function drawLabel(g, W, H, t, cam, s, hover) {
  if (!CFG.labels || !hover.active || !words.length) return;

  /* nearest word to the brush */
  const near = queryRect(hover.x - hover.r, hover.y - hover.r,
                         hover.x + hover.r, hover.y + hover.r);
  let best = null, bestD = Infinity;
  for (const wd of near) {
    const dx = wd.cx - hover.x, dy = wd.cy - hover.y;
    const d = dx * dx + dy * dy;
    if (d < bestD) { bestD = d; best = wd; }
  }
  if (!best) return;

  const px = W / 2 + (best.cx - cam.x) * s * cam.z;
  const py = H / 2 + (best.cy - cam.y) * s * cam.z;

  const text = best.lang;
  g.save();
  g.font = `600 ${Math.round(W * 0.019)}px Inter, system-ui, sans-serif`;
  const tw = g.measureText(text).width;
  const bw = tw + W * 0.028, bh = W * 0.036;

  let bx = px - bw / 2;
  let by = py - W * 0.075;
  bx = clamp(bx, 8, W - bw - 8);
  by = clamp(by, 8, H - bh - 8);

  g.globalAlpha = 0.92;
  g.fillStyle = 'rgba(36,18,29,0.92)';
  g.strokeStyle = 'rgba(163,90,134,0.8)';
  g.lineWidth = 1.5;
  g.beginPath();
  if (g.roundRect) g.roundRect(bx, by, bw, bh, bh / 2);
  else g.rect(bx, by, bw, bh);
  g.fill(); g.stroke();

  g.globalAlpha = 1;
  g.fillStyle = '#ffd6ea';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, bx + bw / 2, by + bh / 2 + 1);
  g.restore();
}

function drawReelOverlays(g, W, H, t, cam, s, hover) {
  if (t < 3.2) drawOpening(g, W, H, t);
  if (t > 12.4 && t < 14.9) drawShine(g, W, H, clamp((t - 12.4) / 2.5, 0, 1));
  drawCounter(g, W, H, t);
  drawLabel(g, W, H, t, cam, s, hover);
}

function drawInteractiveOverlays(g, W, H, t, cam, s, hover) {
  drawLabel(g, W, H, t, cam, s, hover);
}

/* ==========================================================================
   6. FRAME RENDER
   ========================================================================== */

function renderTo(g, W, H, st) {
  const { t, cam, hover, reel } = st;

  g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalAlpha = 1;
  g.globalCompositeOperation = 'source-over';
  g.fillStyle = BG;
  g.fillRect(0, 0, W, H);

  const s  = Math.min(W / WORLD_W, H / WORLD_H);
  const ox = (W - WORLD_W * s) / 2;
  const oy = (H - WORLD_H * s) / 2;

  g.save();
  g.translate(ox + WORLD_W * s / 2, oy + WORLD_H * s / 2);
  g.scale(s * cam.z, s * cam.z);
  g.translate(-cam.x, -cam.y);
  g.font = fontStr();
  g.textBaseline = 'middle';
  g.textAlign = 'start';
  drawPortrait(g, W, H, s, cam, t, hover, reel);
  g.restore();

  if (reel) drawReelOverlays(g, W, H, t, cam, s, hover);
  else      drawInteractiveOverlays(g, W, H, t, cam, s, hover);

  /* motion-blur trail (IIR blend with the previous frame) */
  if (reel && CFG.blur > 0.01) {
    if (blurBuf.width !== W || blurBuf.height !== H) {
      blurBuf.width = W; blurBuf.height = H;
    }
    g.save();
    g.globalAlpha = CFG.blur * 0.55;
    g.drawImage(blurBuf, 0, 0);
    g.restore();
  }
  if (blurBuf.width !== W || blurBuf.height !== H) {
    blurBuf.width = W; blurBuf.height = H;
  }
  blurBufCtx.setTransform(1, 0, 0, 1, 0, 0);
  blurBufCtx.clearRect(0, 0, W, H);
  blurBufCtx.drawImage(g.canvas, 0, 0, W, H);
}

/* ==========================================================================
   7. LOOP
   ========================================================================== */

function fitPreview() {
  const availW = window.innerWidth - 24;
  const availH = window.innerHeight - 24;
  let h = availH, w = h * 9 / 16;
  if (w > availW) { w = availW; h = w * 16 / 9; }
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  cv.style.width  = Math.round(w) + 'px';
  cv.style.height = Math.round(h) + 'px';
  cv.width  = Math.round(w * dpr);
  cv.height = Math.round(h * dpr);
}

let lastT = performance.now();

function loop(now) {
  const dt = Math.min(0.05, (now - lastT) / 1000);
  lastT = now;

  const W = cv.width, H = cv.height;

  if (mode === 'reel') {
    const t = ((now - reelStart) / 1000) % REEL_SECONDS;
    renderTo(ctx, W, H, {
      t,
      cam: cameraAt(t),
      hover: reelHover(t),
      reel: true
    });
  } else {
    renderTo(ctx, W, H, {
      t: now / 1000,
      cam: { x: WORLD_W / 2, y: WORLD_H / 2, z: 1 },
      hover: {
        active: mouseWorld.x > -999,
        x: mouseWorld.x, y: mouseWorld.y,
        r: CFG.hover
      },
      reel: false
    });
  }

  requestAnimationFrame(loop);
}

/* ==========================================================================
   8. INTERACTION
   ========================================================================== */

function screenToWorld(clientX, clientY) {
  const r = cv.getBoundingClientRect();
  const x = (clientX - r.left) / r.width  * cv.width;
  const y = (clientY - r.top)  / r.height * cv.height;
  const s = Math.min(cv.width / WORLD_W, cv.height / WORLD_H);
  // interactive mode: camera is 1:1 centred
  return {
    x: (x - cv.width / 2) / s + WORLD_W / 2,
    y: (y - cv.height / 2) / s + WORLD_H / 2
  };
}

cv.addEventListener('pointermove', e => {
  const p = screenToWorld(e.clientX, e.clientY);
  mouseWorld.x = p.x; mouseWorld.y = p.y;
});
cv.addEventListener('pointerleave', () => { mouseWorld.x = mouseWorld.y = -9999; });

/* ------------------------------------------------------------------ file */
document.getElementById('file').addEventListener('change', e => {
  const f = e.target.files[0];
  if (f) loadFile(f);
});

/* ------------------------------------------------------------------ mode */
const modeBtn = document.getElementById('mode');
modeBtn.addEventListener('click', () => {
  mode = mode === 'reel' ? 'interactive' : 'reel';
  if (mode === 'reel') reelStart = performance.now();
  modeBtn.textContent = mode === 'reel' ? '▶ Reel' : '🖐 Interactive';
  modeBtn.classList.toggle('on', mode === 'reel');
});

/* ------------------------------------------------------------------ save */
document.getElementById('save').addEventListener('click', () => {
  /* render a clean 1080×1920 still */
  const out = document.createElement('canvas');
  out.width = 1080; out.height = 1920;
  const g = out.getContext('2d');

  if (mode === 'reel') {
    const t = ((performance.now() - reelStart) / 1000) % REEL_SECONDS;
    renderTo(g, 1080, 1920, { t, cam: cameraAt(t), hover: reelHover(t), reel: true });
  } else {
    renderTo(g, 1080, 1920, {
      t: performance.now() / 1000,
      cam: { x: WORLD_W / 2, y: WORLD_H / 2, z: 1 },
      hover: { active: false, x: 0, y: 0, r: CFG.hover },
      reel: false
    });
  }

  const a = document.createElement('a');
  a.download = 'love-letter-portrait.png';
  a.href = out.toDataURL('image/png');
  a.click();
});

/* --------------------------------------------------------------- recording */
const recBadge = document.getElementById('rec');
const recBtn = document.getElementById('record');

recBtn.addEventListener('click', () => {
  if (!photoReady) { hint.textContent = 'Choose a photo first.'; return; }
  if (!('captureStream' in HTMLCanvasElement.prototype)) {
    hint.textContent = 'Your browser cannot capture canvas video. Try Chrome or Edge.';
    return;
  }

  const W = 1080, H = 1920;
  const out = document.createElement('canvas');
  out.width = W; out.height = H;
  const g = out.getContext('2d');

  const stream = out.captureStream(60);

  const candidates = [
    'video/webm;codecs=vp9',
    'video/webm;codecs=vp8',
    'video/webm'
  ];
  const mime = candidates.find(m => MediaRecorder.isTypeSupported(m)) || '';

  const rec = new MediaRecorder(stream, {
    mimeType: mime || undefined,
    videoBitsPerSecond: 14_000_000
  });

  const chunks = [];
  rec.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
  rec.onstop = () => {
    const blob = new Blob(chunks, { type: mime || 'video/webm' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.download = 'love-letter-reel.webm';
    a.href = url;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    recBadge.classList.remove('on');
    recBtn.disabled = false;
  };

  recBadge.classList.add('on');
  recBtn.disabled = true;
  rec.start();

  const start = performance.now();
  const duration = REEL_SECONDS * 1000;

  (function tick(now) {
    const elapsed = now - start;
    const t = (elapsed / 1000) % REEL_SECONDS;
    renderTo(g, W, H, { t, cam: cameraAt(t), hover: reelHover(t), reel: true });
    if (elapsed < duration) requestAnimationFrame(tick);
    else rec.stop();
  })(start);
});

/* ------------------------------------------------------------------ panel */
const $ = id => document.getElementById(id);

$('panelBtn').addEventListener('click', () => $('panel').classList.toggle('on'));

let rebuildTimer = 0;
function scheduleRebuild() {
  clearTimeout(rebuildTimer);
  rebuildTimer = setTimeout(rebuild, 140);
}

function rebuild() {
  buildWords();
  buildGrid();
  buildBase();
  buildCameraKeys();
}

function bindRange(id, valId, key, fmt, needsRebuild) {
  const el = $(id), out = $(valId);
  el.value = CFG[key];
  out.textContent = fmt(CFG[key]);
  el.addEventListener('input', () => {
    CFG[key] = parseFloat(el.value);
    out.textContent = fmt(CFG[key]);
    if (needsRebuild) scheduleRebuild();
  });
}

bindRange('sFont',  'vFont',  'fontPx', v => v, true);
bindRange('sLine',  'vLine',  'line',   v => v, true);
bindRange('sCut',   'vCut',   'cutout', v => v.toFixed(2), true);
bindRange('sHover', 'vHover', 'hover',  v => v, false);
bindRange('sGlow',  'vGlow',  'glow',   v => v.toFixed(2), false);
bindRange('sBlur',  'vBlur',  'blur',   v => v.toFixed(2), false);

$('cLabels').checked = CFG.labels;
$('cLabels').addEventListener('change', e => { CFG.labels = e.target.checked; });

$('cCounter').checked = CFG.counter;
$('cCounter').addEventListener('change', e => { CFG.counter = e.target.checked; });

/* ==========================================================================
   9. BOOT
   ========================================================================== */

window.addEventListener('resize', fitPreview);
fitPreview();
buildCameraKeys();

/* make sure the display font is ready before we measure phrases */
if (document.fonts && document.fonts.load) {
  document.fonts.load('600 12px "Cormorant Garamond"').catch(() => {});
}

requestAnimationFrame(loop);

})();
