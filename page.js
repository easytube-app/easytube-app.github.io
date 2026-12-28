// EasyTube's page: two languages, the way in through the button, the light of the room, and
// links that always lead to the newest version.

const root = document.documentElement;
const byId = (id) => document.getElementById(id);
const all = (selector) => [...document.querySelectorAll(selector)];
const keep = {
  get: (name) => { try { return localStorage.getItem(name); } catch { return null; } },
  set: (name, value) => { try { localStorage.setItem(name, value); } catch { /* not allowed here */ } },
};

// --- Language: Hebrew is written in the page, English beside it ---

const TITLES = { he: document.title, en: 'EasyTube: music and videos without ads' };
let language = 'he';
const written = [];
function readTexts(place = document) {
  for (const element of place.querySelectorAll('[data-en]')) written.push({ he: element.textContent, en: element.dataset.en, set: (text) => (element.textContent = text) });
  for (const [from, to] of [['data-en-alt', 'alt'], ['data-en-label', 'aria-label']]) {
    for (const element of place.querySelectorAll(`[${from}]`)) written.push({ he: element.getAttribute(to), en: element.getAttribute(from), set: (text) => element.setAttribute(to, text) });
  }
}
readTexts();
const inLanguage = (path) => path.replace(/-(he|en)(?=-s\.|\.)/g, `-${language}`);
function useLanguage(next) {
  language = next;
  root.lang = next;
  root.dir = next === 'he' ? 'rtl' : 'ltr';
  document.title = TITLES[next];
  for (const text of written) text.set(text[next]);
  // The pictures are of the app in the same language.
  for (const image of all('img[src*="-he."], img[src*="-en."]')) {
    if (image.srcset) image.srcset = inLanguage(image.srcset);
    image.src = inLanguage(image.getAttribute('src'));
  }
  Object.assign(byId('language'), { textContent: next === 'he' ? 'English' : 'עברית', lang: next === 'he' ? 'en' : 'he', dir: next === 'he' ? 'ltr' : 'rtl' });
  place();
}
byId('language').addEventListener('click', () => {
  // The same part of the page stays in sight, though its height changes.
  const seen = all('main > section, footer').find((part) => part.getBoundingClientRect().bottom > innerHeight / 2);
  const before = seen.getBoundingClientRect();
  useLanguage(language === 'he' ? 'en' : 'he');
  keep.set('easytube-language', language);
  if (!seen.matches('.open')) scrollBy({ top: seen.getBoundingClientRect().top - before.top, behavior: 'instant' });
});

// --- The light: the hue of the song on the screen ---

const DARK_HUE = 262;
const headerLink = document.querySelector('.get');
for (const section of all('main > section[data-hue], .room')) section.style.setProperty('--hue', section.dataset.hue);
const backdrops = [0, 1].map(() => Object.assign(document.createElement('div'), { className: 'backdrop' }));
document.body.prepend(...backdrops);
let songHue = 22;
let partHue = DARK_HUE;
const setHue = (hue) => {
  if (partHue === hue) return;
  partHue = hue;
  headerLink.style.setProperty('--hue', hue);
  // Two layers of color behind the page, of which one fades into the other. The page itself is
  // not painted again.
  const next = backdrops[0].classList.contains('on') ? backdrops[1] : backdrops[0];
  next.style.background = `oklch(0.15 0.03 ${hue})`;
  for (const backdrop of backdrops) backdrop.classList.toggle('on', backdrop === next);
};
const parts = all('main > section[data-hue]').map((section) => ({ section, top: 0 }));
function findParts() {
  for (const one of parts) one.top = one.section.getBoundingClientRect().top + scrollY;
  lightRoom();
}
function lightRoom() {
  const middle = scrollY + innerHeight * 0.55;
  const seen = parts.findLast(({ top }) => top < middle);
  setHue(seen ? Number(seen.section.dataset.hue) : isInRoom() ? songHue : DARK_HUE);
}

