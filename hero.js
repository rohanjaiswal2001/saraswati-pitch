// The film is one loop of six moves. Between moves the line stands still on a sharp still image.
const N = 6, HOLD = 1250;
const film = document.querySelector('.film'), video = film.querySelector('video'), stops = [...film.querySelectorAll('img')];
const play = document.querySelector('#play'), tabs = [...document.querySelectorAll('.tabs button:not(#play)')];
const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
let at = 0, running = !still, timer, moving = false, inView = true;

const feats = [...document.querySelectorAll('.f li')];
const mark = i => {           // the product in front, and one feature at a time lit up beside it
  tabs.forEach((t, k) => t.setAttribute('aria-pressed', k === i));
  feats.forEach((f, k) => f.classList.toggle('hot', k === i));
};
function rest(i) {            // stand on product i
  moving = false; at = i; video.pause(); mark(i);
  stops.forEach((s, k) => s.classList.toggle('on', k === i)); film.classList.remove('live'); queue();
}
function queue() { clearTimeout(timer); if (running && inView && !document.hidden) timer = setTimeout(move, HOLD); }
async function move() {       // run the line until the next product is in front
  clearTimeout(timer); moving = true;
  const from = at, to = (at + 1) % N;
  if (video.readyState < 2) {  // phones load nothing until play() is called, so ask before waiting
    try { await video.play(); video.pause(); } catch { if (moving) rest(from); return; }
    if (!moving) return;
  }
  const len = video.duration / N, end = (from + 1) * len;
  if (Math.abs(video.currentTime - from * len) > .05) { video.currentTime = from * len; await new Promise(r => video.addEventListener('seeked', r, { once: true })); }
  if (!moving) return;
  try { await video.play(); } catch { if (moving) rest(from); return; }
  if (!moving) return;
  film.classList.add('live');
  const watch = () => {
    if (!moving) return;
    const left = end - video.currentTime;
    if (left < len / 2) mark(to);
    if (left < .05 || video.ended) return rest(to);
    requestAnimationFrame(watch);
  };
  watch();
}
function setRunning(v) { running = v; play.textContent = v ? 'Pause line' : 'Run line'; if (v) { if (!moving) move(); } else clearTimeout(timer); }
tabs.forEach((t, i) => t.onclick = () => { setRunning(false); rest(i); });
play.onclick = () => setRunning(!running);
// Low Power Mode blocks a film from starting by itself, but allows it from a touch.
addEventListener('touchend', () => { if (running && inView && !moving) move(); }, { passive: true });
document.addEventListener('visibilitychange', () => { if (!moving) queue(); });
new IntersectionObserver(e => { inView = e[0].isIntersecting; if (!moving) queue(); }).observe(film);
mark(0); queue();

// ---------- rest of the page ----------
const menu = document.querySelector('.menu'), nav = document.querySelector('#nav');
const openMenu = v => { nav.classList.toggle('open', v); menu.setAttribute('aria-expanded', v); menu.textContent = v ? 'Close' : 'Menu'; };
menu.onclick = () => openMenu(!nav.classList.contains('open'));
nav.onclick = e => { if (e.target.closest('a')) openMenu(false); };
addEventListener('keydown', e => { if (e.key === 'Escape') openMenu(false); });

const state = document.querySelector('#state'), dealers = [...document.querySelectorAll('.dealers li')];
state.onchange = () => {
  dealers.forEach(d => d.hidden = !!state.value && d.dataset.s !== state.value);
  const n = dealers.filter(d => !d.hidden).length;
  document.querySelector('#count').textContent = `${n} dealer${n === 1 ? '' : 's'}`;
};
document.querySelector('form').onsubmit = e => { e.preventDefault(); e.target.querySelector('[role=status]').textContent = 'This is a design concept, so nothing was sent.'; };

// ---------- day and night ----------
// The page head sets the mode from the visitor's own clock. This keeps it right while the page stays open.
const root = document.documentElement, modeBtn = document.querySelector('.mode');
let chosen = false;           // the button wins until the page is opened again
const setMode = m => {
  root.dataset.mode = m;
  modeBtn.setAttribute('aria-label', m === 'night' ? 'Switch to day mode' : 'Switch to night mode');
};
const syncMode = () => { if (!chosen && root.dataset.mode !== clockMode()) setMode(clockMode()); };
modeBtn.onclick = () => {     // the page cross-fades where the browser can do it
  chosen = true;
  const flip = () => setMode(root.dataset.mode === 'night' ? 'day' : 'night');
  document.startViewTransition && !still ? document.startViewTransition(flip) : flip();
};
setMode(root.dataset.mode);
setInterval(syncMode, 30000);
document.addEventListener('visibilitychange', syncMode);

// ---------- finish ----------
// Sections settle in once as they arrive. Items in a row follow each other.
feats.forEach((f, k) => f.style.setProperty('--i', k % 3));
if (root.classList.contains('anim')) {
  const seen = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); seen.unobserve(e.target); } }), { rootMargin: '0px 0px -6% 0px' });
  const add = (sel, cls) => document.querySelectorAll(sel).forEach(el => {
    el.classList.add(cls); seen.observe(el);
    if (el.matches('.prods li,.feats li,.inds li')) el.style.setProperty('--i', [...el.parentNode.children].indexOf(el) % (el.closest('.inds') ? 4 : 3));
  });
  add('main h2,.go,.about>div,.feats li,.prods li,.inds li,.dealers ul,.contact>*,.sign', 'rv');
  add('.about>img', 'wipe');
}
// A hairline under the header once the page has moved, and a line under the section being read.
const head = document.querySelector('header'), stuck = () => head.classList.toggle('stuck', scrollY > 8);
addEventListener('scroll', stuck, { passive: true }); stuck();
const spy = new IntersectionObserver(es => es.forEach(e => {
  const a = nav.querySelector(`a[href="#${e.target.id}"]:not(.cta)`);
  if (a) e.isIntersecting ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current');
}), { rootMargin: '-45% 0px -54% 0px' });
document.querySelectorAll('main [id]:is(section)').forEach(x => spy.observe(x));
// A product card opens the form with that product chosen.
document.querySelectorAll('[data-p]').forEach(a => a.addEventListener('click', () => { document.querySelector('form select').value = a.dataset.p; }));
