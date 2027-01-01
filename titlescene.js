// The moving background of the main menu. Every frame depends only on the clock.
const titleSunCycle = 9000;
const titleSunStops = [53, 117, 175];
const titleSunHeat = [
  '#5e0a41', '#7c0d37', '#b52439', '#f94638',
  '#fa8c30', '#fed33c', '#fff0cd'
];
const titleSunAsh = ['#7c0d37', '#5e0a41', '#37096e', '#200650'];
const titleSunLoops = [
  [27, 74, 320, -17, 281, 35, 8100, 1300],
  [48, 96, 304, 21, 308, 81, 11300, 6400],
  [160, 201, 292, 174, 277, 218, 9300, 3900],
  [183, 219, 271, 207, 343, 243, 13600, 9800]
];

const titleSunClamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const titleSunSmooth = t => t * t * (3 - 2 * t);
const titleSunMix = (a, b, t) => a + (b - a) * t;
const titleSunEdge = y => 468 - Math.sqrt(121 * 121 - (y - 118) ** 2);
const titleSunHash = n => {
  n = Math.imul(n ^ (n >>> 16), 0x45d9f3b);
  n = Math.imul(n ^ (n >>> 16), 0x45d9f3b);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
};

const titleFlare = now => {
  if (now <= 0) return 0;
  const age = now % titleSunCycle;
  if (age < 180) return titleSunSmooth(age / 180);
  if (age < 500) return 1;
  return 1 - titleSunSmooth(titleSunClamp((age - 500) / 2600, 0, 1));
};

let titleSunCache;

const titleSunNoise = (spacing, seed) => {
  const field = new Uint8Array(4096);
  const mask = 64 / spacing - 1;
  for (let y = 0; y < 64; y++) {
    const row = (y / spacing) | 0;
    const fy = titleSunSmooth((y % spacing) / spacing);
    for (let x = 0; x < 64; x++) {
      const col = (x / spacing) | 0;
      const fx = titleSunSmooth((x % spacing) / spacing);
      const a = seed + row * 64;
      const b = seed + ((row + 1) & mask) * 64;
      const next = (col + 1) & mask;
      field[y * 64 + x] = 255 * titleSunMix(
        titleSunMix(titleSunHash(a + col), titleSunHash(a + next), fx),
        titleSunMix(titleSunHash(b + col), titleSunHash(b + next), fx),
        fy
      );
    }
  }
  return field;
};

const titleSunInit = () => {
  const canvas = document.createElement('canvas');
  canvas.width = 71;
  canvas.height = 235;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(titlePlate, -347, 0);
  const image = ctx.getImageData(0, 0, 71, 235);
  const data = image.data;
  const pixels = new Uint32Array(data.buffer);
  const palette = new Uint32Array(titleSunHeat.length);
  const rgb = titleSunHeat.map(color => parseInt(color.slice(1), 16));
  const indices = new Uint8Array(pixels.length);
  const edges = new Int16Array(235);
  const rim = new Int16Array(235);
  const drift = new Float32Array(235);
  const depth = new Uint8Array(pixels.length);

  // Pack colors in the same byte order as ImageData.
  const bytes = new Uint8Array(palette.buffer);
  for (let i = 0; i < rgb.length; i++) {
    bytes[i * 4] = rgb[i] >> 16;
    bytes[i * 4 + 1] = (rgb[i] >> 8) & 255;
    bytes[i * 4 + 2] = rgb[i] & 255;
    bytes[i * 4 + 3] = 255;
  }

  for (let y = 0; y < 235; y++) {
    const edge = titleSunEdge(y) - 347;
    edges[y] = Math.min(71, Math.ceil(edge));
    rim[y] = Math.min(71, Math.ceil(edge + 2.6 / Math.max(0.65, (121 - edge) / 121)));
    drift[y] = (121 - edge) / 121;
    for (let x = edges[y]; x < 71; x++) {
      const i = y * 71 + x;
      const dx = x - 121;
      const dy = y - 118;
      depth[i] = Math.sqrt(Math.max(0, 121 * 121 - dx * dx - dy * dy));
      let best = Infinity;
      for (let k = 0; k < rgb.length; k++) {
        const color = rgb[k];
        const dr = data[i * 4] - (color >> 16);
        const dg = data[i * 4 + 1] - ((color >> 8) & 255);
        const db = data[i * 4 + 2] - (color & 255);
        const distance = dr * dr + dg * dg + db * db;
        if (distance < best) {
          best = distance;
          indices[i] = k;
        }
      }
    }
  }
  pixels.fill(0);
  ctx.clearRect(0, 0, 71, 235);
  return {
    canvas, ctx, image, pixels, palette, indices, edges, rim, drift, depth,
    swell: titleSunNoise(16, 913),
    churn: titleSunNoise(8, 2171),
    grain: titleSunNoise(4, 5783),
    step: -1
  };
};