const song = byId('song');
for (const button of all('.songs button')) {
  button.addEventListener('click', async () => {
    for (const other of all('.songs button')) other.setAttribute('aria-pressed', other === button);
    const { song: name, hue } = button.dataset;
    const next = new Image();
    next.sizes = song.sizes;
    next.srcset = `img/${name}-${language}-s.webp 960w, img/${name}-${language}.webp 1920w`;
    next.src = `img/${name}-${language}.webp`;
    await next.decode().catch(() => {});
    if (button.getAttribute('aria-pressed') !== 'true') return; // another one was picked meanwhile
    // The one before fades out above the new one.
    const old = song.cloneNode();
    old.removeAttribute('id');
    old.alt = '';
    Object.assign(old.style, { position: 'absolute', inset: 0 });
    song.srcset = next.srcset;
    song.src = next.src;
    song.after(old);
    old.animate([{ opacity: 1 }, { opacity: 0 }], { duration: calm.matches ? 0 : 500, easing: 'ease' }).finished.finally(() => old.remove());
    song.parentElement.style.setProperty('--glow', `url(img/glow-${name}.webp)`);
    songHue = Number(hue);
    room.style.setProperty('--hue', hue);
    flyer.style.setProperty('--glow', `url(img/glow-${name}.webp)`);
    setFlyer(name);
    lightRoom();
  });
}

// --- The way in: scrolling flies through the button of the app into its room ---
//
// The room is a picture that lies still. Above it is one canvas with the dark, the light and the
// button, and a hole in the shape of the triangle that grows. The edges are drawn as shapes, so
// they are sharp at every size, and nothing else on the page is painted again on the way.

const calm = matchMedia('(prefers-reduced-motion: reduce)');
const stage = document.querySelector('.stage');
const open = document.querySelector('.open');
const hero = document.querySelector('.hero');
const art = document.querySelector('.art');
const hello = document.querySelector('.hello');
const header = document.querySelector('header');
const room = byId('room');
const screenInRoom = room.querySelector('.screen');
const deck = room.querySelector('.deck');
const canvas = Object.assign(document.createElement('canvas'), { className: 'way', ariaHidden: 'true' });
const wayPaint = canvas.getContext('2d');
hero.before(canvas);
// The same screen in the size it has when one flies in, so it only becomes smaller, never blurred.
const flyer = document.createElement('div');
flyer.className = 'screen flyer';
flyer.setAttribute('aria-hidden', 'true');
const flyerPicture = Object.assign(new Image(), { alt: '', decoding: 'async' });
flyer.append(flyerPicture);
room.prepend(flyer);

const part = (at, from, to) => Math.max(0, Math.min(1, (at - from) / (to - from)));
const soft = (x) => x * x * (3 - 2 * x);

// In the dots of the picture of the button (1080 x 1080)
const PICTURE = 1080;
const BOX = { x: 240, y: 337, width: 605, height: 405 }; // the button itself
const TRIANGLE = [[451.5, 390.8], [702.6, 532.3], [451.5, 675]];
const ROUND = 22;
const MIDDLE = [534.4, 532.6];
const INNER = 82.9; // from the middle to each side
const SIDES = [[-1, 0], [0.491, -0.871], [0.494, 0.869]]; // where each side looks to
const COLORS = [[451, '#ffeb87'], [460, '#f8d164'], [472, '#f8d170'], [482, '#f7d497'], [500, '#f6dbd6'], [520, '#f2e6e8'], [560, '#f1eaf4'], [590, '#e0e1f8'], [620, '#a9ddf9'], [645, '#85def9'], [680, '#8fe4fb']];

function triangle(inside) {
  // Smaller by the same distance on every side, around the same middle
  const size = (INNER - inside) / INNER;
  const corners = TRIANGLE.map(([x, y]) => [MIDDLE[0] + (x - MIDDLE[0]) * size, MIDDLE[1] + (y - MIDDLE[1]) * size]);
  const round = Math.max(0.5, ROUND - inside * 0.7);
  const path = new Path2D();
  path.moveTo((corners[2][0] + corners[0][0]) / 2, (corners[2][1] + corners[0][1]) / 2);
  corners.forEach((corner, i) => path.arcTo(...corner, ...corners[(i + 1) % 3], round));
  path.closePath();
  return path;
}

