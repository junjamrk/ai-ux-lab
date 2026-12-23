/**
 * AI UX Lab — 4x4 Ordered Bayer-Dithered Pixel Engine
 *
 * Renders 4 living 160x160 pixel-art worlds at 60fps:
 *  1. weather : Glen Orrin Scottish Loch (1:1 faithful reproduction of @AadiChowdhury7)
 *  2. tide    : Big Sur Coastal Lighthouse & Rising Tide
 *  3. server  : us-east-1 Thermal AI Inference Monolith
 *  4. focus   : Studio Flow Loft Desk & Circadian Skyline
 */

export const W = 160;
export const H = 160;

// Classic 4x4 ordered Bayer threshold matrix normalized to [0, 1)
const BAYER4 = [
  0, 8, 2, 10,
  12, 4, 14, 6,
  3, 11, 1, 9,
  15, 7, 13, 5,
].map((v) => (v + 0.5) / 16);

function bayerAt(x, y) {
  return BAYER4[((y & 3) << 2) | (x & 3)];
}

export function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function lerpColor(c1, c2, t) {
  return [
    Math.round(lerp(c1[0], c2[0], t)),
    Math.round(lerp(c1[1], c2[1], t)),
    Math.round(lerp(c1[2], c2[2], t)),
  ];
}

export function rgbToHex([r, g, b]) {
  return '#' + [r, g, b].map((x) => clamp(Math.round(x), 0, 255).toString(16).padStart(2, '0')).join('');
}

// Ordered Bayer-dithered gradient selector across an arbitrary color ramp
function sampleDitherRamp(ramp, t, x, y) {
  const ct = clamp(t, 0, 1) * (ramp.length - 1);
  const idx = Math.floor(ct);
  const next = Math.min(ramp.length - 1, idx + 1);
  const frac = ct - idx;
  return frac > bayerAt(x, y) ? ramp[next] : ramp[idx];
}

// Fast pixel buffer helper
class PixelBuffer {
  constructor(w = W, h = H) {
    this.w = w;
    this.h = h;
    this.img = new ImageData(w, h);
    this.d = this.img.data;
  }

  set(x, y, rgb) {
    const xi = x | 0;
    const yi = y | 0;
    if (xi < 0 || xi >= this.w || yi < 0 || yi >= this.h) return;
    const o = (yi * this.w + xi) << 2;
    this.d[o] = rgb[0];
    this.d[o + 1] = rgb[1];
    this.d[o + 2] = rgb[2];
    this.d[o + 3] = 255;
  }

  blend(x, y, rgb, alpha) {
    const xi = x | 0;
    const yi = y | 0;
    if (xi < 0 || xi >= this.w || yi < 0 || yi >= this.h) return;
    if (alpha <= 0) return;
    if (alpha >= 1) { this.set(xi, yi, rgb); return; }
    const o = (yi * this.w + xi) << 2;
    this.d[o] = (this.d[o] * (1 - alpha) + rgb[0] * alpha) | 0;
    this.d[o + 1] = (this.d[o + 1] * (1 - alpha) + rgb[1] * alpha) | 0;
    this.d[o + 2] = (this.d[o + 2] * (1 - alpha) + rgb[2] * alpha) | 0;
    this.d[o + 3] = 255;
  }

  ditherBlend(x, y, rgb, alpha) {
    if (alpha > bayerAt(x, y)) this.set(x, y, rgb);
  }

  get(x, y) {
    const xi = clamp(x | 0, 0, this.w - 1);
    const yi = clamp(y | 0, 0, this.h - 1);
    const o = (yi * this.w + xi) << 2;
    return [this.d[o], this.d[o + 1], this.d[o + 2]];
  }

  rect(x, y, w, h, rgb) {
    for (let py = y; py < y + h; py++) {
      for (let px = x; px < x + w; px++) this.set(px, py, rgb);
    }
  }

  circle(cx, cy, r, rgb, ditherEdge = false) {
    const r2 = r * r;
    const rOuter2 = (r + 1.4) * (r + 1.4);
    for (let y = Math.floor(cy - r - 2); y <= Math.ceil(cy + r + 2); y++) {
      for (let x = Math.floor(cx - r - 2); x <= Math.ceil(cx + r + 2); x++) {
        const d2 = (x - cx) * (x - cx) + (y - cy) * (y - cy);
        if (d2 <= r2) {
          this.set(x, y, rgb);
        } else if (ditherEdge && d2 <= rOuter2) {
          const t = 1 - (Math.sqrt(d2) - r) / 1.4;
          this.ditherBlend(x, y, rgb, t * 0.7);
        }
      }
    }
  }

  line(x0, y0, x1, y1, rgb) {
    let ix0 = Math.round(x0), iy0 = Math.round(y0);
    const ix1 = Math.round(x1), iy1 = Math.round(y1);
    const dx = Math.abs(ix1 - ix0), sx = ix0 < ix1 ? 1 : -1;
    const dy = -Math.abs(iy1 - iy0), sy = iy0 < iy1 ? 1 : -1;
    let err = dx + dy;
    while (true) {
      this.set(ix0, iy0, rgb);
      if (ix0 === ix1 && iy0 === iy1) break;
      const e2 = 2 * err;
      if (e2 >= dy) { err += dy; ix0 += sx; }
      if (e2 <= dx) { err += dx; iy0 += sy; }
    }
  }
}