const titleSunSurface = (s, step) => {
  if (s.step === step) return;
  s.step = step;
  const { pixels, palette, indices, edges, rim, drift, depth, swell, churn, grain } = s;
  const turn = Math.sin(step * 0.007) * 13 + Math.sin(step * 0.017) * 5;
  const slide = Math.floor(step / 2);
  for (let y = 0; y < 235; y++) {
    const row = y * 71;
    const a = ((y + slide) & 63) << 6;
    const b = ((y - step) & 63) << 6;
    const c = ((y + (step >> 2)) & 63) << 6;
    const edge = edges[y];
    const rimWave = churn[b + ((y * 2 + slide) & 63)];
    const rimEnd = Math.min(71, Math.max(edge + 1, rim[y] + (rimWave > 180) - (rimWave < 85)));
    for (let x = edge; x < rimEnd; x++) {
      pixels[row + x] = palette[x === edge && rimWave > 155 ? 6 : 5];
    }
    for (let x = rimEnd; x < 71; x++) {
      const i = row + x;
      const streak = x + (y >> 1);
      const n = swell[a + ((streak - slide) & 63)];
      const m = churn[b + ((streak + step) & 63)];
      const k = grain[c + ((streak - step + (n >> 5)) & 63)];
      const sy = titleSunClamp(y + ((n - 128) >> 5) + ((m - 128) >> 6), 0, 234);
      // Pull samples inward and compress the drift close to the limb.
      const sx = x + ((turn * depth[i] / 121 + (m - 128) / 18 + (k - 128) / 48) * drift[y] | 0);
      // Samples past the edge of the picture fold back into it.
      const sample = Math.max(rim[sy], sx > 70 ? 140 - sx : sx);
      let heat = indices[sy * 71 + sample];
      const boil = n + m + (k >> 1);
      if (boil > 483) heat += boil > 540 ? 3 : 2;
      else if (boil < 235) heat--;
      pixels[i] = palette[titleSunClamp(heat, 0, 6)];
    }
  }
  s.ctx.putImageData(s.image, 0, 0);
};

// The painted flares leave the plate and come back as moving plasma.
const titleSunFlares = () => {
  const back = document.createElement('canvas');
  back.width = 418;
  back.height = 235;
  const ctx = back.getContext('2d');
  ctx.drawImage(titlePlate, 0, 0);
  const image = ctx.getImageData(0, 0, 418, 235);
  const list = [];
  for (let y = 0; y < 235; y++) {
    for (let x = 262; x < 418; x++) {
      const i = (y * 418 + x) * 4;
      const [r, green, b] = image.data.subarray(i, i + 3);
      const far = 121 - Math.hypot(x - 468, y - 118);
      if (far > -1 || r < 90 || r < b * 1.6) continue;
      list.push({ x, y, far: -far, heat: green > 180 ? 5 : green > 110 ? 4 : r > 200 ? 3 : r > 150 ? 2 : 1 });
      image.data.set([6, 3, 43], i);
    }
  }
  ctx.putImageData(image, 0, 0);
  return { back, list };
};

const titleSunPlasma = (g, list, step) => {
  for (const { x, y, far, heat } of list) {
    // Each group of loops sinks toward the rim and rises again.
    const breath = 0.9 + 0.1 * Math.sin(step * 0.05 + (y > 118 ? 2.4 : 0));
    const sway = Math.min(2.4, far / 16);
    const out = far * breath + sway * Math.sin(step * 0.16 + y * 0.09);
    const scale = (121 + out) / (121 + far);
    const px = Math.round(468 + (x - 468) * scale);
    const py = Math.round(118 + (y - 118) * scale + sway * Math.sin(step * 0.12 + x * 0.07));
    // Hot pulses run outward along the loops.
    const pulse = Math.sin(far * 0.19 - step * 0.42 + (y >> 4));
    const level = heat + (pulse > 0.86 ? 3 : pulse > 0.5 ? 1 : pulse < -0.8 ? -1 : 0);
    g.fillStyle = titleSunHeat[titleSunClamp(level, 0, 6)];
    g.fillRect(px, py, 1, 1);
  }
};