// The light behind the button, turning. It is so soft that small pictures of it are enough. They
// are made once, and mixed on the way around.
const TURNS = 24;
const DOT = 22; // dots of the picture in one dot of the light
const LIGHT = { x: -200, y: -110, width: 68, height: 59 };
const lights = [];
const WHEEL = [[0, 255, 122, 46], [0.13, 247, 169, 138], [0.32, 122, 95, 156], [0.4, 44, 63, 143], [0.5, 47, 125, 255], [0.64, 185, 180, 246], [0.82, 131, 88, 138], [0.92, 168, 68, 42], [1, 255, 122, 46]];
function blur(data, width, height, sigma) {
  const reach = Math.ceil(sigma * 2.6);
  const weights = Array.from({ length: reach * 2 + 1 }, (_, i) => Math.exp(-((i - reach) ** 2) / (2 * sigma * sigma)));
  const sum = weights.reduce((all, weight) => all + weight);
  for (const [step, line, count, length] of [[1, width, height, width], [width, 1, width, height]]) {
    const from = data.slice();
    for (let row = 0; row < count; row++) {
      for (let at = 0; at < length; at++) {
        let [r, g, b, a] = [0, 0, 0, 0];
        for (let i = Math.max(-reach, -at); i <= Math.min(reach, length - 1 - at); i++) {
          const place = (row * line + (at + i) * step) * 4;
          const weight = weights[i + reach] / sum;
          r += from[place] * weight; g += from[place + 1] * weight; b += from[place + 2] * weight; a += from[place + 3] * weight;
        }
        data.set([r, g, b, a], (row * line + at * step) * 4);
      }
    }
  }
}
function makeLight(turn) {
  const { width, height } = LIGHT;
  const layer = (grow, sigma) => {
    const data = new Float32Array(width * height * 4);
    const [halfX, halfY] = [(BOX.width / 2) * grow[0], (BOX.height / 2) * grow[1]];
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const dx = LIGHT.x + (x + 0.5) * DOT - (BOX.x + BOX.width / 2);
        const dy = LIGHT.y + (y + 0.5) * DOT - (BOX.y + BOX.height / 2);
        const isIn = grow[0] === 1 ? Math.abs(dx) < halfX && Math.abs(dy) < halfY : (dx / halfX) ** 2 + (dy / halfY) ** 2 < 1;
        if (!isIn) continue;
        const angle = (((Math.atan2(dx, -dy) / (2 * Math.PI) - 250 / 360 - turn) % 1) + 2) % 1;
        const next = WHEEL.findIndex(([at]) => at >= angle);
        const [a, b] = [WHEEL[Math.max(0, next - 1)], WHEEL[next]];
        const mix = b[0] === a[0] ? 0 : (angle - a[0]) / (b[0] - a[0]);
        data.set([1, 2, 3].map((i) => a[i] + (b[i] - a[i]) * mix).concat(1), (y * width + x) * 4);
      }
    }
    blur(data, width, height, sigma / DOT);
    return data;
  };
  const near = layer([1, 1], 43);
  const far = layer([1.32, 1.5], 125);
  const picture = Object.assign(document.createElement('canvas'), { width, height });
  const image = new ImageData(width, height);
  for (let i = 0; i < near.length; i += 4) {
    const behind = 0.5 * (1 - near[i + 3]);
    const alpha = near[i + 3] + far[i + 3] * behind;
    for (let c = 0; c < 3; c++) image.data[i + c] = alpha ? (near[i + c] + far[i + c] * behind) / alpha : 0;
    image.data[i + 3] = alpha * 255;
  }
  picture.getContext('2d').putImageData(image, 0, 0);
  return picture;
}
// A dark light in 256 steps would show rings. A noise that is not seen itself hides them.
const noise = (() => {
  const tile = Object.assign(document.createElement('canvas'), { width: 256, height: 256 });
  const image = new ImageData(256, 256);
  for (let i = 0; i < image.data.length; i += 4) {
    image.data.fill(Math.random() < 0.5 ? 0 : 255, i, i + 3);
    image.data[i + 3] = Math.random() * 4.5;
  }
  tile.getContext('2d').putImageData(image, 0, 0);
  return wayPaint.createPattern(tile, 'repeat');
})();

let button = null; // its picture, and a soft one for when it is very large
let way = null; // the sizes of the flight, or null when there is none
const shownNow = () => shown;
let shown = 0; // how far one is on the way in; it follows the scrolling smoothly
let litAt = Infinity;
let lastPaint = 0;
const flight = () => (way ? part(scrollY - way.from, 0, way.length) : 0);
const isInRoom = () => (way ? flight() > 0.05 : room.getBoundingClientRect().top < innerHeight * 0.55);