// ==================== Deterministic Noise & Geometry ====================
function hash1(n) {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

// Precompute Glen Orrin mountain heightmaps (matches original craggy left peak + right ridge)
const FAR_MTN = new Float32Array(W);
const MID_MTN = new Float32Array(W);
const TREES = new Float32Array(W);
const REEDS = new Float32Array(W);

for (let x = 0; x < W; x++) {
  const nx = x / W;
  // Iconic Scottish Highland craggy peak left-center (x ~ 56) + saddle + right shoulder
  const peakMain = 36 * Math.exp(-Math.pow((x - 58) / 21, 2));
  const peakSubL = 22 * Math.exp(-Math.pow((x - 36) / 16, 2));
  const peakSubR = 23 * Math.exp(-Math.pow((x - 134) / 25, 2));
  const ridgeMid = 14 * Math.exp(-Math.pow((x - 86) / 18, 2));
  const crag = Math.sin(x * 0.41) * 1.9 + Math.cos(x * 0.87) * 1.2 + (hash1(x) - 0.5) * 1.6;
  FAR_MTN[x] = 77 - (peakMain + peakSubL + peakSubR + ridgeMid + Math.max(0, crag));

  const mL = 17 * Math.exp(-Math.pow((x - 22) / 19, 2));
  const mR = 19 * Math.exp(-Math.pow((x - 142) / 22, 2));
  const mC = 11 * Math.exp(-Math.pow((x - 66) / 16, 2));
  MID_MTN[x] = 79 - (mL + mR + mC + Math.sin(x * 0.35) * 1.1);

  // Pine silhouettes concentrated on right shore (behind cabin) and left shore
  let treeH = 0;
  if (x < 46) {
    const spike = Math.abs(Math.sin(x * 0.92)) * 6 + Math.abs(Math.cos(x * 1.7)) * 4;
    treeH = spike * (1 - x / 54) + 2;
  } else if (x > 100) {
    const density = clamp((x - 100) / 48, 0.25, 1);
    const spike = Math.abs(Math.sin(x * 0.85)) * 12 + Math.abs(Math.cos(x * 1.65)) * 6;
    // Slight clearing directly behind cabin (x: 103..127)
    const cabinClear = (x >= 104 && x <= 128) ? 0.35 : 1;
    treeH = (spike * density + 4) * cabinClear;
  } else {
    treeH = Math.abs(Math.sin(x * 1.4)) * 2.4;
  }
  TREES[x] = treeH;

  // Foreground marsh reeds on lower-left and lower-right framing the dock
  const edgeL = Math.pow(clamp(1 - x / 44, 0, 1), 1.4);
  const edgeR = Math.pow(clamp((x - 118) / 42, 0, 1), 1.5);
  const stalk = (x % 3 === 0 ? 1 : 0.45) * (0.5 + hash1(x * 3.7) * 0.9);
  REEDS[x] = (edgeL * 24 + edgeR * 17) * stalk + (hash1(x * 7.1) > 0.65 ? 3 : 1);
}

// Precompute stars for night sky
const STARS = Array.from({ length: 42 }, (_, i) => ({
  x: Math.floor(hash1(i * 11.3 + 2) * 154) + 3,
  y: Math.floor(hash1(i * 17.9 + 5) * 58) + 4,
  phase: hash1(i * 23.1) * Math.PI * 2,
  bright: hash1(i * 5.7) > 0.65,
}));

// Precompute raindrop particles
const RAINDROPS = Array.from({ length: 68 }, (_, i) => ({
  x: hash1(i * 13.7) * W,
  y: hash1(i * 29.3) * 108,
  speed: 1.5 + hash1(i * 7.3) * 1.4,
  len: 4 + Math.floor(hash1(i * 19.1) * 5),
}));

const RIPPLES = Array.from({ length: 14 }, (_, i) => ({
  x: 18 + hash1(i * 31.3) * 124,
  y: 83 + hash1(i * 41.7) * 26,
  phase: hash1(i * 19.9),
}));

// ==================== Weather Palettes & Hourly Schedule ====================
export const WEATHER_PALETTES = {
  night: {
    mat: '#19273f',
    bar: '#6d94ba',
    dock: [19, 30, 50],
    sky: [[14, 26, 52], [23, 42, 76], [36, 63, 102], [54, 88, 128]],
    farMtn: [31, 52, 86],
    midMtn: [20, 35, 62],
    tree: [13, 23, 42],
    water: [[18, 32, 58], [24, 43, 74], [15, 26, 46]],
    sun: [246, 238, 206],
    glow: [176, 198, 218],
    cabinWall: [56, 78, 108],
    cabinRoof: [21, 33, 56],
    windowLit: 1,
  },
  mist: {
    mat: '#f2d5ba',
    bar: '#cb6067',
    dock: [42, 47, 72],
    sky: [[167, 83, 86], [202, 118, 106], [236, 169, 134], [250, 224, 186]],
    farMtn: [174, 107, 102],
    midMtn: [122, 74, 84],
    tree: [67, 46, 64],
    water: [[224, 152, 128], [186, 108, 104], [116, 66, 82]],
    sun: [254, 245, 218],
    glow: [249, 214, 174],
    cabinWall: [244, 228, 208],
    cabinRoof: [82, 54, 68],
    windowLit: 0.45,
  },
  sunny: {
    mat: '#ecece0',
    bar: '#4d90bd',
    dock: [29, 53, 72],
    sky: [[57, 122, 166], [96, 158, 196], [166, 208, 226], [238, 246, 242]],
    farMtn: [108, 155, 182],
    midMtn: [62, 105, 136],
    tree: [34, 65, 86],
    water: [[126, 178, 204], [74, 126, 160], [38, 76, 104]],
    sun: [255, 252, 236],
    glow: [222, 240, 242],
    cabinWall: [245, 246, 238],
    cabinRoof: [46, 77, 98],
    windowLit: 0,
  },
  cloudy: {
    mat: '#cbd5d0',
    bar: '#6d949b',
    dock: [33, 50, 58],
    sky: [[72, 103, 118], [108, 139, 150], [154, 180, 186], [202, 217, 216]],
    farMtn: [92, 122, 134],
    midMtn: [58, 84, 96],
    tree: [35, 54, 63],
    water: [[112, 142, 152], [74, 104, 116], [42, 64, 74]],
    sun: [226, 234, 230],
    glow: [188, 204, 206],
    cabinWall: [216, 224, 220],
    cabinRoof: [46, 66, 76],
    windowLit: 0.25,
  },
  rain: {
    mat: '#b8c4be',
    bar: '#6f8b8e',
    dock: [27, 42, 48],
    sky: [[40, 62, 70], [66, 92, 100], [102, 127, 132], [140, 162, 164]],
    farMtn: [60, 84, 92],
    midMtn: [40, 59, 67],
    tree: [25, 39, 46],
    water: [[78, 104, 110], [52, 76, 84], [32, 49, 56]],
    sun: [165, 184, 186],
    glow: [122, 146, 150],
    cabinWall: [192, 206, 204],
    cabinRoof: [34, 50, 58],
    windowLit: 0.85,
  },
  spells: {
    mat: '#ede4c9',
    bar: '#d8ab5b',
    dock: [34, 52, 60],
    sky: [[78, 124, 132], [134, 164, 146], [218, 188, 118], [248, 226, 164]],
    farMtn: [106, 132, 118],
    midMtn: [66, 92, 88],
    tree: [38, 57, 58],
    water: [[182, 174, 124], [104, 126, 114], [46, 68, 72]],
    sun: [255, 246, 210],
    glow: [246, 214, 146],
    cabinWall: [244, 234, 206],
    cabinRoof: [52, 68, 68],
    windowLit: 0.55,
  },
  sunset: {
    mat: '#f0cfa9',
    bar: '#dc8547',
    dock: [42, 31, 38],
    sky: [[154, 66, 48], [198, 98, 56], [234, 148, 78], [252, 214, 138]],
    farMtn: [148, 74, 54],
    midMtn: [104, 48, 44],
    tree: [56, 30, 34],
    water: [[224, 136, 74], [164, 78, 52], [84, 40, 42]],
    sun: [255, 244, 204],
    glow: [250, 186, 108],
    cabinWall: [232, 190, 156],
    cabinRoof: [68, 36, 38],
    windowLit: 0.95,
  },
};

export const WEATHER_HOURS = [
  { h: 0,  temp: 6,  cond: 'Clear night',  pal: 'night',  icon: 'moon',  rain: 0,   clouds: 0.1, hum: 84, wind: 5,  uv: 0 },
  { h: 1,  temp: 6,  cond: 'Clear night',  pal: 'night',  icon: 'moon',  rain: 0,   clouds: 0.1, hum: 86, wind: 4,  uv: 0 },
  { h: 2,  temp: 5,  cond: 'Clear night',  pal: 'night',  icon: 'moon',  rain: 0,   clouds: 0.12,hum: 88, wind: 4,  uv: 0 },
  { h: 3,  temp: 5,  cond: 'Clear night',  pal: 'night',  icon: 'moon',  rain: 0,   clouds: 0.15,hum: 89, wind: 4,  uv: 0 },
  { h: 4,  temp: 5,  cond: 'Pre-dawn mist',pal: 'night',  icon: 'moon',  rain: 0,   clouds: 0.2, hum: 90, wind: 5,  uv: 0 },
  { h: 5,  temp: 6,  cond: 'Dawn mist',    pal: 'mist',   icon: 'sun',   rain: 0,   clouds: 0.25,hum: 88, wind: 5,  uv: 0 },
  { h: 6,  temp: 6,  cond: 'Morning mist', pal: 'mist',   icon: 'sun',   rain: 0,   clouds: 0.25,hum: 86, wind: 6,  uv: 1 },
  { h: 7,  temp: 7,  cond: 'Morning mist', pal: 'mist',   icon: 'sun',   rain: 0,   clouds: 0.22,hum: 82, wind: 6,  uv: 1 },
  { h: 8,  temp: 9,  cond: 'Morning mist', pal: 'mist',   icon: 'sun',   rain: 0,   clouds: 0.18,hum: 76, wind: 7,  uv: 2 },
  { h: 9,  temp: 12, cond: 'Bright morning',pal:'sunny',  icon: 'sun',   rain: 0,   clouds: 0.15,hum: 66, wind: 8,  uv: 4 },
  { h: 10, temp: 14, cond: 'Sunny',        pal: 'sunny',  icon: 'sun',   rain: 0,   clouds: 0.12,hum: 58, wind: 9,  uv: 5 },
  { h: 11, temp: 16, cond: 'Sunny',        pal: 'sunny',  icon: 'sun',   rain: 0,   clouds: 0.1, hum: 54, wind: 10, uv: 6 },
  { h: 12, temp: 17, cond: 'Sunny',        pal: 'sunny',  icon: 'sun',   rain: 0,   clouds: 0.12,hum: 52, wind: 11, uv: 7 },
  { h: 13, temp: 16, cond: 'Clouding over',pal: 'cloudy', icon: 'cloud', rain: 0.1, clouds: 0.55,hum: 64, wind: 14, uv: 4 },
  { h: 14, temp: 14, cond: 'Clouding over',pal: 'cloudy', icon: 'cloud', rain: 0.2, clouds: 0.72,hum: 74, wind: 16, uv: 2 },
  { h: 15, temp: 14, cond: 'Heavy rain',   pal: 'rain',   icon: 'drop',  rain: 1.0, clouds: 0.95,hum: 93, wind: 22, uv: 1 },
  { h: 16, temp: 13, cond: 'Heavy rain',   pal: 'rain',   icon: 'drop',  rain: 0.85,clouds: 0.88,hum: 91, wind: 19, uv: 1 },
  { h: 17, temp: 12, cond: 'Clearing',     pal: 'spells', icon: 'sun',   rain: 0.15,clouds: 0.45,hum: 78, wind: 13, uv: 2 },
  { h: 18, temp: 11, cond: 'Bright spells',pal: 'spells', icon: 'sun',   rain: 0,   clouds: 0.3, hum: 72, wind: 10, uv: 1 },
  { h: 19, temp: 11, cond: 'Sunset 8:02 pm',pal:'sunset', icon: 'sun',   rain: 0,   clouds: 0.22,hum: 74, wind: 8,  uv: 0 },
  { h: 20, temp: 10, cond: 'Sunset 8:02 pm',pal:'sunset', icon: 'sun',   rain: 0,   clouds: 0.18,hum: 77, wind: 7,  uv: 0 },
  { h: 21, temp: 8,  cond: 'Clear night',  pal: 'night',  icon: 'moon',  rain: 0,   clouds: 0.1, hum: 80, wind: 6,  uv: 0 },
  { h: 22, temp: 9,  cond: 'Clear night',  pal: 'night',  icon: 'moon',  rain: 0,   clouds: 0.08,hum: 81, wind: 5,  uv: 0 },
  { h: 23, temp: 7,  cond: 'Clear night',  pal: 'night',  icon: 'moon',  rain: 0,   clouds: 0.1, hum: 83, wind: 5,  uv: 0 },
];

function lerpPalette(p1, p2, t) {
  return {
    dock: lerpColor(p1.dock, p2.dock, t),
    sky: p1.sky.map((c, i) => lerpColor(c, p2.sky[i], t)),
    farMtn: lerpColor(p1.farMtn, p2.farMtn, t),
    midMtn: lerpColor(p1.midMtn, p2.midMtn, t),
    tree: lerpColor(p1.tree, p2.tree, t),
    water: p1.water.map((c, i) => lerpColor(c, p2.water[i], t)),
    sun: lerpColor(p1.sun, p2.sun, t),
    glow: lerpColor(p1.glow, p2.glow, t),
    cabinWall: lerpColor(p1.cabinWall, p2.cabinWall, t),
    cabinRoof: lerpColor(p1.cabinRoof, p2.cabinRoof, t),
    windowLit: lerp(p1.windowLit, p2.windowLit, t),
  };
}

export function getWeatherBlendedState(hourFloat) {
  const wrapped = ((hourFloat % 24) + 24) % 24;
  const i0 = Math.floor(wrapped) % 24;
  const i1 = (i0 + 1) % 24;
  const f = wrapped - Math.floor(wrapped);
  const h0 = WEATHER_HOURS[i0];
  const h1 = WEATHER_HOURS[i1];
  const p0 = WEATHER_PALETTES[h0.pal];
  const p1 = WEATHER_PALETTES[h1.pal];
  return {
    hour: wrapped,
    nearest: WEATHER_HOURS[Math.round(wrapped) % 24],
    pal: lerpPalette(p0, p1, f),
    rain: lerp(h0.rain, h1.rain, f),
    clouds: lerp(h0.clouds, h1.clouds, f),
    isNight: lerp(h0.pal === 'night' ? 1 : 0, h1.pal === 'night' ? 1 : 0, f),
  };
}

// ==================== 1. GLEN ORRIN PIXEL WEATHER RENDERER ====================
export function renderWeatherScene(ctx, hourFloat, timeSec, opts = {}) {
  const buf = new PixelBuffer();
  const st = getWeatherBlendedState(hourFloat);
  const { pal, rain, clouds, isNight, hour } = st;
  const waterY = 78;
  const dockY = 113;

  // Celestial body position (matches original: left dawn/noon, right-center sunset, left moon)
  let bodyX = 28;
  let bodyY = 48;
  let bodyR = 11;
  if (isNight > 0.55) {
    bodyX = 64 + Math.sin(hour * 0.25) * 4;
    bodyY = 31;
    bodyR = 8.5;
  } else if (hour >= 17.5 && hour <= 20.6) {
    // Sunset low over right-center saddle
    const t = clamp((hour - 17.5) / 3, 0, 1);
    bodyX = lerp(94, 102, t);
    bodyY = lerp(52, 68, t);
    bodyR = 11;
  } else if (hour >= 9 && hour < 17.5) {
    const t = clamp((hour - 9) / 8.5, 0, 1);
    bodyX = lerp(52, 82, t);
    bodyY = 26 + Math.pow(t - 0.35, 2) * 26;
    bodyR = 9.5;
  } else {
    // Morning mist low sun on left
    const t = clamp((hour - 5) / 4, 0, 1);
    bodyX = lerp(22, 36, t);
    bodyY = lerp(54, 42, t);
    bodyR = 11;
  }

  // 1. Sky Bayer Dithered Gradient + Celestial Glow
  const flashGlow = opts.skyFlash || 0;
  for (let y = 0; y < waterY; y++) {
    const gy = y / waterY;
    for (let x = 0; x < W; x++) {
      let col = sampleDitherRamp(pal.sky, gy, x, y);
      // Soft radial celestial halo via Bayer dither
      const dist = Math.hypot(x - bodyX, y - bodyY);
      const haloR = bodyR * (rain > 0.4 ? 1.4 : 2.9);
      if (dist < haloR && rain < 0.7) {
        const gStrength = Math.pow(1 - dist / haloR, 1.8) * (1 - rain * 0.85) * 0.78;
        if (gStrength > bayerAt(x, y)) col = pal.glow;
      }
      if (flashGlow > 0.05) {
        const boost = flashGlow * (1 - gy * 0.45);
        if (boost > bayerAt(x, y)) col = [235, 245, 246];
      }
      buf.set(x, y, col);
    }
  }

  // 2. Twinkling Pixel Stars (night)
  if (isNight > 0.25) {
    for (const s of STARS) {
      const tw = 0.5 + 0.5 * Math.sin(timeSec * 2.4 + s.phase);
      const alpha = isNight * (s.bright ? 0.95 : 0.45 + tw * 0.45);
      if (alpha > 0.35) {
        const c = s.bright ? [246, 242, 222] : [168, 194, 224];
        buf.blend(s.x, s.y, c, alpha);
        if (s.bright && tw > 0.72) {
          buf.blend(s.x - 1, s.y, c, alpha * 0.45);
          buf.blend(s.x + 1, s.y, c, alpha * 0.45);
          buf.blend(s.x, s.y - 1, c, alpha * 0.45);
          buf.blend(s.x, s.y + 1, c, alpha * 0.45);
        }
      }
    }
  }

  // 3. Sun or Cratered Moon
  if (rain < 0.65) {
    buf.circle(bodyX, bodyY, bodyR, pal.sun, true);
    if (isNight > 0.5) {
      // Iconic pixel craters on full moon
      const crater = lerpColor(pal.sun, pal.farMtn, 0.38);
      buf.circle(bodyX - 3, bodyY - 2, 2.2, crater);
      buf.circle(bodyX + 3, bodyY + 1, 2.8, crater);
      buf.circle(bodyX - 1, bodyY + 4, 1.6, crater);
    }
  }

  // 4. Drifting Dithered Clouds
  if (clouds > 0.14) {
    const cloudCol = rain > 0.5 ? [88, 114, 120] : lerpColor(pal.glow, [252, 250, 244], 0.55);
    const cloudShadow = lerpColor(pal.sky[1], pal.farMtn, 0.4);
    const drift = timeSec * (rain > 0.4 ? 4.5 : 1.6);
    for (let c = 0; c < 4; c++) {
      const cx = ((c * 46 + drift * (0.7 + c * 0.15)) % (W + 44)) - 22;
      const cy = 18 + (c % 2) * 16 + c * 2;
      const rx = 18 + clouds * 18;
      const ry = 5 + clouds * 5;
      for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
        if (y < 0 || y >= waterY - 12) continue;
        for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
          if (x < 0 || x >= W) continue;
          const d = Math.pow((x - cx) / rx, 2) + Math.pow((y - cy) / ry, 2);
          const puff = Math.sin(x * 0.25 + c) * 0.18;
          if (d + puff < 0.85) {
            const density = (0.85 - (d + puff)) * clouds * 1.4;
            const col = y > cy + ry * 0.2 ? cloudShadow : cloudCol;
            if (density > bayerAt(x, y)) buf.set(x, y, col);
          }
        }
      }
    }
  }

  // 5. Jagged Lightning Bolt (during heavy rain flash)
  if (opts.lightningBolt > 0.05) {
    const boltCol = opts.invertFlash ? [22, 34, 42] : [250, 254, 255];
    const pts = [[74, 4], [69, 17], [77, 25], [68, 40], [74, 47], [64, 66]];
    for (let i = 0; i < pts.length - 1; i++) {
      buf.line(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], boltCol);
      buf.line(pts[i][0] + 1, pts[i][1], pts[i + 1][0] + 1, pts[i + 1][1], boltCol);
    }
    // Branch fork
    buf.line(68, 40, 58, 52, boltCol);
    buf.line(77, 25, 86, 36, boltCol);
  }

  // 6. Far & Mid Mountains with Bayer Shading & Morning Mist Veil
  const mtnLight = lerpColor(pal.farMtn, pal.glow, 0.42);
  for (let x = 0; x < W; x++) {
    const fy = Math.floor(FAR_MTN[x]);
    const slope = x > 0 ? FAR_MTN[x] - FAR_MTN[x - 1] : 0;
    for (let y = fy; y < waterY; y++) {
      const rel = (y - fy) / Math.max(1, waterY - fy);
      let col = slope < -0.15 && rel < 0.55 && rain < 0.5
        ? (0.65 > bayerAt(x, y) ? mtnLight : pal.farMtn)
        : pal.farMtn;
      // Soft valley mist band near mountain base
      if (y > waterY - 14 && isNight < 0.6) {
        const mistT = (y - (waterY - 14)) / 14 * (rain > 0.3 ? 0.35 : 0.48);
        if (mistT > bayerAt(x, y)) col = pal.glow;
      }
      buf.set(x, y, col);
    }

    const my = Math.floor(MID_MTN[x]);
    for (let y = my; y < waterY; y++) {
      const grad = (y - my) / Math.max(1, waterY - my);
      const col = grad > bayerAt(x, y) ? pal.tree : pal.midMtn;
      buf.set(x, y, col);
    }

    // Shoreline pine silhouettes
    const ty = Math.floor(waterY - TREES[x]);
    for (let y = ty; y < waterY; y++) {
      buf.set(x, y, pal.tree);
    }
  }

  // 7. Tiny Silhouetted Birds (morning mist / bright spells)
  if (isNight < 0.3 && rain < 0.3) {
    const birdCol = pal.tree;
    const flap = Math.sin(timeSec * 5.2) > 0 ? 1 : 0;
    const birds = [[56, 36], [64, 34], [71, 38], [80, 35]];
    for (let i = 0; i < birds.length; i++) {
      const bx = Math.round(birds[i][0] + Math.sin(timeSec * 0.7 + i) * 3);
      const by = Math.round(birds[i][1] + Math.cos(timeSec * 0.9 + i) * 1.2);
      const f = (i % 2 === 0 ? flap : 1 - flap);
      buf.set(bx, by, birdCol);
      buf.set(bx - 1, by - f, birdCol);
      buf.set(bx + 1, by - f, birdCol);
      buf.set(bx - 2, by - (f ? 1 : -1), birdCol);
      buf.set(bx + 2, by - (f ? 1 : -1), birdCol);
    }
  }

  // 8. Cozy Lakeside Cabin (x=108..126, y=67..78) + Rising Smoke
  const cx = 109;
  const cy = 70;
  // Chimney + animated curling pixel smoke
  buf.rect(cx + 2, cy - 5, 2, 5, pal.cabinRoof);
  for (let p = 0; p < 6; p++) {
    const age = (timeSec * 0.7 + p * 0.22) % 1.32;
    const sx = Math.round(cx + 3 + Math.sin(age * 4 + p) * 2.2 + age * 2.5);
    const sy = Math.round(cy - 6 - age * 11);
    const alpha = clamp(1 - age / 1.32, 0, 1) * 0.55;
    if (alpha > bayerAt(sx, sy)) buf.set(sx, sy, pal.glow);
  }
  // Pitched Roof (triangle left gable + extended right roof)
  for (let ry = 0; ry < 5; ry++) {
    const leftX = cx + 4 - ry;
    const rightX = cx + 16 + Math.floor(ry * 0.4);
    for (let rx = leftX; rx <= rightX; rx++) buf.set(rx, cy - 4 + ry, pal.cabinRoof);
  }
  // Front Gable Wall & Side Wall
  buf.rect(cx + 1, cy + 1, 7, 7, pal.cabinWall);
  buf.rect(cx + 8, cy + 1, 9, 7, lerpColor(pal.cabinWall, pal.midMtn, 0.38));
  // Windows (glowing warm gold in sunset / storm / night!)
  const winCol = pal.windowLit > 0.2
    ? lerpColor([45, 58, 76], [254, 228, 146], pal.windowLit)
    : [44, 62, 78];
  buf.rect(cx + 3, cy + 3, 2, 2, winCol);
  buf.rect(cx + 10, cy + 3, 2, 2, winCol);
  buf.rect(cx + 13, cy + 3, 2, 2, winCol);

  // 9. Living Lake Reflection (Water Zone y=78..113)
  for (let y = waterY; y < dockY; y++) {
    const wy = (y - waterY) / (dockY - waterY);
    const waveShift = Math.round(Math.sin(y * 0.55 + timeSec * (2.2 + rain * 2.5)) * (1.2 + wy * 2.2));
    const srcY = clamp(waterY - 1 - Math.floor((y - waterY) * 1.15), 2, waterY - 1);

    for (let x = 0; x < W; x++) {
      const baseWater = sampleDitherRamp(pal.water, wy, x, y);
      const refl = buf.get(x + waveShift, srcY);
      // Mix reflected sky/mountain/cabin into lake water via Bayer dither
      const mix = 0.52 * (1 - wy * 0.35);
      let col = lerpColor(baseWater, refl, mix);

      // Shimmering vertical sun/moon reflection pillar across water
      if (rain < 0.6) {
        const dx = Math.abs(x - bodyX + Math.sin(y * 0.65 - timeSec * 3.1) * (1.8 + wy * 3.2));
        const pillarW = (bodyR * 0.72) * (0.45 + wy * 0.85);
        const rippleGate = Math.sin(y * 1.45 - timeSec * 4.2 + Math.sin(x * 0.25)) > -0.22;
        if (dx < pillarW && rippleGate) {
          const sT = (1 - dx / pillarW) * (1 - rain * 0.85) * 0.92;
          if (sT > bayerAt(x, y)) col = pal.sun;
        }
      }

      // Warm window reflection shimmer under cabin
      if (pal.windowLit > 0.3 && x >= cx + 2 && x <= cx + 16 && y < waterY + 14) {
        const rGate = Math.sin(y * 1.8 - timeSec * 3.5) > 0.1;
        if (rGate && pal.windowLit * 0.65 > bayerAt(x, y)) col = [252, 222, 138];
      }

      buf.set(x, y, col);
    }
  }

  // 10. Tiny Bobbing Rowboat on Lake (x=54..66, y=91)
  const boatY = 91 + Math.round(Math.sin(timeSec * 1.8) * 0.6);
  const boatCol = lerpColor(pal.cabinWall, pal.tree, 0.35);
  buf.line(54, boatY, 64, boatY, boatCol);
  buf.line(55, boatY + 1, 63, boatY + 1, pal.tree);
  buf.line(56, boatY + 2, 62, boatY + 2, pal.water[2]);

  // 11. Heavy Rain Streaks & Expanding Lake Ripples (2–4 pm)
  if (rain > 0.12) {
    const dropCol = lerpColor(pal.glow, [224, 238, 238], 0.65);
    const activeDrops = Math.floor(RAINDROPS.length * clamp(rain, 0, 1));
    for (let i = 0; i < activeDrops; i++) {
      const r = RAINDROPS[i];
      const ry = (r.y + timeSec * r.speed * 58) % 112;
      const rx = ((r.x - ry * 0.28) % W + W) % W;
      buf.line(rx, ry, rx - r.len * 0.28, ry + r.len, dropCol);
    }

    // Concentric expanding oval ripples on water
    const activeRipples = Math.floor(RIPPLES.length * clamp(rain, 0, 1));
    for (let i = 0; i < activeRipples; i++) {
      const rp = RIPPLES[i];
      const p = (timeSec * 0.85 + rp.phase) % 1;
      const rx = 2 + p * 8.5;
      const ry = 0.8 + p * 2.8;
      const fade = 1 - p;
      const steps = 16;
      for (let s = 0; s < steps; s++) {
        const ang = (s / steps) * Math.PI * 2;
        const px = Math.round(rp.x + Math.cos(ang) * rx);
        const py = Math.round(rp.y + Math.sin(ang) * ry);
        if (fade * 0.85 > bayerAt(px, py)) buf.set(px, py, dropCol);
      }
    }
  }

  // 12. Dark Silhouette Marsh Reeds & Bottom Scrubber Dock
  for (let x = 0; x < W; x++) {
    const reedTop = Math.floor(dockY - REEDS[x]);
    for (let y = reedTop; y < dockY; y++) {
      buf.set(x, y, pal.dock);
    }
    // Cattail heads on a few tall left reeds
    if ((x === 9 || x === 16 || x === 24) && reedTop < dockY - 12) {
      buf.rect(x, reedTop + 2, 2, 4, pal.dock);
    }
    // Smooth dark dock foundation below y=113
    for (let y = dockY; y < H; y++) {
      const ditherEdge = (y - dockY) < 4 && (y - dockY) / 4 < bayerAt(x, y);
      if (!ditherEdge) buf.set(x, y, pal.dock);
    }
  }

  ctx.putImageData(buf.img, 0, 0);
}

