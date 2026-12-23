/* ============================================================================
   Love letter portrait — fixed interactive build
   - full-screen portrait written with "I love you" in 52 languages
   - auto-loads mj.jpg (no upload needed)
   - mouse wheel = zoom centred on cursor
   - mouse move = colour brush + float
   - multi-sample per word + auto-levels + crisp re-render on zoom
   Original concept by @arpita_techai.
   ========================================================================== */
(function () {
'use strict';

/* ------------------------------------------------------------------ helpers */
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp  = (a, b, t) => a + (b - a) * t;

/* ------------------------------------------------------------------ config */
const PHOTO_FILE = 'mj.jpg';

const CFG = {
  fontPx: 8,
  line: 10,
  gap: 5,
  hover: 120,
  contrast: 1.15,
  brightness: 1.0,
  font: '"Cormorant Garamond", "Noto Serif", Georgia, serif'
};

const LANGUAGES = [
  'I love you', 'मैं तुमसे प्यार करता हूँ', 'আমি তোমাকে ভালোবাসি', "Je t'aime",
  'Te amo', 'Ti amo', 'Ich liebe dich', '사랑해', '愛してる', 'Seni seviyorum',
  'Eu te amo', 'Я тебя люблю', 'أحبك', '我爱你', 'Ik hou van je', 'Jag älskar dig',
  'Jeg elsker deg', 'Jeg elsker dig', 'Rakastan sinua', 'Kocham cię', 'Miluji tě',
  'Ľúbim ťa', 'Szeretlek', 'Te iubesc', 'Обичам те', "Σ' αγαπώ", 'Я тебе кохаю',
  'Волим те', 'Volim te', 'Ljubim te', 'Aš tave myliu', 'Es tevi mīlu',
  'Ma armastan sind', 'Aku cinta kamu', 'Saya sayang awak', 'Mahal kita',
  'Anh yêu em', 'ฉันรักเธอ', 'நான் உன்னை காதலிக்கிறேன்',
  'నేను నిన్ను ప్రేమిస్తున్నాను', 'मी तुझ्यावर प्रेम करतो',
  'હું તને પ્રેમ કરું છું', 'ਮੈਂ ਤੈਨੂੰ ਪਿਆਰ ਕਰਦਾ ਹਾਂ',
  'میں تم سے پیار کرتا ہوں', 'دوستت دارم', 'אני אוהב אותך',
  'Nakupenda', 'Ngiyakuthanda', 'Ek is lief vir jou', 'Ég elska þig',
  'Is breá liom thú', "Rwy'n dy garu di"
];

/* ------------------------------------------------------------------ dom */
const cv    = document.getElementById('stage');
const ctx   = cv.getContext('2d');
const hint  = document.getElementById('hint');
const badge = document.getElementById('zoomBadge');

/* ------------------------------------------------------------------ state */
let photoCv   = null;     // world-sized photo (drawn cover-fit)
let photoCtx  = null;
let photoData = null;     // RGBA bytes
let lumData   = null;     // Float32 luminance 0..1, post-levels
let W = 0, H = 0;         // world dimensions (capped for speed)

let words = [];           // laid-out phrases {text, x, y, w, cx, cy, grey, r, g, b, seed}
let grid  = new Map();    // spatial hash
let CELL  = 64;

let base  = null;         // pre-rendered grey layer (1× world)
let baseScale = 1;

let cam   = { x: 0, y: 0, z: 1 };      // camera in world coords
let mouse = { x: -9999, y: -9999 };    // in world coords
let photoReady = false;
let rebuilding = false;

const measureCtx = document.createElement('canvas').getContext('2d');
const blurBuf    = document.createElement('canvas');
const blurBufCtx = blurBuf.getContext('2d');

/* ==========================================================================
   1. FIT CANVAS TO WINDOW (with devicePixelRatio)
   ========================================================================== */
function fitCanvas() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = Math.floor(window.innerWidth  * dpr);
  const h = Math.floor(window.innerHeight * dpr);
  if (cv.width !== w || cv.height !== h) {
    cv.width = w; cv.height = h;
  }
  cv.style.width  = window.innerWidth + 'px';
  cv.style.height = window.innerHeight + 'px';
}

/* ==========================================================================
   2. LOAD PHOTO  →  world-sized canvas, luminance, auto-levels
   ========================================================================== */
function loadPhoto() {
  const img = new Image();
  img.onload = () => {
    /* world size = cover-fit into a canvas sized to the photo's aspect,
       capped so the word count stays reasonable */
    const MAX_DIM = 1400;
    const scale = Math.min(1, MAX_DIM / Math.max(img.width, img.height));
    W = Math.round(img.width  * scale);
    H = Math.round(img.height * scale);

    photoCv = document.createElement('canvas');
    photoCv.width = W; photoCv.height = H;
    photoCtx = photoCv.getContext('2d', { willReadFrequently: true });
    photoCtx.drawImage(img, 0, 0, W, H);

    processPhoto();
    rebuild();
    fitCamera();
    photoReady = true;
    hint.style.opacity = '0';
    setTimeout(() => hint.style.display = 'none', 500);
  };
  img.onerror = () => {
    hint.innerHTML = 'Could not load <b>mj.jpg</b>.<br>Make sure it is in the same folder as <b>index.html</b>.';
  };
  img.src = PHOTO_FILE;
}

function processPhoto() {
  const n = W * H;
  const d = photoCtx.getImageData(0, 0, W, H).data;
  photoData = d;

  /* luminance */
  lumData = new Float32Array(n);
  for (let i = 0, p = 0; i < n; i++, p += 4) {
    lumData[i] = (0.299 * d[p] + 0.587 * d[p + 1] + 0.114 * d[p + 2]) / 255;
  }

  /* auto-levels via histogram percentiles (2% / 98%) */
  const hist = new Int32Array(256);
  for (let i = 0; i < n; i++) hist[(lumData[i] * 255) | 0]++;
  let lo = 0, hi = 255, acc = 0;
  const p2 = n * 0.02, p98 = n * 0.98;
  for (let i = 0; i < 256; i++) { acc += hist[i]; if (acc >= p2)  { lo = i; break; } }
  acc = 0;
  for (let i = 0; i < 256; i++) { acc += hist[i]; if (acc >= p98) { hi = i; break; } }

  if (hi - lo > 8) {
    const inv = 1 / (hi - lo);
    for (let i = 0; i < n; i++) {
      lumData[i] = clamp((lumData[i] * 255 - lo) * inv, 0, 1);
    }
  }
}

/* ==========================================================================
   3. WORD LAYOUT  (multi-sample per word for a sharp face)
   ========================================================================== */
function fontStr() { return `600 ${CFG.fontPx}px ${CFG.font}`; }

function sampleRegion(x0, y0, x1, y1) {
  const ax = Math.max(0, Math.floor(x0)), bx = Math.min(W - 1, Math.ceil(x1));
  const ay = Math.max(0, Math.floor(y0)), by = Math.min(H - 1, Math.ceil(y1));
  const stepX = Math.max(1, Math.round((bx - ax) / 5));
  const stepY = Math.max(1, Math.round((by - ay) / 2));

  let sr = 0, sg = 0, sb = 0, sl = 0, n = 0;
  for (let y = ay; y <= by; y += stepY) {
    const row = y * W;
    for (let x = ax; x <= bx; x += stepX) {
      const i = row + x, p = i * 4;
      sr += photoData[p]; sg += photoData[p + 1]; sb += photoData[p + 2];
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

  const rowH = CFG.line, gap = CFG.gap;

  for (let y = rowH / 2; y < H; y += rowH) {
    let x = -Math.random() * 24;
    let guard = 0;

    while (x < W && guard++ < 600) {
      let text = LANGUAGES[(Math.random() * LANGUAGES.length) | 0];
      let tw = measureCtx.measureText(text).width;

      if (x + tw > W) {
        let found = null;
        for (let k = 0; k < 8; k++) {
          const c = LANGUAGES[(Math.random() * LANGUAGES.length) | 0];
          const cw = measureCtx.measureText(c).width;
          if (x + cw <= W) { found = c; tw = cw; break; }
        }
        if (!found) break;
        text = found;
      }

      const s = sampleRegion(x, y - rowH / 2, x + tw, y + rowH / 2);

      /* contrast + brightness */
      let lum = clamp((s.lum - 0.5) * CFG.contrast + 0.5, 0, 1);
      lum = clamp(lum * CFG.brightness, 0, 1);
      const grey = Math.round(255 * Math.pow(lum, 1.05));

      words.push({
        text,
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

/* spatial hash for fast culling / hover queries */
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
   4. PRE-RENDER GREY LAYER  (one drawImage instead of thousands of fillText)
   ========================================================================== */
function buildBase() {
  baseScale = 1;
  base = document.createElement('canvas');
  base.width  = W;
  base.height = H;
  const g = base.getContext('2d');

  g.fillStyle = '#050307';
  g.fillRect(0, 0, W, H);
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
   5. CAMERA  —  zoom centred on cursor, clamped
   ========================================================================== */
function fitCamera() {
  /* initial zoom: fit photo inside the window (cover) */
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const viewW = cv.width, viewH = cv.height;
  const z = Math.max(viewW / W, viewH / H);
  cam.z = z;
  cam.x = W / 2;
  cam.y = H / 2;
}

function clampCamera() {
  const viewW = cv.width  / cam.z;
  const viewH = cv.height / cam.z;

  /* min zoom so the photo always covers the viewport */
  const minZ = Math.max(cv.width / W, cv.height / H);
  const maxZ = Math.max(minZ * 12, 8);
  cam.z = clamp(cam.z, minZ, maxZ);

  /* clamp camera centre so we never show empty space */
  const halfW = (cv.width  / cam.z) / 2;
  const halfH = (cv.height / cam.z) / 2;
  cam.x = clamp(cam.x, halfW, Math.max(halfW, W - halfW));
  cam.y = clamp(cam.y, halfH, Math.max(halfH, H - halfH));
}

function zoomAt(factor, worldX, worldY) {
  const oldZ = cam.z;
  const newZ = clamp(oldZ * factor,
                     Math.max(cv.width / W, cv.height / H),
                     Math.max(cv.width / W, cv.height / H) * 12);

  /* keep the point under the cursor fixed */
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
  /* screen → world: world = cam + (screen - centre) / z */
  return {
    x: cam.x + (sx - cv.width / 2)  / cam.z,
    y: cam.y + (sy - cv.height / 2) / cam.z
  };
}

/* ==========================================================================
   6. DRAWING
   ========================================================================== */
function drawWordsDirect(g, list, t) {
  const r2 = CFG.hover * CFG.hover;
  const r2cull = r2 * 4.4;

  for (const wd of list) {
    let near = 0;
    if (mouse.x > -9000) {
      const dx = wd.cx - mouse.x, dy = wd.cy - mouse.y;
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

    const lift = near * 6 * Math.sin(t * 2.4 + wd.seed);
    const sc   = 1 + near * 0.14;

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

  /* visible world rect */
  const hw = (viewW / cam.z) / 2;
  const hh = (viewH / cam.z) / 2;
  const vx0 = cam.x - hw - 80;
  const vy0 = cam.y - hh - 60;
  const vx1 = cam.x + hw + 80;
  const vy1 = cam.y + hh + 60;

  /* when zoomed in past 2.2×, draw directly for crisp text; otherwise blit
     the pre-rendered grey layer + redraw only the brush patch */
  if (cam.z >= 2.2) {
    const list = queryRect(vx0, vy0, vx1, vy1);
    drawWordsDirect(g, list, t);
  } else {
    g.imageSmoothingEnabled = true;
    g.imageSmoothingQuality = 'high';
    g.drawImage(base, 0, 0, W, H);

    if (mouse.x > -9000) {
      const R = CFG.hover;
      const reach = R * 2.1;
      const candidates = queryRect(mouse.x - reach, mouse.y - reach,
                                   mouse.x + reach, mouse.y + reach)
        .filter(wd => {
          const dx = wd.cx - mouse.x, dy = wd.cy - mouse.y;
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
        g.fillStyle = '#050307';
        g.fillRect(x0, y0, x1 - x0, y1 - y0);
        drawWordsDirect(g, queryRect(x0, y0, x1, y1), t);
      }
    }
  }
}

/* ==========================================================================
   7. MAIN LOOP
   ========================================================================== */
let lastT = performance.now();

function loop(now) {
  const t = now / 1000;

  const viewW = cv.width, viewH = cv.height;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#050307';
  ctx.fillRect(0, 0, viewW, viewH);

  if (photoReady) {
    clampCamera();
    ctx.save();
    /* world → screen: translate to centre, scale by z, translate by -cam */
    ctx.translate(viewW / 2, viewH / 2);
    ctx.scale(cam.z, cam.z);
    ctx.translate(-cam.x, -cam.y);
    ctx.font = fontStr();
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'start';
    drawPortrait(ctx, viewW, viewH, t);
    ctx.restore();
  }

  requestAnimationFrame(loop);
}

/* ==========================================================================
   8. INTERACTION
   ========================================================================== */
cv.addEventListener('pointermove', e => {
  const p = screenToWorld(e.clientX, e.clientY);
  mouse.x = p.x; mouse.y = p.y;
});
cv.addEventListener('pointerleave', () => { mouse.x = mouse.y = -9999; });

/* wheel = zoom centred on cursor */
cv.addEventListener('wheel', e => {
  e.preventDefault();
  const p = screenToWorld(e.clientX, e.clientY);
  const factor = Math.exp(-e.deltaY * 0.0015);
  zoomAt(factor, p.x, p.y);
  showZoomBadge();
}, { passive: false });

/* pinch-zoom on touch devices */
let pinch = null;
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
  if (pinch && e.touches.length === 2) {
    e.preventDefault();
    const [a, b] = e.touches;
    const d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
    const p = screenToWorld(pinch.cx, pinch.cy);
    const target = clamp(pinch.z * (d / pinch.d),
                         Math.max(cv.width / W, cv.height / H),
                         Math.max(cv.width / W, cv.height / H) * 12);
    zoomAt(target / cam.z, p.x, p.y);
  }
}, { passive: false });

cv.addEventListener('touchend', () => { pinch = null; });

/* double-click = reset */
cv.addEventListener('dblclick', resetView);

function resetView() {
  fitCamera();
  showZoomBadge();
}

/* zoom badge */
let badgeTimer = 0;
function showZoomBadge() {
  if (!photoReady) return;
  const minZ = Math.max(cv.width / W, cv.height / H);
  const rel = cam.z / minZ;
  badge.textContent = `× ${rel.toFixed(2)}`;
  badge.classList.add('on');
  clearTimeout(badgeTimer);
  badgeTimer = setTimeout(() => badge.classList.remove('on'), 1200);
}

/* ==========================================================================
   9. REBUILD (when detail sliders change)
   ========================================================================== */
let rebuildTimer = 0;
function scheduleRebuild() {
  clearTimeout(rebuildTimer);
  rebuildTimer = setTimeout(() => {
    if (rebuilding || !photoReady) return;
    rebuilding = true;
    requestAnimationFrame(() => {
      rebuild();
      rebuilding = false;
    });
  }, 140);
}

function rebuild() {
  buildWords();
  buildGrid();
  buildBase();
}

/* ==========================================================================
   10. SAVE PNG  (renders at current camera, 1080×1920 max)
   ========================================================================== */
document.getElementById('save').addEventListener('click', () => {
  if (!photoReady) return;

  const out = document.createElement('canvas');
  const ratio = window.innerWidth / window.innerHeight;
  const outW = ratio >= 1 ? 1920 : 1080;
  const outH = ratio >= 1 ? Math.round(outW / ratio) : 1920;
  out.width = outW; out.height = outH;
  const g = out.getContext('2d');

  g.fillStyle = '#050307';
  g.fillRect(0, 0, outW, outH);

  /* map current camera to out canvas */
  const s = Math.min(outW / cv.width, outH / cv.height);
  const offX = (outW - cv.width * s) / 2;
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

  /* draw everything at full fidelity */
  const hw = (cv.width / cam.z) / 2;
  const hh = (cv.height / cam.z) / 2;
  const list = queryRect(cam.x - hw - 80, cam.y - hh - 60,
                         cam.x + hw + 80, cam.y + hh + 60);
  drawWordsDirect(g, list, performance.now() / 1000);
  g.restore();

  const a = document.createElement('a');
  a.download = 'love-letter-portrait.png';
  a.href = out.toDataURL('image/png');
  a.click();
});

/* ==========================================================================
   11. PANEL
   ========================================================================== */
const $ = id => document.getElementById(id);

$('panelBtn').addEventListener('click', () => $('panel').classList.toggle('on'));
$('reset').addEventListener('click', resetView);

function bindRange(id, valId, key, fmt, needsRebuild) {
  const el = $(id), out = $(valId);
  el.value = CFG[key];
  out.textContent = fmt(CFG[key]);
  el.addEventListener('input', () => {
    CFG[key] = parseFloat(el.value);
    out.textContent = fmt(CFG[key]);
    if (needsRebuild) scheduleRebuild();
    else if (photoReady && (key === 'contrast' || key === 'brightness')) {
      /* re-process luminance with new contrast/brightness, rebuild words */
      rebuild();
    }
  });
}

bindRange('sFont',     'vFont',     'fontPx',    v => v, true);
bindRange('sLine',     'vLine',     'line',      v => v, true);
bindRange('sHover',    'vHover',    'hover',     v => v, false);
bindRange('sContrast', 'vContrast', 'contrast',  v => v.toFixed(2), false);
bindRange('sBright',   'vBright',   'brightness',v => v.toFixed(2), false);

/* ==========================================================================
   12. BOOT
   ========================================================================== */
window.addEventListener('resize', () => {
  fitCanvas();
  if (photoReady) clampCamera();
});

fitCanvas();
fitCamera();
loadPhoto();
requestAnimationFrame(loop);

})();
