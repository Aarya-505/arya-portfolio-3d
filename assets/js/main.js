(function () {
  "use strict";
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(pointer: fine)').matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

  /* ---------- Navbar ---------- */
  const nav = $('.nav');
  const links = $$('.nav-links a');
  const toggle = $('.nav-toggle');
  const menu = $('.nav-links');
  window.addEventListener('scroll', () => nav.classList.toggle('scrolled', window.scrollY > 30), { passive: true });
  toggle.addEventListener('click', () => {
    const open = menu.classList.toggle('open');
    toggle.classList.toggle('open', open);
    toggle.setAttribute('aria-expanded', open);
  });
  links.forEach(a => a.addEventListener('click', () => { menu.classList.remove('open'); toggle.classList.remove('open'); }));
  const sections = links.map(a => document.querySelector(a.getAttribute('href'))).filter(Boolean);
  const spy = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        links.forEach(a => a.classList.toggle('active', a.getAttribute('href') === '#' + e.target.id));
      }
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  sections.forEach(s => spy.observe(s));

  /* ---------- Typed roles ---------- */
  const typed = $('.typed');
  if (typed) {
    const words = JSON.parse(typed.dataset.words);
    if (reduceMotion) { typed.textContent = words[0]; }
    else {
      let w = 0, i = 0, del = false;
      (function tick() {
        const word = words[w];
        typed.textContent = word.slice(0, i);
        if (!del && i < word.length) { i++; setTimeout(tick, 70); }
        else if (!del) { del = true; setTimeout(tick, 1600); }
        else if (i > 0) { i--; setTimeout(tick, 35); }
        else { del = false; w = (w + 1) % words.length; setTimeout(tick, 300); }
      })();
    }
  }

  /* ---------- Reveal on scroll + counters ---------- */
  const counters = new WeakSet();
  function runCounter(el) {
    if (counters.has(el)) return; counters.add(el);
    const end = +el.dataset.count, suffix = el.dataset.suffix || '';
    if (reduceMotion) { el.textContent = end + suffix; return; }
    const t0 = performance.now(), dur = 1400;
    (function step(now) {
      const p = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(end * e) + suffix;
      if (p < 1) requestAnimationFrame(step);
    })(t0);
  }
  const io = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      e.target.classList.add('in');
      $$('[data-count]', e.target).forEach(runCounter);
      io.unobserve(e.target);
    });
  }, { threshold: 0.12 });
  $$('.reveal').forEach(el => io.observe(el));

  /* ---------- 3D tilt (portrait, stats, project cards) ---------- */
  function tilt(el, max, lift) {
    if (!finePointer || reduceMotion) return;
    el.addEventListener('pointermove', e => {
      const r = el.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
      el.style.transform = `perspective(1000px) rotateX(${(0.5 - py) * max}deg) rotateY(${(px - 0.5) * max}deg) translateZ(${lift}px)`;
      el.style.setProperty('--gx', (px * 100) + '%');
      el.style.setProperty('--gy', (py * 100) + '%');
    });
    el.addEventListener('pointerleave', () => { el.style.transform = ''; });
  }
  const portrait = $('.portrait');
  if (portrait) tilt(portrait, 16, 0);
  $$('.stat').forEach(el => tilt(el, 10, 0));
  $$('.p-card').forEach(el => tilt(el, 9, 6));

  /* ---------- Skills globe ---------- */
  const globe = $('.globe');
  if (globe) {
    const tags = $$('.tag', globe);
    const n = tags.length;
    const pts = tags.map((_, i) => {
      const y = 1 - (i / (n - 1)) * 2, r = Math.sqrt(1 - y * y), th = i * Math.PI * (3 - Math.sqrt(5));
      return { x: Math.cos(th) * r, y, z: Math.sin(th) * r };
    });
    let ax = 0.0025, ay = 0.004, dragging = false, lx = 0, ly = 0, R = 0;
    const size = () => { R = globe.clientWidth * 0.38; };
    size(); window.addEventListener('resize', size);
    function rotate(p, a, b) {
      const cy = Math.cos(b), sy = Math.sin(b), cx = Math.cos(a), sx = Math.sin(a);
      let x = p.x * cy + p.z * sy, z = -p.x * sy + p.z * cy, y = p.y;
      const y2 = y * cx - z * sx; z = y * sx + z * cx; y = y2;
      p.x = x; p.y = y; p.z = z;
    }
    function render() {
      pts.forEach((p, i) => {
        const s = (p.z + 2) / 3;
        tags[i].style.transform = `translate(-50%,-50%) translate3d(${p.x * R}px, ${p.y * R}px, 0) scale(${0.65 + s * 0.45})`;
        tags[i].style.opacity = (0.25 + s * 0.75).toFixed(2);
        tags[i].style.zIndex = Math.round(s * 100);
        tags[i].style.filter = p.z < -0.3 ? 'blur(1px)' : 'none';
      });
    }
    let visible = false;
    new IntersectionObserver(es => { visible = es[0].isIntersecting; }).observe(globe);
    (function spin() {
      if (visible) {
        if (!reduceMotion || dragging) pts.forEach(p => rotate(p, ax, ay));
        render();
        if (!dragging) { ax += (0.0025 - ax) * 0.02; ay += (0.004 - ay) * 0.02; }
      }
      requestAnimationFrame(spin);
    })();
    render();
    globe.addEventListener('pointerdown', e => { dragging = true; lx = e.clientX; ly = e.clientY; globe.setPointerCapture(e.pointerId); globe.style.cursor = 'grabbing'; });
    globe.addEventListener('pointermove', e => {
      if (!dragging) return;
      ay = (e.clientX - lx) * 0.006; ax = -(e.clientY - ly) * 0.006; lx = e.clientX; ly = e.clientY;
    });
    const stop = () => { dragging = false; globe.style.cursor = ''; };
    globe.addEventListener('pointerup', stop); globe.addEventListener('pointercancel', stop);
  }

  /* ---------- Project filters ---------- */
  const filters = $$('.filter');
  const cards = $$('.p-card');
  filters.forEach(btn => btn.addEventListener('click', () => {
    filters.forEach(b => b.classList.toggle('active', b === btn));
    const f = btn.dataset.filter;
    cards.forEach(c => {
      const show = f === '*' || c.dataset.cats.split(' ').includes(f);
      c.classList.toggle('hide', !show);
      if (show && !reduceMotion) { c.animate([{ opacity: 0, transform: 'perspective(1000px) rotateX(12deg) translateY(20px)' }, { opacity: 1, transform: 'none' }], { duration: 450, easing: 'cubic-bezier(.2,.8,.2,1)' }); }
    });
  }));

  /* ---------- Project modal ---------- */
  const data = JSON.parse($('#project-data').textContent);
  const modal = $('#modal');
  const stageImg = $('.m-stage img', modal), cap = $('.m-cap', modal), thumbs = $('.m-thumbs', modal);
  let cur = null, idx = 0, lastFocus = null;
  function show(i) {
    idx = (i + cur.imgs.length) % cur.imgs.length;
    stageImg.src = cur.imgs[idx][0]; stageImg.alt = cur.imgs[idx][1];
    cap.textContent = `${cur.imgs[idx][1]}  ·  ${idx + 1} / ${cur.imgs.length}`;
    $$('button', thumbs).forEach((b, j) => b.classList.toggle('on', j === idx));
  }
  function open(key) {
    cur = data[key]; if (!cur) return;
    lastFocus = document.activeElement;
    $('.m-cat', modal).textContent = cur.cat + '  ·  ' + cur.year;
    $('.m-title', modal).innerHTML = cur.title;
    $('.m-org', modal).innerHTML = cur.org;
    $('.m-desc', modal).innerHTML = cur.desc;
    $('.m-points', modal).innerHTML = (cur.points || []).map(p => `<li>${p}</li>`).join('');
    $('.m-tags', modal).innerHTML = cur.tags.map(t => `<span>${t}</span>`).join('');
    $('.m-links', modal).innerHTML = (cur.links || []).map(l => `<a class="btn btn-ghost btn-sm" href="${l[0]}" target="_blank" rel="noopener">${l[2]} ↗</a>`).join('');
    thumbs.innerHTML = cur.imgs.map((im, j) => `<button type="button" aria-label="Show image ${j + 1}"><img src="${im[0]}" alt=""></button>`).join('');
    $$('button', thumbs).forEach((b, j) => b.addEventListener('click', () => show(j)));
    const multi = cur.imgs.length > 1;
    $$('.m-nav', modal).forEach(b => b.style.display = multi ? '' : 'none');
    show(0);
    modal.classList.add('open'); modal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    $('.m-close', modal).focus();
  }
  function close() {
    modal.classList.remove('open'); modal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    if (lastFocus) lastFocus.focus();
  }
  cards.forEach(c => {
    c.addEventListener('click', () => open(c.dataset.key));
    c.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(c.dataset.key); } });
  });
  $('.m-close', modal).addEventListener('click', close);
  $('.modal-backdrop', modal).addEventListener('click', close);
  $('.m-prev', modal).addEventListener('click', () => show(idx - 1));
  $('.m-next', modal).addEventListener('click', () => show(idx + 1));
  document.addEventListener('keydown', e => {
    if (!modal.classList.contains('open')) return;
    if (e.key === 'Escape') close();
    if (e.key === 'ArrowLeft') show(idx - 1);
    if (e.key === 'ArrowRight') show(idx + 1);
  });
  let sx = null;
  $('.m-stage', modal).addEventListener('touchstart', e => { sx = e.touches[0].clientX; }, { passive: true });
  $('.m-stage', modal).addEventListener('touchend', e => {
    if (sx === null) return; const dx = e.changedTouches[0].clientX - sx;
    if (Math.abs(dx) > 40) show(idx + (dx < 0 ? 1 : -1)); sx = null;
  });

  /* ---------- Contact form (Netlify Forms) ---------- */
  const form = $('#contact-form');
  if (form) {
    const status = $('.form-status', form), btn = $('button[type="submit"]', form);
    const say = (cls, html) => { status.className = 'form-status ' + cls; status.innerHTML = html; };
    form.addEventListener('submit', e => {
      e.preventDefault();
      say('wait', 'Sending...'); btn.disabled = true;
      fetch('/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams(new FormData(form)).toString()
      }).then(res => {
        if (!res.ok) throw new Error('The message could not be sent (error ' + res.status + ').');
        say('ok', 'Your message has been sent. Thank you!'); form.reset();
      }).catch(err => {
        say('err', (err.message || 'The message could not be sent.') + ' You can also email me at <a href="mailto:aryamandke5@gmail.com"><u>aryamandke5@gmail.com</u></a>.');
      }).finally(() => { btn.disabled = false; });
    });
  }

  $('#year').textContent = new Date().getFullYear();
})();