// ==================== 2. VARIATION A — OCEAN TIDE (BIG SUR) ====================
export const TIDE_HOURS = Array.from({ length: 24 }, (_, h) => {
  const tide = 1.25 + 0.85 * Math.sin(((h - 3.5) / 12.4) * Math.PI * 2);
  const rounded = Number(tide.toFixed(1));
  const isNight = h < 6 || h >= 20;
  const cond = rounded >= 1.8 ? 'High tide' : rounded <= 0.7 ? 'Low tide' : (Math.cos(((h - 3.5) / 12.4) * Math.PI * 2) > 0 ? 'Rising tide' : 'Ebbing tide');
  const icon = isNight ? 'moon' : (rounded >= 1.7 ? 'wave' : 'sun');
  return {
    h,
    val: rounded,
    display: `${rounded.toFixed(1)}m`,
    cond,
    icon,
    sub: `Swell ${(0.9 + rounded * 0.45).toFixed(1)}m · Period ${Math.round(9 + rounded * 2)}s`,
    pal: isNight ? 'night' : (h >= 17 && h < 20 ? 'sunset' : (h < 9 ? 'mist' : 'sunny')),
  };
});

export function renderTideScene(ctx, hourFloat, timeSec) {
  const buf = new PixelBuffer();
  const wrapped = ((hourFloat % 24) + 24) % 24;
  const i0 = Math.floor(wrapped) % 24;
  const i1 = (i0 + 1) % 24;
  const f = wrapped - Math.floor(wrapped);
  const t0 = TIDE_HOURS[i0], t1 = TIDE_HOURS[i1];
  const tideVal = lerp(t0.val, t1.val, f);
  const pal = lerpPalette(WEATHER_PALETTES[t0.pal], WEATHER_PALETTES[t1.pal], f);
  const isNight = lerp(t0.pal === 'night' ? 1 : 0, t1.pal === 'night' ? 1 : 0, f);
  const dockY = 113;

  // Dynamic ocean water level rises and falls smoothly with tideVal (0.4m -> y=94, 2.1m -> y=73)
  const seaBaseY = Math.round(lerp(95, 73, clamp((tideVal - 0.35) / 1.8, 0, 1)));

  // Sky
  for (let y = 0; y < seaBaseY + 4; y++) {
    const gy = y / 92;
    for (let x = 0; x < W; x++) buf.set(x, y, sampleDitherRamp(pal.sky, gy, x, y));
  }

  // Stars at night
  if (isNight > 0.3) {
    for (const s of STARS) {
      const tw = 0.5 + 0.5 * Math.sin(timeSec * 2.2 + s.phase);
      if (tw * isNight > 0.38) buf.set(s.x, s.y, [242, 238, 218]);
    }
  }

  // Sun or Moon (positioned cleanly clear of top-left HUD text)
  const orbX = isNight > 0.5 ? 62 : lerp(48, 92, clamp((wrapped - 6) / 13, 0, 1));
  const orbY = isNight > 0.5 ? 30 : 28 + Math.pow((wrapped - 12.5) / 7, 2) * 26;
  buf.circle(orbX, orbY, 9, pal.sun, true);

  // Rotating Golden Lighthouse Beam (glows brightly at dusk & night!)
  const beamPower = clamp(isNight + (t0.pal === 'sunset' ? 0.5 : 0.15), 0.18, 1);
  const lx = 119, ly = 45;
  const beamAngle = Math.sin(timeSec * 1.15) * 0.24 - 0.08;
  const sweepDir = Math.cos(timeSec * 1.15) >= 0 ? -1 : -1;
  const sweepWidth = 0.22 + 0.12 * Math.abs(Math.cos(timeSec * 1.15));
  for (let y = 20; y < 74; y++) {
    for (let x = 8; x < lx; x++) {
      const dx = lx - x;
      const dy = y - ly;
      const ang = Math.atan2(dy, dx);
      const diff = Math.abs(ang - beamAngle);
      if (diff < sweepWidth) {
        const falloff = (1 - diff / sweepWidth) * (1 - dx / 128) * beamPower * 0.78;
        if (falloff > bayerAt(x, y)) buf.set(x, y, [255, 240, 174]);
      }
    }
  }

  // Coastal Headland Cliff on Right (x=88..160)
  for (let x = 84; x < W; x++) {
    const t = clamp((x - 84) / 36, 0, 1);
    const cliffY = Math.round(lerp(98, 67, Math.pow(t, 0.72)) + Math.sin(x * 0.32) * 1.5);
    for (let y = cliffY; y < dockY; y++) {
      const shade = (x < 104 || y > cliffY + 14) ? pal.tree : pal.midMtn;
      buf.set(x, y, shade);
    }
  }

  // Striped Pixel Lighthouse (x=115..124, y=42..68)
  for (let y = 48; y < 69; y++) {
    const halfW = 3 + Math.floor((y - 48) / 9);
    const stripe = Math.floor((y - 48) / 4) % 2 === 0;
    const col = stripe ? [246, 242, 232] : [206, 74, 62];
    for (let x = lx - halfW; x <= lx + halfW; x++) {
      buf.set(x, y, x > lx + 1 ? lerpColor(col, pal.tree, 0.35) : col);
    }
  }
  buf.rect(lx - 4, 46, 9, 2, pal.tree);
  buf.rect(lx - 2, 42, 5, 4, [255, 242, 176]); // lantern room
  buf.rect(lx - 3, 40, 7, 2, [196, 66, 56]);  // cupola cap

  // Animated Pixel Ocean Swells & Frothy Whitecaps
  for (let y = seaBaseY - 4; y < dockY; y++) {
    for (let x = 0; x < W; x++) {
      const waveOffset =
        Math.sin(x * 0.11 - timeSec * 2.6) * (1.8 + tideVal * 0.7) +
        Math.cos(x * 0.24 + timeSec * 1.9) * 1.1;
      const surfaceY = seaBaseY + waveOffset;
      if (y < surfaceY) continue;
      const depth = clamp((y - surfaceY) / Math.max(8, dockY - surfaceY), 0, 1);
      let col = sampleDitherRamp(pal.water, depth, x, y);
      // Whitecap crest along top 2px
      if (y - surfaceY < 2.2) {
        const foam = (1 - (y - surfaceY) / 2.2) * 0.9;
        if (foam > bayerAt(x, y)) col = pal.sun;
      } else if (Math.sin(x * 0.18 + y * 0.9 - timeSec * 3.4) > 0.82 && depth < 0.65) {
        col = lerpColor(col, pal.glow, 0.55);
      }
      buf.set(x, y, col);
    }
  }

  // Dark foreground rocky reef & dock
  for (let x = 0; x < W; x++) {
    const rock = Math.round(Math.pow(clamp(1 - x / 38, 0, 1), 1.6) * 16 + Math.sin(x * 0.4) * 1.4);
    for (let y = dockY - Math.max(0, rock); y < H; y++) buf.set(x, y, pal.dock);
  }

  ctx.putImageData(buf.img, 0, 0);
}

