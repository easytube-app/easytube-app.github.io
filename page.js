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
let songHue = 22;
let partHue = DARK_HUE;
const setHue = (hue) => {
  if (partHue === hue) return;
  // The short way around the wheel of colors
  const now = Number(root.style.getPropertyValue('--hue') || DARK_HUE);
  root.style.setProperty('--hue', now + ((((hue - now) % 360) + 540) % 360) - 180);
  partHue = hue;
};
const parts = all('main > section[data-hue]');
function lightRoom() {
  const middle = innerHeight * 0.55;
  const part = parts.findLast((section) => section.getBoundingClientRect().top < middle);
  setHue(part ? Number(part.dataset.hue) : isInRoom() ? songHue : DARK_HUE);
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
    lightRoom();
  });
}

// --- The way in: scrolling flies through the button of the app into its room ---

const calm = matchMedia('(prefers-reduced-motion: reduce)');
const stage = document.querySelector('.stage');
const open = document.querySelector('.open');
const hero = document.querySelector('.hero');
const art = document.querySelector('.art');
const hello = document.querySelector('.hello');
const room = byId('room');
const screenInRoom = room.querySelector('.screen');
const deck = room.querySelector('.deck');
// Where the triangle stands in its picture, as a part of the picture's size
const CORNERS = [[0.419, 0.377], [0.419, 0.612], [0.63, 0.495]];
const MIDDLE = [0, 1].map((axis) => CORNERS.reduce((sum, corner) => sum + corner[axis], 0) / 3);
let way = null; // the sizes of the flight, or null when there is none

const part = (at, from, to) => Math.max(0, Math.min(1, (at - from) / (to - from)));
const soft = (x) => x * x * (3 - 2 * x);
const flight = () => (way ? part(-open.getBoundingClientRect().top, 0, open.offsetHeight - stage.offsetHeight) : 0);
const isInRoom = () => (way ? flight() > 0.3 : room.getBoundingClientRect().top < innerHeight * 0.55);

function place() {
  for (const element of [art, hello, screenInRoom, deck, room, hero]) element.removeAttribute('style');
  const glow = document.querySelector('.songs [aria-pressed="true"]').dataset.song;
  screenInRoom.style.setProperty('--glow', `url(img/glow-${glow}.webp)`);
  const canFly = !calm.matches && innerHeight >= 560;
  root.classList.toggle('flying', canFly);
  way = null;
  if (canFly) {
    const outer = stage.getBoundingClientRect();
    const box = art.getBoundingClientRect();
    const size = box.width / 0.56;
    const middle = [box.left - outer.left + (MIDDLE[0] - 0.222) * size, box.top - outer.top + (MIDDLE[1] - 0.312) * size];
    const seen = screenInRoom.getBoundingClientRect();
    const inner = (MIDDLE[0] - CORNERS[0][0]) * size; // from the middle to the nearest side
    way = {
      size, middle,
      most: (Math.hypot(outer.width, outer.height) * 0.62) / inner,
      cover: Math.max(outer.width / seen.width, outer.height / seen.height) * 1.02,
      move: [outer.width / 2 - (seen.left - outer.left + seen.width / 2), outer.height / 2 - (seen.top - outer.top + seen.height / 2)],
    };
    art.style.transformOrigin = `${((MIDDLE[0] - 0.222) / 0.56) * 100}% ${((MIDDLE[1] - 0.312) / 0.375) * 100}%`;
  }
  draw();
}
function draw() {
  const at = flight();
  if (way) {
    const flown = part(at, 0, 0.56);
    const scale = 1 + flown ** 2.6 * (way.most - 1);
    art.style.transform = `scale(${scale})`;
    hello.style.opacity = 1 - part(at, 0.02, 0.17);
    const corners = CORNERS.map((corner) => corner.map((value, axis) => `${(way.middle[axis] + (value - MIDDLE[axis]) * way.size * scale).toFixed(1)}px`).join(' '));
    room.style.clipPath = flown < 1 ? `polygon(${corners.join(',')})` : 'none';
    room.style.opacity = soft(part(at, 0.05, 0.34));
    hero.style.visibility = flown < 1 ? '' : 'hidden';
    const settled = soft(part(at, 0.56, 0.9));
    screenInRoom.style.transform = settled < 1 ? `translate(${way.move[0] * (1 - settled)}px, ${way.move[1] * (1 - settled)}px) scale(${1 + (way.cover - 1) * (1 - settled)})` : 'none';
    deck.style.opacity = part(at, 0.78, 0.92);
  }
  room.inert = Boolean(way) && at < 0.78;
  hello.inert = Boolean(way) && at > 0.17;
  document.querySelector('header').classList.toggle('inside', way ? at > 0.72 : hello.getBoundingClientRect().bottom < 0);
  lightRoom();
}
let isWaiting = false;
addEventListener('scroll', () => {
  if (isWaiting) return;
  isWaiting = true;
  requestAnimationFrame(() => {
    isWaiting = false;
    draw();
  });
}, { passive: true });
// The bars of a phone's browser come and go; only a real change of size counts.
let size = [innerWidth, innerHeight];
addEventListener('resize', () => {
  if (innerWidth === size[0] && Math.abs(innerHeight - size[1]) < 130) return draw();
  size = [innerWidth, innerHeight];
  place();
});
calm.addEventListener('change', place);

const asked = new URLSearchParams(location.search).get('lang') ?? keep.get('easytube-language');
useLanguage(asked === 'en' ? 'en' : 'he');
document.fonts?.ready.then(place);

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
