// ---- Settings ----
const SITE = {
  whatsapp: '917034916928',  // country code + number, digits only
  leadEndpoint: '',          // optional: an n8n, Make or CRM webhook URL that accepts JSON
  conceptNote: true          // set to false once the company's own photos replace the stock media
};

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const waLink = text => `https://wa.me/${SITE.whatsapp}?text=${encodeURIComponent(text)}`;
$$('[data-wa]').forEach(a => { a.href = waLink(a.dataset.wa); a.target = '_blank'; a.rel = 'noopener'; });
$('#concept-note').hidden = !SITE.conceptNote;

// ---- Scroll scenes ----
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const tall = matchMedia('(max-aspect-ratio: 4/5)');
const lite = navigator.connection?.saveData;
const clamp = (n, a = 0, b = 1) => Math.min(b, Math.max(a, n));

class Scene {
  constructor(el) {
    this.el = el; this.name = el.dataset.scene; this.stage = $('.stage', el);
    this.beats = $$('.beat', el).map(b => ({ b, from: +b.dataset.from, to: +b.dataset.to }));
    this.now = calm ? 1 : 0; this.ready = false;
    if (calm) el.classList.add('still');
    new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { o.disconnect(); this.load(); } }, { rootMargin: '150% 0px' }).observe(el);
    tall.addEventListener('change', () => this.ready && this.load());
  }
  load() {
    this.ready = true;
    const key = tall.matches ? 'm' : 'd';
    const count = window.MEDIA?.scenes?.[this.name]?.[key];
    this.stage.textContent = ''; this.video = this.canvas = null; this.shown = -1;
    count ? this.loadFrames(key, count) : this.loadVideo(SOURCES.scenes[this.name][key]);
  }
  // Prepared stills: exact and smooth on every phone
  loadFrames(key, count) {
    this.canvas = document.createElement('canvas'); this.ctx = this.canvas.getContext('2d', { alpha: false });
    this.stage.append(this.canvas);
    const frames = this.frames = Array(count).fill(null);
    // a coarse pass first so scrolling responds at once, then the gaps
    const order = [];
    const add = i => { if (!order.includes(i)) order.push(i); };
    if (calm) add(count - 1);
    else { add(0); for (const step of lite ? [12, 4] : [12, 4, 1]) for (let i = 0; i < count; i += step) add(i); add(count - 1); }
    let next = 0;
    const pull = () => {
      if (next >= order.length || this.frames !== frames) return;
      const i = order[next++], img = new Image();
      img.onload = () => { frames[i] = img; if (this.frames === frames) { this.shown = -1; wake(); } pull(); };
      img.onerror = pull;
      img.src = `media/frames/${this.name}/${key}/${String(i + 1).padStart(3, '0')}.webp`;
    };
    for (let k = 0; k < 6; k++) pull();
    this.resize();
  }
  // Before 'npm run media' has been run: stream the clip and seek it
  loadVideo(c) {
    const v = this.video = document.createElement('video');
    Object.assign(v, { muted: true, playsInline: true, preload: 'auto', src: c.url });
    this.clip = c; this.stage.append(v);
    v.addEventListener('loadeddata', () => { this.shown = -1; wake(); });
    v.addEventListener('seeked', wake);
  }
  resize() {
    if (!this.canvas) return;
    const w = this.stage.clientWidth, h = this.stage.clientHeight, r = Math.min(devicePixelRatio || 1, 2);
    if (this.canvas.width === Math.round(w * r) && this.canvas.height === Math.round(h * r)) return;
    this.canvas.width = Math.round(w * r); this.canvas.height = Math.round(h * r); this.shown = -1;
  }
  tick() {
    const box = this.el.getBoundingClientRect();
    if (box.bottom < -200 || box.top > innerHeight + 200) return false;
    const goal = calm ? 1 : clamp(-box.top / (box.height - innerHeight));
    const gap = goal - this.now;
    this.now = Math.abs(gap) < 0.0006 ? goal : this.now + gap * 0.16;
    this.paint();
    for (const { b, from, to } of this.beats) {
      const o = clamp(Math.min(from ? (this.now - from) / 0.06 + 1 : 1, (to - this.now) / 0.06 + 1));
      b.style.opacity = o; b.style.visibility = o > 0.02 ? 'visible' : 'hidden';
    }
    return this.now !== goal;
  }
  paint() {
    if (this.canvas) {
      const want = Math.round(this.now * (this.frames.length - 1));
      let i = -1;
      for (let d = 0; d < this.frames.length && i < 0; d++) i = this.frames[want - d] ? want - d : this.frames[want + d] ? want + d : -1;
      if (i < 0 || i === this.shown) return;
      this.shown = i;
      const m = this.frames[i], { width: W, height: H } = this.canvas, s = Math.max(W / m.width, H / m.height);
      this.ctx.drawImage(m, (W - m.width * s) / 2, (H - m.height * s) / 2, m.width * s, m.height * s);
    } else if (this.video?.readyState >= 1 && !this.video.seeking) {
      const t = this.clip.start + this.now * Math.min(this.clip.len, this.video.duration - 0.05);
      if (Math.abs(this.video.currentTime - t) > 0.02) this.video.currentTime = t;
    }
  }
}
let queued = false;
function wake() { if (!queued) { queued = true; requestAnimationFrame(loop); } }
function loop() { queued = false; if (scenes.map(s => s.tick()).some(Boolean)) wake(); }
const scenes = $$('[data-scene]').map(el => new Scene(el));
const bar = $('.bar');
const onScroll = () => { bar.classList.toggle('solid', scrollY > innerHeight * 0.5); wake(); };
addEventListener('scroll', onScroll, { passive: true });
addEventListener('resize', () => { scenes.forEach(s => s.resize()); wake(); });
onScroll();