// ==================== 3. VARIATION B — SERVER PULSE (us-east-1) ====================
const SERVER_LOADS = [24, 21, 19, 18, 20, 26, 38, 52, 66, 74, 81, 86, 79, 88, 94, 91, 83, 76, 68, 59, 48, 39, 32, 27];
export const SERVER_HOURS = SERVER_LOADS.map((load, h) => {
  const cond = load >= 88 ? 'Auto-scale burst' : load >= 65 ? 'High throughput' : load >= 35 ? 'Nominal load' : 'Idle standby';
  const icon = load >= 88 ? 'flame' : load >= 65 ? 'bolt' : 'shield';
  const nodes = load >= 88 ? 12 : load >= 65 ? 8 : 4;
  return {
    h,
    val: load,
    display: `${load}%`,
    cond,
    icon,
    sub: `${Math.round(load * 4.8)} req/s · ${nodes} GPUs`,
    pal: load >= 88 ? 'hot' : load >= 65 ? 'warm' : 'cool',
  };
});

const SERVER_PALS = {
  cool: {
    mat: '#cde2dc',
    bar: '#3ea38a',
    dock: [16, 32, 34],
    sky: [[16, 48, 54], [28, 78, 82], [58, 124, 118], [134, 186, 174]],
    chassis: [32, 56, 60],
    chassisLit: [62, 102, 104],
    led: [108, 244, 186],
    accent: [188, 248, 224],
  },
  warm: {
    mat: '#f2dcb8',
    bar: '#e0913d',
    dock: [38, 28, 24],
    sky: [[88, 52, 34], [146, 86, 44], [212, 146, 68], [248, 216, 144]],
    chassis: [54, 40, 34],
    chassisLit: [98, 70, 52],
    led: [255, 206, 98],
    accent: [255, 240, 188],
  },
  hot: {
    mat: '#f0c2ba',
    bar: '#e0534f',
    dock: [42, 20, 26],
    sky: [[102, 28, 38], [164, 48, 52], [224, 96, 76], [252, 178, 134]],
    chassis: [52, 26, 34],
    chassisLit: [96, 46, 54],
    led: [255, 116, 98],
    accent: [255, 224, 192],
  },
};