const titleSunTongues = (g, step) => {
  for (let y = 9; y < 230; y += 3) {
    const band = (y / 3) | 0;
    const lag = step + ((titleSunHash(band + 44) * 11) | 0);
    const pulse = lag % 11;
    const spark = titleSunHash(band + Math.floor(lag / 11) * 127);
    if (spark < 0.58 || pulse > 7) continue;
    const height = 2 + Math.floor(5.9 * spark * (1 - Math.abs(pulse - 4) / 6));
    const x = Math.ceil(titleSunEdge(y));
    if (x > 424) continue;
    const slope = (y - 118) / 121;
    for (let j = 0; j < height; j++) {
      g.fillStyle = titleSunHeat[j === 0 ? 6 : j < 3 ? 5 : j < 5 ? 4 : 3];
      g.fillRect(x - j, y + Math.round(j * slope + j * j / 18), 1, j < 2 ? 2 : 1);
    }
  }
};

const titleSunProminences = (g, ms) => {
  for (let i = 0; i < titleSunLoops.length; i++) {
    const [y0, y1, hx0, hy0, hx1, hy1, period, offset] = titleSunLoops[i];
    const phase = ((ms + offset) % period) / period;
    const lift = titleSunSmooth(titleSunClamp(phase / 0.3, 0, 1)) *
      titleSunSmooth(titleSunClamp((1 - phase) / 0.32, 0, 1));
    const x0 = titleSunEdge(y0);
    const x1 = titleSunEdge(y1);
    const c0x = titleSunMix(x0, hx0, lift);
    const c1x = titleSunMix(x1, hx1, lift);
    const c0y = titleSunMix(y0, hy0, lift);
    const c1y = titleSunMix(y1, hy1, lift);
    const count = 24 + Math.floor(lift * 46);
    const flow = Math.floor(ms / 100) * (i % 2 ? -0.83 : 1.17);
    for (let j = 0; j < count; j++) {
      const u = ((j + flow) % count + count) % count / count;
      const v = 1 - u;
      const a = v * v * v;
      const b = 3 * v * v * u;
      const c = 3 * v * u * u;
      const d = u * u * u;
      const foot = Math.min(u, v) * 2;
      const spark = titleSunHash(j + i * 101);
      if (foot > 0.16 && spark > 0.37 + lift * 0.55) continue;
      const jitter = (spark - 0.5) * lift * foot * 5;
      const x = Math.round(a * x0 + b * c0x + c * c1x + d * x1 + jitter);
      const y = Math.round(a * y0 + b * c0y + c * c1y + d * y1 - jitter);
      const size = spark < 0.38 && lift > 0.48 ? 2 : 1;
      const heat = foot < 0.08 ? 6 : foot < 0.21 ? 5 : foot < 0.39 ? 4 :
        foot < 0.66 ? 3 : foot < 0.85 ? 2 : 1;
      g.fillStyle = titleSunHeat[heat];
      g.fillRect(x, y, size, size);
    }
  }
};

const titleSunEruption = (g, now) => {
  if (now <= 0) return;
  const age = now % titleSunCycle;
  if (age >= 4100) return;
  const spot = Math.floor(now / titleSunCycle) % titleSunStops.length;
  const y0 = titleSunStops[spot];
  const flash = titleFlare(now);
  if (age < 780) {
    const width = Math.floor(flash * (age < 500 ? 9 : 5 * (780 - age) / 280));
    for (let dy = -13; dy <= 13; dy++) {
      // Uneven tongues keep the flash from reading as a solid shape.
      const lane = (dy + 13) / 4;
      const beat = Math.floor(age / 83) * 97;
      const lick = titleSunMix(titleSunHash((lane | 0) + beat), titleSunHash((lane | 0) + 1 + beat), titleSunSmooth(lane % 1));
      const size = Math.floor(width * (0.4 + lick) * Math.sqrt(1 - (dy / 14) ** 2));
      if (size === 0) continue;
      const y = y0 + dy;
      const x = Math.ceil(titleSunEdge(y));
      g.fillStyle = titleSunHeat[4];
      g.fillRect(x - size - 2, y, size + 8, 1);
      g.fillStyle = titleSunHeat[5];
      g.fillRect(x - size, y, size + 5, 1);
      g.fillStyle = titleSunHeat[6];
      g.fillRect(x - size + 2, y, size + 1, 1);
    }
  }
  if (age < 450) return;
  const time = Math.floor(age / 83.3333333333) * 83.3333333333 - 450;
  const x0 = titleSunEdge(y0);
  for (let i = 0; i < 150; i++) {
    const seed = i * 7 + spot * 433;
    const launch = titleSunHash(seed + 1) * 900;
    const life = 1650 + titleSunHash(seed + 2) * 1020;
    const t = (time - launch) / life;
    if (t < 0 || t >= 1) continue;
    const travel = 1 - (1 - t) ** 2.65;
    const spread = titleSunHash(seed + 3) * 2 - 1;
    const reach = i === 0 ? x0 - 190 : 48 + titleSunHash(seed + 4) * (x0 - 238);
    const x = Math.round(x0 - travel * reach);
    const y = Math.round(y0 + spread * (4 + travel * 91) + travel * (y0 - 118) * 0.21);
    const size = t < 0.63 && titleSunHash(seed + 5) < 0.62 ? 2 : 1;
    const cool = t + titleSunHash(seed + 6) * 0.11;
    g.fillStyle = cool < 0.55
      ? titleSunHeat[6 - Math.floor(cool * 9)]
      : titleSunAsh[Math.min(3, Math.floor((cool - 0.55) * 8))];
    g.fillRect(x, y, size, size);
  }
};