// ---- Services ----
const photo = $('#svc-img'), cta = $('#svc-cta'), select = $('#service');
const photoSrc = n => window.MEDIA?.photos?.[n] ? `media/photos/${n}.webp` : `${SOURCES.photos[n]}?auto=compress&cs=tinysrgb&w=1400&h=1050&fit=crop`;
photo.src = photoSrc('ceiling');
cta.dataset.service = 'False ceiling';
$$('.svc button').forEach(btn => btn.addEventListener('click', () => {
  $$('.svc').forEach(s => { const on = s.contains(btn); s.classList.toggle('on', on); $('button', s).setAttribute('aria-expanded', on); });
  const pre = new Image();
  pre.onload = pre.onerror = () => { photo.src = pre.src; photo.style.animation = 'none'; void photo.offsetWidth; photo.style.animation = ''; };
  pre.src = photoSrc(btn.dataset.pick);
  cta.dataset.service = btn.dataset.service;
  cta.textContent = `Get a quote for ${btn.textContent.startsWith('TV') ? btn.textContent : btn.textContent.toLowerCase()}`;
}));
$$('a[data-service]').forEach(a => a.addEventListener('click', () => { select.value = a.dataset.service; }));

// ---- Lead form ----
const form = $('#lead'), status = $('#status'), send = $('#send');
if (SITE.leadEndpoint) send.textContent = 'Send enquiry';
const digits = s => s.replace(/\D/g, '');
const checks = {
  service: v => v ? '' : 'Choose what you need.',
  name: v => v.trim() ? '' : 'Enter your name.',
  phone: v => /^\d{10,15}$/.test(digits(v)) ? '' : 'Enter a phone number with at least 10 digits.'
};
const check = id => {
  const f = form.elements[id], msg = checks[id](f.value), e = $(`#${id}-e`);
  e.textContent = msg; f.setAttribute('aria-invalid', !!msg); f.setAttribute('aria-describedby', e.id);
  return !msg;
};
Object.keys(checks).forEach(id => {
  const f = form.elements[id];
  f.addEventListener('change', () => check(id));
  // clear an error while typing, so the button doesn't move under the click that follows
  f.addEventListener('input', () => { if (f.getAttribute('aria-invalid') === 'true' && !checks[id](f.value)) check(id); });
});
form.addEventListener('submit', async ev => {
  ev.preventDefault();
  const bad = Object.keys(checks).filter(id => !check(id));
  if (bad.length) { form.elements[bad[0]].focus(); return; }
  const d = Object.fromEntries(new FormData(form));
  if (d.website) return; // filled only by bots
  delete d.website;
  const text = ['Hello Philips Interio, I would like a quote.', '', `Service: ${d.service}`, `Name: ${d.name}`, `Phone: ${d.phone}`,
    ...(d.place ? [`Location: ${d.place}`] : []), ...(d.size ? [`Size: ${d.size}`] : []), ...(d.note ? [`Details: ${d.note}`] : [])].join('\n');
  if (SITE.leadEndpoint) {
    send.disabled = true; status.textContent = 'Sending…';
    try {
      const r = await fetch(SITE.leadEndpoint, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...d, page: location.href, sentAt: new Date().toISOString() }) });
      if (!r.ok) throw 0;
      status.textContent = 'Enquiry sent. We’ll call you back on the number you gave.'; form.reset(); send.disabled = false; return;
    } catch {
      send.disabled = false;
      status.innerHTML = `That didn’t go through. <a href="${waLink(text).replace(/"/g, '%22')}" target="_blank" rel="noopener">Send it on WhatsApp instead</a>.`; return;
    }
  }
  const url = waLink(text);
  if (!open(url, '_blank')) location.href = url;
  status.textContent = 'WhatsApp is open with your details filled in. Press send there to finish.';
});

// The floating WhatsApp button steps aside while the form is on screen
new IntersectionObserver(e => $('.wa-float').classList.toggle('away', e[0].isIntersecting), { rootMargin: '-40% 0px 0px' }).observe($('#quote'));