function lerpServerPal(a, b, t) {
  return {
    dock: lerpColor(a.dock, b.dock, t),
    sky: a.sky.map((c, i) => lerpColor(c, b.sky[i], t)),
    chassis: lerpColor(a.chassis, b.chassis, t),
    chassisLit: lerpColor(a.chassisLit, b.chassisLit, t),
    led: lerpColor(a.led, b.led, t),
    accent: lerpColor(a.accent, b.accent, t),
  };
}

export function renderServerScene(ctx, hourFloat, timeSec) {
  const buf = new PixelBuffer();
  const wrapped = ((hourFloat % 24) + 24) % 24;
  const i0 = Math.floor(wrapped) % 24;
  const i1 = (i0 + 1) % 24;
  const f = wrapped - Math.floor(wrapped);
  const s0 = SERVER_HOURS[i0], s1 = SERVER_HOURS[i1];
  const load = lerp(s0.val, s1.val, f);
  const pal = lerpServerPal(SERVER_PALS[s0.pal], SERVER_PALS[s1.pal], f);
  const dockY = 113;

  // Dithered thermal backdrop sky
  for (let y = 0; y < dockY; y++) {
    const gy = y / dockY;
    for (let x = 0; x < W; x++) {
      let col = sampleDitherRamp(pal.sky, gy, x, y);
      // Radial heat halo behind central monolith
      const d = Math.hypot(x - 80, y - 66);
      const r = 34 + (load / 100) * 32;
      if (d < r) {
        const g = Math.pow(1 - d / r, 1.8) * 0.6;
        if (g > bayerAt(x, y)) col = pal.accent;
      }
      buf.set(x, y, col);
    }
  }

  // Horizon floor grid perspective
  const floorY = 92;
  for (let y = floorY; y < dockY; y++) {
    const fy = (y - floorY) / (dockY - floorY);
    for (let x = 0; x < W; x++) {
      let col = lerpColor(pal.chassis, pal.dock, fy * 0.8);
      if ((y - floorY) % 5 === 0 || Math.abs((x - 80) / (1 + fy * 1.4)) % 14 < 1) {
        col = lerpColor(col, pal.led, 0.22);
      }
      buf.set(x, y, col);
    }
  }

  // 3 Isometric Pixel Server Monoliths (center primary + 2 flanking auto-scale pods)
  const pods = [
    { x: 34, y: 58, w: 22, h: 42, active: load > 45 },
    { x: 64, y: 42, w: 32, h: 58, active: true },
    { x: 104, y: 58, w: 22, h: 42, active: load > 72 },
  ];

  for (const pod of pods) {
    // Rising thermal steam / packet sparks above active racks
    if (pod.active) {
      const sparkCount = Math.floor(4 + (load / 100) * 10);
      for (let k = 0; k < sparkCount; k++) {
        const age = (timeSec * (0.7 + load / 90) + k * 0.17) % 1;
        const px = Math.round(pod.x + 3 + hash1(k * 9.3 + pod.x) * (pod.w - 6));
        const py = Math.round(pod.y - 2 - age * (14 + load * 0.25));
        if ((1 - age) > bayerAt(px, py)) buf.set(px, py, pal.accent);
      }
    }

    // Tower chassis
    buf.rect(pod.x, pod.y, pod.w, pod.h, pal.chassis);
    buf.rect(pod.x, pod.y, 4, pod.h, pal.chassisLit);
    buf.rect(pod.x, pod.y, pod.w, 2, pal.chassisLit);

    // Server blade slots & animated LEDs
    const rows = Math.floor((pod.h - 8) / 5);
    for (let r = 0; r < rows; r++) {
      const ry = pod.y + 5 + r * 5;
      buf.rect(pod.x + 4, ry, pod.w - 8, 2, pal.dock);
      if (pod.active) {
        const pulse = Math.sin(timeSec * (3 + load / 16) + r * 1.7 + pod.x) > -0.2;
        const barLen = Math.max(2, Math.round(((load / 100) * (pod.w - 11)) * (0.7 + 0.3 * Math.sin(timeSec * 4 + r))));
        if (pulse) {
          buf.rect(pod.x + 5, ry, barLen, 1, pal.led);
          buf.set(pod.x + pod.w - 6, ry, pal.accent);
        }
      }
    }
  }

  // Bottom dock
  for (let y = dockY; y < H; y++) {
    for (let x = 0; x < W; x++) buf.set(x, y, pal.dock);
  }

  ctx.putImageData(buf.img, 0, 0);
}