// The plate without its star, for everything that moves in front of it
function titleBack() {
  const s = titleSunCache || (titleSunCache = titleSunInit());
  return (s.flares ||= titleSunFlares()).back;
}

function titleSun(g, now) {
  const s = titleSunCache;
  const ms = now === 0 ? 3420 : now;
  const step = Math.floor(ms * 0.012);
  const fill = g.fillStyle;
  titleSunSurface(s, step);
  titleSunPlasma(g, s.flares.list, step);
  titleSunProminences(g, ms);
  g.drawImage(s.canvas, 347, 0);
  titleSunTongues(g, step);
  titleSunEruption(g, now);
  g.fillStyle = fill;
}

const titleStarsInit = () => {
  const layers = [];
  let seed = 19371;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  for (let layer = 0; layer < 3; layer++) {
    const stars = [];
    const count = [55, 39, 27][layer];
    for (let i = 0; i < count; i++) {
      stars.push([
        (rand() * 418) | 0,
        (rand() * 235) | 0,
        (rand() * 24) | 0,
        rand() < 0.2
      ]);
    }
    layers.push(stars);
  }

  const dust = [];
  for (let i = 0; i < 13; i++) {
    dust.push([
      (rand() * 418) | 0,
      (rand() * 235) | 0,
      2 + ((rand() * 3) | 0)
    ]);
  }

  return { layers, dust };
};

let titleStarsData;

const titleStarsVisible = (x, y) => {
  const dx = x - 468;
  const dy = y - 118;
  return dx * dx + dy * dy > 15129;
};

function titleStars(g, now) {
  if (!titleStarsData) titleStarsData = titleStarsInit();
  const t = now === 0 ? 7300 : Math.floor(now / 100) * 100;
  const colors = ['#37096e', '#9464fd', '#fff0cd'];

  for (let layer = 0; layer < 3; layer++) {
    const stars = titleStarsData.layers[layer];
    const shift = Math.floor(t * (layer + 1) / 650);
    g.fillStyle = colors[layer];
    for (let i = 0; i < stars.length; i++) {
      const star = stars[i];
      const x = ((star[0] - shift) % 418 + 418) % 418;
      const y = star[1];
      if (!titleStarsVisible(x, y)) continue;
      if (star[3] && (Math.floor(t / 500) + star[2]) % 8 < 2) continue;
      g.globalAlpha = x < 180 ? 0.22 : 0.35 + layer * 0.17;
      g.fillRect(x, y, 1, 1);
    }
  }

  g.fillStyle = '#9464fd';
  g.globalAlpha = 0.3;
  const shift = Math.floor(t / 90);
  for (let i = 0; i < titleStarsData.dust.length; i++) {
    const streak = titleStarsData.dust[i];
    const x = ((streak[0] - shift) % 418 + 418) % 418;
    if (x < 180) continue;
    for (let j = 0; j < streak[2]; j++) {
      if (x + j < 418 && titleStarsVisible(x + j, streak[1])) {
        g.fillRect(x + j, streak[1], 1, 1);
      }
    }
  }
  g.globalAlpha = 1;
}

// Ship id, place and phase of its bobbing
const titleFleetEscorts = [[1, 198, 68, 2.4], [2, 190, 158, 3.6], [3, 256, 156, 4.8]];
let titleFleetData;