function place() {
  for (const element of [art, hello, screenInRoom, deck, room, hero, flyer]) element.removeAttribute('style');
  const { song: name, hue } = document.querySelector('.songs [aria-pressed="true"]').dataset;
  room.style.setProperty('--hue', hue);
  for (const element of [screenInRoom, flyer]) element.style.setProperty('--glow', `url(img/glow-${name}.webp)`);
  const canFly = !calm.matches && innerHeight >= 560 && Boolean(button);
  root.classList.toggle('flying', canFly);
  way = null;
  if (canFly) {
    const outer = stage.getBoundingClientRect();
    const box = art.getBoundingClientRect();
    const unit = box.width / 0.56 / PICTURE; // of the page, for one dot of the picture
    const middle = [box.left - outer.left + (MIDDLE[0] - BOX.x) * unit, box.top - outer.top + (MIDDLE[1] - BOX.y) * unit];
    const corners = [0, outer.width].flatMap((x) => [0, outer.height].map((y) => [x - middle[0], y - middle[1]]));
    const farthest = Math.max(...corners.flatMap(([x, y]) => SIDES.map(([sideX, sideY]) => x * sideX + y * sideY)));
    const seen = screenInRoom.getBoundingClientRect();
    const isTall = outer.height > outer.width;
    const cover = isTall ? 2.1 : Math.max(outer.width / seen.width, outer.height / seen.height) * 1.02;
    const [width, height] = [seen.width * cover, seen.height * cover];
    way = {
      unit, middle, cover, width: outer.width, height: outer.height,
      from: outer.top + scrollY, length: open.offsetHeight - outer.height,
      most: (farthest / unit + 8) / (INNER - 3),
      // On a phone the video stands where the triangle is.
      start: [(outer.width - width) / 2, isTall ? middle[1] - height * 0.37 : (outer.height - height) / 2],
      end: [seen.left - outer.left, seen.top - outer.top],
    };
    Object.assign(flyer.style, { left: 0, top: 0, width: `${width}px`, height: `${height}px` });
    flyer.style.setProperty('--round', `${Number.parseFloat(getComputedStyle(song).borderRadius) * cover}px`);
    setFlyer(name, width);
    const dots = Math.min(devicePixelRatio, outer.width > 1500 ? 1.5 : 2);
    [canvas.width, canvas.height] = [Math.round(outer.width * dots), Math.round(outer.height * dots)];
    way.dots = dots;
  }
  findParts();
  shown = flight();
  show(shown);
  drawWay(performance.now());
  run();
}
function setFlyer(name, width = Number.parseFloat(flyer.style.width) || 0) {
  if (!way && !width) return;
  const file = `img/${name}-${language}`;
  if (flyerPicture.dataset.file === file) return;
  flyerPicture.dataset.file = file;
  flyerPicture.sizes = `${Math.round(width)}px`;
  flyerPicture.srcset = `${file}.webp 1920w, ${file}-l.webp 2878w`;
  flyerPicture.src = `${file}.webp`;
}