// ==================== 4. VARIATION C — FOCUS ORBIT (STUDIO FLOW) ====================
const FOCUS_SCORES = [18, 14, 12, 12, 16, 28, 48, 72, 88, 94, 92, 86, 68, 56, 62, 74, 80, 72, 64, 78, 84, 68, 44, 28];
export const FOCUS_HOURS = FOCUS_SCORES.map((score, h) => {
  const isNight = h < 6 || h >= 20;
  const cond = score >= 85 ? 'Deep flow' : score >= 65 ? 'Steady craft' : score >= 40 ? 'Light sync' : 'Rest & recharge';
  const icon = isNight ? 'moon' : (score >= 85 ? 'spark' : (h >= 12 && h <= 15 ? 'cup' : 'lamp'));
  return {
    h,
    val: score,
    display: `${score}`,
    cond,
    icon,
    sub: score >= 85 ? 'No meetings · 90m block' : score >= 60 ? 'Async reviews · Low noise' : 'Recovery window',
    pal: isNight ? 'night' : (h >= 17 && h < 20 ? 'sunset' : (h < 9 ? 'mist' : 'sunny')),
  };
});

export function renderFocusScene(ctx, hourFloat, timeSec) {
  const buf = new PixelBuffer();
  const wrapped = ((hourFloat % 24) + 24) % 24;
  const i0 = Math.floor(wrapped) % 24;
  const i1 = (i0 + 1) % 24;
  const f = wrapped - Math.floor(wrapped);
  const f0 = FOCUS_HOURS[i0], f1 = FOCUS_HOURS[i1];
  const score = lerp(f0.val, f1.val, f);
  const pal = lerpPalette(WEATHER_PALETTES[f0.pal], WEATHER_PALETTES[f1.pal], f);
  const isNight = lerp(f0.pal === 'night' ? 1 : 0, f1.pal === 'night' ? 1 : 0, f);
  const lampOn = clamp(isNight + (f0.pal === 'sunset' ? 0.65 : 0) + (wrapped < 7 ? 0.5 : 0), 0, 1);
  const dockY = 113;

  // Tall loft window sky outside (x=14..146, y=10..86)
  for (let y = 0; y < 90; y++) {
    const gy = y / 90;
    for (let x = 0; x < W; x++) buf.set(x, y, sampleDitherRamp(pal.sky, gy, x, y));
  }

  // Stars / Sun / Moon outside loft window (clear of top-left HUD)
  if (isNight > 0.35) {
    for (const s of STARS.slice(0, 26)) {
      if (0.5 + 0.5 * Math.sin(timeSec * 2 + s.phase) > 0.4) buf.set(s.x, s.y, [246, 240, 220]);
    }
    buf.circle(64, 28, 7.5, pal.sun, true);
  } else {
    const sx = lerp(58, 118, clamp((wrapped - 6) / 13, 0, 1));
    const sy = 26 + Math.pow((wrapped - 12.5) / 7, 2) * 22;
    buf.circle(sx, sy, 8.5, pal.sun, true);
  }

  // Distant Pixel City Skyline outside window
  const bldgs = [
    [12, 62, 16], [28, 54, 18], [46, 66, 14], [60, 48, 20],
    [80, 58, 16], [96, 44, 22], [118, 56, 18], [136, 62, 20],
  ];
  for (const [bx, by, bw] of bldgs) {
    buf.rect(bx, by, bw, 88 - by, pal.farMtn);
    buf.rect(bx, by, 2, 88 - by, pal.midMtn);
    if (isNight > 0.35 || lampOn > 0.5) {
      for (let wy = by + 4; wy < 82; wy += 5) {
        for (let wx = bx + 3; wx < bx + bw - 3; wx += 4) {
          if (hash1(wx * 3.1 + wy * 7.7) > 0.45) {
            buf.rect(wx, wy, 2, 2, [252, 226, 148]);
          }
        }
      }
    }
  }

  // Loft window mullions
  const wallCol = lerpColor(pal.dock, pal.tree, 0.45);
  buf.rect(0, 0, 14, dockY, wallCol);
  buf.rect(146, 0, 14, dockY, wallCol);
  buf.rect(79, 0, 2, 86, wallCol);
  buf.rect(14, 46, 132, 2, wallCol);

  // Desk Surface (y=85..113)
  const deskTop = lerpColor(pal.midMtn, [118, 86, 68], 0.48);
  const deskFront = lerpColor(pal.dock, [56, 42, 38], 0.5);
  for (let y = 85; y < dockY; y++) {
    for (let x = 0; x < W; x++) {
      let col = y < 96 ? deskTop : deskFront;
      // Warm cone of desk lamp light on desk surface
      if (lampOn > 0.15 && y < 104) {
        const d = Math.hypot((x - 114) * 0.75, y - 92);
        if (d < 34) {
          const glow = (1 - d / 34) * lampOn * 0.72;
          if (glow > bayerAt(x, y)) col = [252, 224, 152];
        }
      }
      buf.set(x, y, col);
    }
  }

  // Minimalist Studio Display on Desk (x=54..102, y=64..92)
  buf.rect(75, 88, 6, 5, wallCol);
  buf.rect(68, 92, 20, 2, wallCol);
  buf.rect(54, 62, 48, 27, [24, 28, 38]);
  buf.rect(56, 64, 44, 23, [34, 44, 62]);
  // Live Focus Waveform inside monitor
  const waveCol = score >= 80 ? [126, 236, 186] : [142, 198, 246];
  for (let x = 59; x < 97; x++) {
    const amp = 2 + (score / 100) * 6.5;
    const wy = Math.round(75 + Math.sin(x * 0.34 - timeSec * 4.2) * amp * Math.sin(((x - 59) / 38) * Math.PI));
    buf.set(x, wy, waveCol);
    buf.set(x, wy + 1, lerpColor(waveCol, [34, 44, 62], 0.5));
  }

  // Steaming Coffee Mug (x=32..41, y=82..91)
  buf.rect(32, 83, 8, 8, [244, 236, 222]);
  buf.rect(40, 85, 2, 4, [244, 236, 222]);
  for (let p = 0; p < 5; p++) {
    const age = (timeSec * 0.85 + p * 0.24) % 1.2;
    const sx = Math.round(36 + Math.sin(age * 5 + p) * 2);
    const sy = Math.round(81 - age * 11);
    if ((1 - age / 1.2) * 0.7 > bayerAt(sx, sy)) buf.set(sx, sy, [248, 244, 234]);
  }

  // Architect Desk Lamp on Right (x=114..132, y=60..92)
  buf.rect(120, 90, 12, 3, wallCol);
  buf.line(126, 90, 130, 74, wallCol);
  buf.line(130, 74, 118, 66, wallCol);
  buf.rect(111, 65, 11, 5, lerpColor(wallCol, [220, 188, 136], 0.35));
  if (lampOn > 0.15) {
    buf.rect(112, 70, 9, 2, [255, 240, 174]);
  }

  // Bottom dock
  for (let y = dockY; y < H; y++) {
    for (let x = 0; x < W; x++) buf.set(x, y, pal.dock);
  }

  ctx.putImageData(buf.img, 0, 0);
}