const titleFleetCanvas = (w, h) => {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  return canvas;
};

const titleFleetMirror = sprite => {
  const canvas = titleFleetCanvas(sprite.width, sprite.height);
  const ctx = canvas.getContext('2d');
  ctx.translate(sprite.width, 0);
  ctx.scale(-1, 1);
  ctx.drawImage(sprite, 0, 0);
  return canvas;
};

// The rim of a sprite that faces the star, one or two pixels deep
const titleFleetEdge = (sprite, deep) => {
  const canvas = titleFleetCanvas(sprite.width, sprite.height);
  const ctx = canvas.getContext('2d');
  ctx.drawImage(sprite, 0, 0);
  const pixels = ctx.getImageData(0, 0, sprite.width, sprite.height);
  const solid = pixels.data.slice();
  const filled = (x, y) => x < sprite.width && solid[(y * sprite.width + x) * 4 + 3] > 0;
  for (let y = 0; y < sprite.height; y++) {
    for (let x = 0; x < sprite.width; x++) {
      const lit = !filled(x + 1, y) ? [255, 240, 205, 255] : !filled(x + deep, y) ? [250, 140, 48, 255] : [0, 0, 0, 0];
      if (filled(x, y)) pixels.data.set(lit, (y * sprite.width + x) * 4);
    }
  }
  ctx.putImageData(pixels, 0, 0);
  return canvas;
};
const titleFleetEdges = sprite => [titleFleetEdge(sprite, 1), titleFleetEdge(sprite, 2)];

const titleFleetContainer = () => {
  const canvas = titleFleetCanvas(24, 13);
  const ctx = canvas.getContext('2d');
  const box = (color, x, y, w, h) => { ctx.fillStyle = color; ctx.fillRect(x, y, w, h); };
  box('#0c0824', 0, 0, 24, 13);
  box('#434370', 1, 1, 22, 11);
  box('#9daacc', 1, 1, 22, 1);
  for (const x of [3, 9, 15]) {
    box('#ffbf45', x, 3, 4, 6);
    box('#c7551f', x, 8, 4, 2);
  }
  for (const x of [7, 13, 19]) box('#191633', x, 2, 1, 9);
  return canvas;
};

const titleFleetInit = () => {
  const sprites = [];
  const edges = [];
  for (let i = 0; i < 7; i++) {
    const sprite = hullTexture(i, false, false);
    sprites.push(i === 5 ? titleFleetMirror(sprite) : sprite);
    edges.push(titleFleetEdges(sprites[i]));
  }
  const flash = titleFleetMirror(hullTexture(5, false, true));
  const container = titleFleetContainer();
  const containerEdge = titleFleetEdges(container);

  const ghost = titleFleetMirror(hullTexture(18));

  const particles = [];
  let seed = 8923;
  for (let i = 0; i < 25; i++) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const vx = ((seed & 255) - 128) / 40;
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const vy = ((seed & 255) - 128) / 40;
    particles.push([vx, vy, 1 + (seed % 2), seed % 3]);
  }
  return { sprites, edges, flash, container, containerEdge, ghost, particles };
};

const titleFleetBob = (t, phase) =>
  Math.round(Math.sin(t * Math.PI / 1800 + phase) * 1.5);

const titleFleetDraw = (g, sprite, edge, x, y, flare) => {
  x = Math.round(x);
  y = Math.round(y);
  g.drawImage(sprite, x, y);
  if (flare > 0.15) g.drawImage(edge[flare > 0.55 ? 1 : 0], x, y);
};

const titleFleetTrail = (g, x, y, t, phase) => {
  const length = 4 + ((Math.floor(t / 100) + phase * 7) % 7);
  g.fillStyle = '#5feaff';
  g.globalAlpha = 0.55;
  g.fillRect(x - length, y, length, 1);
  g.globalAlpha = 0.8;
  g.fillRect(x - 3, y - 1, 3, 1);
  g.globalAlpha = 1;
};