function drawWay(now, paint = wayPaint, shown = shownNow()) {
  if (!way || shown >= 0.56) return;
  const { canvas } = paint;
  if (paint === wayPaint) lastPaint = now;
  const { unit, middle, dots, most } = way;
  const flown = part(shown, 0, 0.56);
  // Each step of the wheel makes it larger by the same part, which the eye sees as one speed.
  const scale = most ** (flown ** 1.35);
  const size = dots * unit * scale;
  const view = () => paint.setTransform(size, 0, 0, size, dots * middle[0] - MIDDLE[0] * size, dots * middle[1] - MIDDLE[1] * size);
  paint.setTransform(1, 0, 0, 1, 0, 0);
  paint.globalAlpha = 1;
  paint.fillStyle = '#0b0c10';
  paint.fillRect(0, 0, canvas.width, canvas.height);
  paint.imageSmoothingQuality = 'high';
  view();
  const glow = lights.length === TURNS ? soft(part(now - litAt, 0, 1300)) * (1 - part(shown, 0.12, 0.34)) : 0;
  if (glow) {
    const turn = ((now / 9000) % 1) * TURNS;
    const light = [LIGHT.x, LIGHT.y, LIGHT.width * DOT, LIGHT.height * DOT];
    paint.globalAlpha = glow;
    paint.drawImage(lights[Math.floor(turn)], ...light);
    paint.globalAlpha = glow * (turn % 1);
    paint.drawImage(lights[(Math.floor(turn) + 1) % TURNS], ...light);
  }
  // Very large, only its soft picture is seen: there are no dots in it.
  const isLarge = part(scale, 1.6, 3.2);
  paint.globalAlpha = 1;
  if (isLarge < 1) paint.drawImage(button.sharp, 0, 0, PICTURE, PICTURE);
  if (isLarge) {
    paint.globalAlpha = isLarge;
    paint.drawImage(button.soft, 0, 0, PICTURE, PICTURE);
  }
  paint.setTransform(1, 0, 0, 1, 0, 0);
  paint.globalAlpha = 1;
  paint.fillStyle = noise;
  paint.fillRect(0, 0, canvas.width, canvas.height);
  view();
  // The rim of the triangle is a shape. On the screen it stays about as wide as a finger.
  const isShape = soft(part(scale, 1.05, 1.5));
  const isOpen = soft(part(shown, 0.03, 0.26));
  const rim = Math.min(13, (canvas.width > canvas.height ? 46 : 26) * dots / size);
  if (isShape) {
    const colors = paint.createLinearGradient(COLORS[0][0], 0, COLORS.at(-1)[0], 0);
    for (const [x, color] of COLORS) colors.addColorStop((x - COLORS[0][0]) / (COLORS.at(-1)[0] - COLORS[0][0]), color);
    paint.globalAlpha = isShape;
    paint.fillStyle = colors;
    paint.fill(triangle(0));
  }
  if (isOpen) {
    const hole = triangle(rim);
    paint.globalAlpha = isOpen;
    paint.globalCompositeOperation = 'destination-out';
    paint.fill(hole);
    paint.globalCompositeOperation = 'source-over';
    paint.globalAlpha = isOpen * 0.55;
    paint.strokeStyle = '#fff';
    paint.lineWidth = (1.2 * dots) / size;
    paint.stroke(hole);
  }
}
// What a graphics card draws for the first time takes it a moment. So every part of the way is
// drawn once where nobody sees it, while the page opens.
// It has to be in the real size, or the card gets ready for something else.
const rehearsal = Array.from({ length: 19 }, (_, i) => 0.015 + i * 0.03);
let rehearsing = null;
function rehearse() {
  rehearsing ??= Object.assign(document.createElement('canvas'), { width: canvas.width, height: canvas.height }).getContext('2d');
  drawWay(litAt + 5000, rehearsing, rehearsal.shift());
  createImageBitmap(rehearsing.canvas, 0, 0, 1, 1).then((dot) => dot.close(), () => {}); // now, and not later
  if (!rehearsal.length) rehearsing = null;
}

// Everything that is not in the canvas. Only what changed is written.
const styles = new Map();
function write(element, name, value) {
  const key = `${name} ${element.className || element.id}`;
  if (styles.get(key) === value && element.style[name] === value) return;
  styles.set(key, value);
  element.style[name] = value;
}
let isShownOnce = false;
function show(at) {
  if (way) {
    const isPast = at >= 0.56;
    const settled = soft(part(at, 0.56, 0.9));
    write(canvas, 'visibility', isPast ? 'hidden' : '');
    write(hero, 'visibility', at > 0.17 ? 'hidden' : '');
    write(hello, 'opacity', String(0.999 - 0.999 * part(at, 0.02, 0.16)));
    // The size changes by the same part at each step, as on the way in.
    const size = (1 / way.cover) ** settled;
    const moved = (1 - size) / (1 - 1 / way.cover);
    write(flyer, 'transform', `translate(${(way.start[0] + (way.end[0] - way.start[0]) * moved).toFixed(2)}px, ${(way.start[1] + (way.end[1] - way.start[1]) * moved).toFixed(2)}px) scale(${size.toFixed(5)})`);
    write(flyer, 'visibility', settled < 1 ? '' : 'hidden'); // also under the button, so it is ready
    write(deck, 'opacity', String(Math.max(0.002, part(at, 0.78, 0.92))));
  }
  const isAway = Boolean(way) && at < 0.78;
  if (room.inert !== isAway) room.inert = isAway;
  const isInside = way ? at > 0.72 : scrollY > innerHeight * 0.8;
  if (header.classList.contains('inside') === isInside && isShownOnce) return;
  isShownOnce = true;
  header.classList.toggle('inside', isInside);
  for (const link of header.querySelectorAll('.brand, .get')) link.tabIndex = isInside ? 0 : -1;
}