// ==================== Crisp Pixel Bitmap Glyphs & Contextual Scrubber Icons ====================
// Authentic 5x7 thick pixel font matching the original cream outlined numerals
const PIXEL_FONT = {
  '0': ['01110', '11011', '11011', '11011', '11011', '11011', '01110'],
  '1': ['00110', '01110', '00110', '00110', '00110', '00110', '11111'],
  '2': ['01110', '11011', '00011', '00110', '01100', '11000', '11111'],
  '3': ['11110', '00011', '00011', '01110', '00011', '00011', '11110'],
  '4': ['00110', '01110', '11010', '11010', '11111', '00010', '00010'],
  '5': ['11111', '11000', '11110', '00011', '00011', '11011', '01110'],
  '6': ['01110', '11000', '11110', '11011', '11011', '11011', '01110'],
  '7': ['11111', '11011', '00011', '00110', '00110', '01100', '01100'],
  '8': ['01110', '11011', '11011', '01110', '11011', '11011', '01110'],
  '9': ['01110', '11011', '11011', '01111', '00011', '00110', '01100'],
  '°': ['0110', '1001', '1001', '0110'],
  '.': ['00', '00', '00', '00', '00', '11', '11'],
  'm': ['00000', '00000', '11010', '11111', '10101', '10101', '10101'],
  '%': ['11001', '11010', '00100', '01000', '10011', '00011', '00000'],
};

