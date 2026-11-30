/* GRAZIE — coming soon · OPTION 3 interactions (full sentence kinetic type) */
{
  document.documentElement.classList.add('js');
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Kinetic type ----------
     Plays on a loop from the moment the page opens. Each phrase takes a turn
     in the middle of the screen and multiplies (rows sweeping across, or a
     stack running up and down), then the whole sentence builds line by line
     into the Figma layout, the wax seal lands on it, it holds, and it loops. */
  const hero = document.querySelector('.hero');
  const grid = document.getElementById('kGrid');
  const stage = document.getElementById('kStage');
  const stamp = document.getElementById('stamp');
  const stampImg = stamp.querySelector('img');
  const address = document.querySelector('.address');
  // The sentence, in the line breaks used on the Figma board
  const LINES = [
    'NEIGHBOURHOOD DELI,', 'SPECIALITY GROCER,', 'EVERYDAY ESSENTIALS,',
    'GOURMET GOODS,', 'COFFEE, SANDOS &', 'EVERYTHING YOU DIDN’T', 'KNOW YOU NEEDED.'
  ];
  const SPEED = 1.15;   // raise to play faster, lower to play slower
  const HOLD_MS = 3000; // how long the finished sentence stays up

  const IN = 'cubic-bezier(.16, 1, .3, 1)';
  const SWEEP = 'cubic-bezier(.7, 0, .2, 1)';
  const OUT = 'cubic-bezier(.7, 0, .84, 0)';
  const t = ms => ms / SPEED;
  const wait = ms => new Promise(r => setTimeout(r, t(ms)));
  const css = () => getComputedStyle(hero);
  const lh = () => parseFloat(css().lineHeight);
  const fs = () => parseFloat(css().fontSize);
  // Reads the board's text top (--ktop, e.g. -21px at 1440 wide) in real pixels
  const topProbe = document.createElement('div');
  topProbe.style.cssText = 'position:absolute;left:0;width:0;height:0;top:var(--ktop);visibility:hidden';
  hero.append(topProbe);
  const top0 = () => topProbe.offsetTop;

  function anim(el, frames, ms, easing, delay = 0) {
    return el.animate(frames, { duration: t(ms), delay: t(delay), easing, fill: 'both' }).finished;
  }
  function line(text, y, echo = false) {
    const el = document.createElement('div');
    el.className = 'k-line' + (echo ? ' is-echo' : '');
    el.style.top = (y - lh() / 2) + 'px';
    const span = document.createElement('span');
    span.textContent = text;
    el.append(span);
    stage.append(el);
    return el;
  }
  const up = (el, ms = 460, delay = 0) =>
    anim(el.firstChild, [{ transform: 'translateY(100%)' }, { transform: 'translateY(0)' }], ms, IN, delay);
  const away = (el, ms = 360, delay = 0) =>
    anim(el.firstChild, [{ transform: 'translateY(0)' }, { transform: 'translateY(-100%)' }], ms, OUT, delay);

  // Bring a phrase into the middle, pushing the previous one up and out
  async function enter(text, prev) {
    const el = line(text, hero.clientHeight / 2);
    await Promise.all([prev ? away(prev) : null, up(el, 460, prev ? 90 : 0)]);
    if (prev) prev.remove();
    return el;
  }

  // Effect A: copies sweep in as rows from alternate sides, drift, sweep out
  async function rows(text) {
    const H = hero.clientHeight, W = hero.clientWidth, L = lh(), mid = H / 2;
    const count = Math.ceil(H / L / 2) + 1, list = [];
    for (let k = -count; k <= count; k++) {
      if (!k) continue;
      const row = document.createElement('div');
      row.className = 'k-row';
      row.style.top = (mid - L / 2 + k * L) + 'px';
      const span = document.createElement('span');
      span.textContent = Array(8).fill(text).join(' ');
      row.append(span);
      grid.append(row);
      list.push({ span, k });
    }
    list.sort((a, b) => Math.abs(a.k) - Math.abs(b.k));
    const pos = list.map(({ span, k }) => -(span.offsetWidth - W) / 2 + (k % 2 ? -30 : 30));
    await Promise.all(list.map(({ span, k }, i) => anim(span,
      [{ transform: `translateX(${k % 2 ? W : -span.offsetWidth}px)` }, { transform: `translateX(${pos[i]}px)` }],
      540, SWEEP, i * 28)));
    await Promise.all(list.map(({ span, k }, i) => anim(span,
      [{ transform: `translateX(${pos[i]}px)` }, { transform: `translateX(${pos[i] + (k % 2 ? -50 : 50)}px)` }],
      420, 'linear')));
    await Promise.all(list.map(({ span, k }, i) => anim(span,
      [{ transform: `translateX(${pos[i] + (k % 2 ? -50 : 50)}px)` }, { transform: `translateX(${k % 2 ? -span.offsetWidth : W}px)` }],
      460, SWEEP, (list.length - 1 - i) * 24)));
    grid.replaceChildren();
  }

  // Effect B: copies stack above and below, then collapse back
  async function stack(text) {
    const H = hero.clientHeight, L = lh(), mid = H / 2;
    const count = Math.ceil(H / L / 2) + 1, echoes = [];
    for (let k = 1; k <= count; k++) echoes.push(line(text, mid - k * L, true), line(text, mid + k * L, true));
    await Promise.all(echoes.map((el, i) => up(el, 420, Math.floor(i / 2) * 55)));
    await wait(320);
    await Promise.all(echoes.slice().reverse().map((el, i) => away(el, 320, Math.floor(i / 2) * 45)));
    echoes.forEach(el => el.remove());
  }

  // The full sentence builds into the board layout
  function layout() {
    const L = lh(), top = top0();
    return LINES.map((_, i) => top + i * L + L / 2);
  }
  function placeStamp(ys) {
    // Figma: seal centre sits 181.59px right of centre and 30px below the middle of "COFFEE, SANDOS &"
    const f = fs();
    stamp.style.left = (hero.clientWidth / 2 + f * 2.27) + 'px';
    stamp.style.top = (ys[4] + f * 0.38) + 'px';
  }
  async function sentence(prev) {
    if (prev) { await away(prev); prev.remove(); }
    const ys = layout();
    const lines = LINES.map((w, i) => line(w, ys[i]));
    placeStamp(ys);
    await Promise.all(lines.map((el, i) => up(el, 520, i * 90)));
    await anim(stampImg, [
      { opacity: 0, transform: 'rotate(-24deg) scale(1.9)' },
      { opacity: 1, offset: .6 },
      { opacity: 1, transform: 'rotate(-5.04deg) scale(1)' }
    ], 600, 'cubic-bezier(.3, 1.5, .5, 1)');
    // Only now that everything has stopped moving, the address pops in
    await anim(address, [
      { opacity: 0, transform: 'translateX(-50%) translateY(14px) scale(.9)' },
      { opacity: 1, transform: 'translateX(-50%) translateY(0) scale(1)' }
    ], 520, 'cubic-bezier(.3, 1.5, .5, 1)');
    await wait(HOLD_MS);
    await Promise.all([
      anim(address, [{ opacity: 1, transform: 'translateX(-50%) translateY(0) scale(1)' }, { opacity: 0, transform: 'translateX(-50%) translateY(8px) scale(.96)' }], 300, OUT),
      anim(stampImg, [{ opacity: 1, transform: 'rotate(-5.04deg) scale(1)' }, { opacity: 0, transform: 'rotate(-5.04deg) scale(.6)' }], 300, OUT),
      ...lines.map((el, i) => away(el, 420, i * 55))
    ]);
    lines.forEach(el => el.remove());
  }

  function showStatic() {
    stage.replaceChildren();
    const ys = layout();
    LINES.forEach((w, i) => line(w, ys[i]));
    placeStamp(ys);
    stampImg.style.opacity = 1;
  }

  async function loop() {
    for (;;) {
      try {
        let el = null;
        for (let i = 0; i < LINES.length - 1; i++) {
          el = await enter(LINES[i], el);
          await (i % 2 ? stack(LINES[i]) : rows(LINES[i]));
        }
        el = await enter(LINES[LINES.length - 1], el);
        await wait(250);
        await sentence(el);
        await wait(200);
      } catch (e) {
        grid.replaceChildren(); stage.replaceChildren();
        await wait(300);
      }
    }
  }

  const ready = document.fonts ? document.fonts.ready : Promise.resolve();
  ready.then(() => {
    if (reduceMotion) { showStatic(); addEventListener('resize', showStatic); }
    else loop();
  });

  /* ---------- Scroll effects ----------
     The wax seal turns slowly as you scroll; the hero's shadow fades away
     as the footer finishes revealing. */
  const footer = document.querySelector('.footer');
  const SPIN_PER_PX = 0.2;   // degrees of spin per pixel scrolled
  let ticking = false;

  function onScroll() {
    if (!reduceMotion) stamp.style.setProperty('--spin', (scrollY * SPIN_PER_PX) + 'deg');
    const r = hero.getBoundingClientRect();
    const revealed = (innerHeight - r.bottom) / footer.offsetHeight;
    hero.style.setProperty('--lift', Math.min(1, Math.max(0, 1 - revealed)).toFixed(3));
    ticking = false;
  }
  addEventListener('scroll', () => {
    if (!ticking) { ticking = true; requestAnimationFrame(onScroll); }
  }, { passive: true });
  onScroll();

  /* ---------- Footer reveal ---------- */
  const revealObserver = new IntersectionObserver(entries => {
    for (const e of entries) {
      if (e.isIntersecting) { e.target.classList.add('is-in'); revealObserver.unobserve(e.target); }
    }
  }, { threshold: 0.2 });
  document.querySelectorAll('.reveal').forEach(el => revealObserver.observe(el));

  /* ---------- Newsletter sign-up ----------
     Not connected yet. When the client picks a provider (Mailchimp, Klaviyo, Kit…),
     put its form endpoint in NEWSLETTER_URL and the form will post to it. */
  const NEWSLETTER_URL = '';
  const form = document.getElementById('signup');
  const input = document.getElementById('email');
  const msg = document.getElementById('signupMsg');

  form.addEventListener('submit', async e => {
    e.preventDefault();
    const email = input.value.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      msg.textContent = 'PLEASE ENTER A VALID EMAIL ADDRESS.';
      input.focus();
      return;
    }
    if (NEWSLETTER_URL) {
      try {
        await fetch(NEWSLETTER_URL, { method: 'POST', mode: 'no-cors', body: new FormData(form) });
      } catch (err) {
        msg.textContent = 'SOMETHING WENT WRONG. PLEASE TRY AGAIN.';
        return;
      }
    }
    form.classList.add('is-done');
    msg.textContent = 'GRAZIE. YOU’RE ON THE LIST.';
  });
  input.addEventListener('input', () => { if (!form.classList.contains('is-done')) msg.textContent = ''; });
}