let isRunning = false;
let lastRun = 0;
function run() {
  if (isRunning) return;
  isRunning = true;
  lastRun = performance.now();
  requestAnimationFrame(step);
}
function step(now) {
  const time = Math.min(60, Math.max(0, now - lastRun));
  lastRun = now;
  const target = flight();
  const isMoving = Math.abs(target - shown) > 0.0002;
  if (isMoving) {
    // A wheel jumps from step to step. The picture glides between them.
    shown += (target - shown) * (1 - Math.exp(-time / 70));
    if (Math.abs(target - shown) <= 0.0002) shown = target;
    show(shown);
    drawWay(now);
  }
  const isLightSeen = way && shown < 0.34 && target < 0.34 && scrollY < way.from + way.length;
  if (isLightSeen && !isMoving) {
    if (lights.length < TURNS) {
      lights.push(makeLight(lights.length / TURNS));
      litAt = Infinity;
    } else if (rehearsal.length) {
      litAt = 0;
      rehearse();
      litAt = rehearsal.length ? Infinity : now;
    } else if (now - lastPaint > 30) drawWay(now); // it turns slowly
  }
  if (isMoving || isLightSeen) return requestAnimationFrame(step);
  isRunning = false;
}

addEventListener('scroll', () => {
  lightRoom();
  if (way) run();
  else show(0);
}, { passive: true });
// The bars of a phone's browser come and go; only a real change of size counts.
let size = [innerWidth, innerHeight];
addEventListener('resize', () => {
  if (innerWidth === size[0] && Math.abs(innerHeight - size[1]) < 130) return;
  size = [innerWidth, innerHeight];
  place();
});
calm.addEventListener('change', place);
new ResizeObserver(findParts).observe(document.querySelector('main'));

const asked = new URLSearchParams(location.search).get('lang') ?? keep.get('easytube-language');
useLanguage(asked === 'en' ? 'en' : 'he');
document.fonts?.ready.then(place);
// Until the pictures are here, the button of the page itself is seen.
Promise.all(['button', 'button-soft'].map(async (name) => {
  const image = new Image();
  image.src = `img/${name}.webp`;
  await image.decode();
  return image;
})).then(([sharp, softOne]) => {
  button = { sharp, soft: softOne };
  place();
}, () => {});

// --- The newest version ---
// The file for Windows has one address for every version. The one for TVs carries its version in
// its name, so its address is asked for. Without an answer the link of the page stays: an older
// version on the TV updates itself.

const REPOSITORY = 'easytube-app/easytube';
const isNewer = (a, b) => a.localeCompare(b, 'en', { numeric: true }) > 0;
async function findNewest() {
  const response = await fetch(`https://api.github.com/repos/${REPOSITORY}/releases?per_page=10`);
  if (!response.ok) return;
  const releases = (await response.json()).filter(({ draft, prerelease }) => !draft && !prerelease);
  const versionOf = ({ tag_name: tag }) => tag.replace(/^v/, '');
  const fileOf = (release, end) => release.assets.find(({ name, browser_download_url: url }) => name.endsWith(end) && url.startsWith(`https://github.com/${REPOSITORY}/releases/download/`));
  const newest = releases[0];
  if (!newest) return;
  const exe = fileOf(newest, 'EasyTube.exe');
  if (exe) {
    for (const place of all('.version')) place.textContent = versionOf(newest);
    for (const place of all('.exe-size')) place.textContent = Math.round(exe.size / 1e6);
  }
  const tv = releases.map((release) => fileOf(release, '.ipk')).find(Boolean);
  if (tv) for (const link of all('[data-file="ipk"]')) link.href = tv.browser_download_url;

  // Versions that came after this page was written, in the words of the release: "עברית · English"
  const list = byId('versions');
  const known = list.firstElementChild.dataset.version;
  for (const release of releases.filter((one) => isNewer(versionOf(one), known)).reverse()) {
    const [he, en = he] = (release.body ?? '').split('\n')[0].split(' · ').map((text) => text.trim().replace(/[^.!?]$/, '$&.'));
    if (!he.trim()) continue;
    const row = document.createElement('li');
    row.append(Object.assign(document.createElement('b'), { textContent: versionOf(release) }), Object.assign(document.createElement('p'), { textContent: language === 'he' ? he : en }));
    list.prepend(row);
    written.push({ he, en, set: (text) => (row.lastChild.textContent = text) });
  }
}
findNewest().catch(() => {}); // no connection: the links of the page are good as they are