export function buildPixelGlyphSvg(ch, scale = 5) {
  const rows = PIXEL_FONT[ch] || PIXEL_FONT['0'];
  const cols = rows[0].length;
  const rCount = rows.length;
  const pad = 1;
  const vw = (cols + pad * 2) * scale;
  const vh = (rCount + pad * 2) * scale;
  const outlineRects = [];
  const fillRects = [];

  for (let r = 0; r < rCount; r++) {
    for (let c = 0; c < cols; c++) {
      if (rows[r][c] !== '1') continue;
      const x = (c + pad) * scale;
      const y = (r + pad) * scale;
      // Crisp 1-pixel dark border around glyph (matches original!)
      outlineRects.push(`<rect x="${x - scale * 0.45}" y="${y - scale * 0.45}" width="${scale * 1.9}" height="${scale * 1.9}" fill="#1b2131"/>`);
      fillRects.push(`<rect x="${x}" y="${y}" width="${scale}" height="${scale}" fill="#f8f2df"/>`);
    }
  }
  return `<svg width="${vw}" height="${vh}" viewBox="0 0 ${vw} ${vh}" aria-hidden="true">${outlineRects.join('')}${fillRects.join('')}</svg>`;
}

// Contextual pixel thumb icons (Sun, Cloud, Raindrop, Crescent Moon, Wave, Flame, Bolt, Shield, Spark, Cup, Lamp)
const THUMB_SPRITES = {
  sun: [
    '..1111..',
    '.111111.',
    '11111111',
    '11111111',
    '11111111',
    '11111111',
    '.111111.',
    '..1111..',
  ],
  cloud: [
    '........',
    '...111..',
    '..11111.',
    '.1111111',
    '11111111',
    '11111111',
    '.111111.',
    '........',
  ],
  drop: [
    '...11...',
    '...11...',
    '..1111..',
    '.111111.',
    '11111111',
    '11111111',
    '.111111.',
    '..1111..',
  ],
  moon: [
    '...111..',
    '..111...',
    '.111....',
    '.111....',
    '.111....',
    '.1111..1',
    '..11111.',
    '...111..',
  ],
  wave: [
    '........',
    '..111...',
    '.11111..',
    '11..111.',
    '11...111',
    '11111111',
    '.111111.',
    '........',
  ],
  flame: [
    '...11...',
    '..111...',
    '..1111..',
    '.111111.',
    '11100111',
    '11100111',
    '.111111.',
    '..1111..',
  ],
  bolt: [
    '....11..',
    '...11...',
    '..111...',
    '.111111.',
    '...111..',
    '..11....',
    '.11.....',
    '........',
  ],
  shield: [
    '.111111.',
    '11111111',
    '11100111',
    '11100111',
    '11111111',
    '.111111.',
    '..1111..',
    '...11...',
  ],
  spark: [
    '...11...',
    '...11...',
    '..1111..',
    '11111111',
    '11111111',
    '..1111..',
    '...11...',
    '...11...',
  ],
  cup: [
    '..1..1..',
    '........',
    '.11111..',
    '.1111111',
    '.11111.1',
    '.1111111',
    '..1111..',
    '........',
  ],
  lamp: [
    '..1111..',
    '.111111.',
    '11111111',
    '...11...',
    '...11...',
    '...11...',
    '.111111.',
    '........',
  ],
};

export function buildThumbIconSvg(name) {
  const rows = THUMB_SPRITES[name] || THUMB_SPRITES.sun;
  const rects = [];
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 8; x++) {
      if (rows[y][x] === '1') rects.push(`<rect x="${x * 2 + 2}" y="${y * 2 + 2}" width="2" height="2" fill="#faf3df"/>`);
    }
  }
  return `<svg viewBox="0 0 20 20" aria-hidden="true">${rects.join('')}</svg>`;
}

export function formatHourLabel(h) {
  const hr = ((Math.round(h) % 24) + 24) % 24;
  if (hr === 0) return '12 am';
  if (hr === 12) return 'Noon';
  return hr < 12 ? `${hr} am` : `${hr - 12} pm`;
}

export function getVarBarColor(type, hourIdx) {
  if (type === 'tide') return WEATHER_PALETTES[TIDE_HOURS[hourIdx].pal].bar;
  if (type === 'server') return SERVER_PALS[SERVER_HOURS[hourIdx].pal].bar;
  return WEATHER_PALETTES[FOCUS_HOURS[hourIdx].pal].bar;
}

export function getVarMatColor(type, hourIdx) {
  if (type === 'tide') return WEATHER_PALETTES[TIDE_HOURS[hourIdx].pal].mat;
  if (type === 'server') return SERVER_PALS[SERVER_HOURS[hourIdx].pal].mat;
  return WEATHER_PALETTES[FOCUS_HOURS[hourIdx].pal].mat;
}