function titleFleet(g, now) {
  if (!titleFleetData) titleFleetData = titleFleetInit();
  const d = titleFleetData;
  const t = now === 0 ? 7300 : Math.floor(now / 100) * 100;
  const loop = ((t % 24000) + 24000) % 24000;
  const flare = titleFlare(now);
  const tugY = 112 + titleFleetBob(t, 0);
  const fighterHomeX = 252;
  let fighterX = fighterHomeX;
  let fighterY = 74 + titleFleetBob(t, 1.2);

  // The encounter stays inside the open sky.
  if (loop >= 8000 && loop < 12000) {
    const approach = Math.min(1, (loop - 8000) / 1000);
    const retreat = Math.min(1, Math.max(0, (loop - 10500) / 1500));
    fighterX += Math.round(20 * (approach - retreat));
    fighterY += Math.round(8 * (approach - retreat));
  }

  // The distant ships move as a small formation.
  if (loop < 6500) {
    g.fillStyle = '#200650';
    for (let i = 0; i < 3; i++) {
      const x = 340 - Math.floor(loop * 160 / 6500) + i * 12;
      const y = 28 + i * 8;
      if (x >= 180 && x <= 340) {
        g.fillRect(x, y, 5, 2);
        g.fillRect(x + 2, y - 1, 2, 4);
      }
    }
  }

  if (loop >= 15000 && loop < 21000) {
    const x = 337 - Math.floor((loop - 15000) * 145 / 6000);
    const y = 190 + titleFleetBob(t, 2);
    g.drawImage(d.ghost, x, y);
  }

  const tug = d.sprites[6];
  const line = tugY + (tug.height >> 1);
  // Each box follows the tug a moment later.
  const near = 105 + (tug.height >> 1) + titleFleetBob(t, -0.5);
  const last = 105 + (tug.height >> 1) + titleFleetBob(t, -1);
  // Lights run along the cable, so the boxes and the tug read as one convoy.
  g.fillStyle = '#9daacc';
  g.fillRect(190, line, 50, 1);
  g.fillStyle = '#ffbf45';
  for (let x = 190 + Math.floor(t / 100) % 6; x < 240; x += 6) g.fillRect(x, line - 1, 2, 2);
  titleFleetDraw(g, d.container, d.containerEdge, 202, near, flare);
  titleFleetDraw(g, d.container, d.containerEdge, 170, last, flare);
  g.fillStyle = Math.floor(t / 500) % 2 ? '#ff5566' : '#5e0a41';
  g.fillRect(171, last - 1, 2, 1);

  titleFleetTrail(g, 238, line - 1, t, 0);
  titleFleetTrail(g, 238, line + 1, t, 5);
  titleFleetDraw(g, tug, d.edges[6], 236, tugY, flare);

  for (const [id, x, y, phase] of titleFleetEscorts) {
    const top = y + titleFleetBob(t, phase);
    titleFleetTrail(g, x + 2, top + (d.sprites[id].height >> 1), t, id);
    titleFleetDraw(g, d.sprites[id], d.edges[id], x, top, flare);
  }

  titleFleetTrail(g, fighterX + 2, fighterY + (d.sprites[0].height >> 1), t, 4);
  titleFleetDraw(g, d.sprites[0], d.edges[0], fighterX, fighterY, flare);

  if (loop >= 8000 && loop < 10500) {
    const raiderX = Math.max(314, 430 - Math.floor((loop - 8000) / 10));
    const raiderY = 86 + titleFleetBob(t, 2);
    const hit = loop >= 9900 && Math.floor(loop / 100) % 2 === 0;
    g.drawImage(hit ? d.flash : d.sprites[5], raiderX, raiderY);

    g.fillStyle = '#5feaff';
    for (let i = 0; i < 3; i++) {
      const age = loop - (9200 + i * 250);
      if (age >= 0 && age < 500) {
        const x = fighterX + d.sprites[0].width + Math.floor(age / 12);
        const y = fighterY + 6 + Math.round((raiderY + 6 - fighterY - 6) * age / 500);
        if (x < raiderX) g.fillRect(x, y, 5, 1);
      }
    }
  }

  if (loop >= 10500 && loop < 12000) {
    const age = (loop - 10500) / 1000;
    for (let i = 0; i < d.particles.length; i++) {
      const p = d.particles[i];
      const x = Math.round(326 + p[0] * age * 12);
      const y = Math.round(94 + p[1] * age * 12);
      g.fillStyle = p[3] === 0 ? '#fff0cd' : p[3] === 1 ? '#fa8c30' : '#ff5566';
      g.globalAlpha = Math.max(0, 1 - age / 1.5);
      g.fillRect(x, y, p[2], p[2]);
    }
    g.globalAlpha = 1;
  }
}

let titleShown = null;
function paintTitle(g, now) {
  // The still frame stays on the canvas.
  if (now === 0 && titleShown === 0) return;
  titleShown = now;
  g.drawImage(titleBack(), 0, 0);
  titleStars(g, now);
  titleSun(g, now);
  titleFleet(g, now);
  logo(g, 28, 18);
}
