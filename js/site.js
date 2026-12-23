(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];

  /* menu */
  const nav = $('#nav'), burger = $('#burger'), menu = $('#navMenu');
  const setMenu = open => { menu.classList.toggle('is-open', open); document.documentElement.classList.toggle('has-menu', open); burger.setAttribute('aria-expanded', open); };
  const scrolled = () => nav.classList.toggle('is-scrolled', scrollY > 8);
  addEventListener('scroll', scrolled, { passive: true }); scrolled();
  burger.addEventListener('click', () => setMenu(!menu.classList.contains('is-open')));
  const sub = $('.has-sub'), subBtn = $('.sub-toggle');
  const setSub = open => { sub.classList.toggle('is-open', open); subBtn.setAttribute('aria-expanded', open); };
  subBtn.addEventListener('click', () => setSub(!sub.classList.contains('is-open')));
  menu.addEventListener('click', e => { if (e.target.closest('a')) { setMenu(false); setSub(false); } });
  document.addEventListener('click', e => { if (!sub.contains(e.target)) setSub(false); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') { setSub(false); setMenu(false); } });

  /* hero band: each note on the left turns into its counterpart on the right; a pair shares one width, so the lanes stay in step */
  const chaos = $('[data-track=chaos]'), order = $('[data-track=order]');
  if (chaos && order) {
    const phone = '<svg viewBox="0 0 24 24"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2Z"/></svg>';
    const items = [
      [238, 'sticky', '<p class="hand">Revin eu cu prețul!</p>',
        'cal', '<span class="cal"><span>JOI</span>12</span><div><b>De trimis prețul</b><small>reamintire la 10:00</small></div>'],
      [232, 'chat', '<p>Bună ziua, cât costă?<small>vineri, 09:12<svg viewBox="0 0 20 12"><path d="m1.5 6.5 4 4 8-9M9 9l1.5 1.5 8-9"/></svg></small></p>',
        'offer', '<span class="doc"></span><div><b>Ofertă nr. 214</b><small>Amenajare birouri</small><span class="pl">Trimisă</span></div>'],
      [248, 'call', '<i>' + phone + '<em>3</em></i><div><b>Apeluri pierdute</b><small>Număr necunoscut</small></div>',
        'push', '<i><svg><use href="/assets/img/sw-mark.svg#sw-mark"/></svg></i><div><small>Cerere nouă, acum</small><b>Clădire de birouri</b><small>Client din Codlea</small></div>'],
      [268, 'book', '<p class="hand">14:00 meeting client 1<br>14:00 meeting client 2</p>',
        'slots', '<div><b>Joi</b> <small style="display:inline">client 1 la 14, client 2 la 15</small></div><div class="slots"><span>13</span><span class="on">14</span><span class="on">15</span><span>16</span></div>'],
      [250, 'files', '<span>oferta.docx</span><span>oferta_v3_final.docx</span><span>oferta_FINAL_bun.docx</span>',
        'client', '<span class="av">PB</span><div><b>Pensiune, Bran</b><small>Fișa clientului</small><div class="tags"><span>1 ofertă</span><span>2 lucrări</span></div></div>'],
      [262, 'mail', '<div><b>Cerere de ofertă</b><small>Necitit</small></div>',
        'owner', '<span class="av">✓</span><div><b>Cerere preluată</b><small>la 4 minute de la primire</small></div>'],
      [240, 'book', '<p class="hand">Ghimbav: ce a rămas de făcut?</p>',
        'prog', '<div><b>Lucrare Ghimbav</b><small>Etapa 2 din 3</small></div><div class="pbar"><span class="ok"></span><span class="now"></span><span></span></div>'],
    ];
    const fill = (el, side, a) => { const h = items.map(i => `<div class="it ${side} ${side}--${i[a]}" style="--w:${i[0]}px">${i[a + 1]}</div>`).join(''); el.innerHTML = h + h; };
    fill(chaos, 'nt', 1);
    fill(order, 'sy', 3);
  }

  /* reveal */
  if (!reduce && 'IntersectionObserver' in window) {
    document.documentElement.classList.add('js-reveal');
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
    }), { rootMargin: '0px 0px -8% 0px' });
    $$('.reveal').forEach(el => io.observe(el));
  }

  /* lay out the sections below one by one after load; all at once at the first touch, so links land right */
  const root = document.documentElement, all = () => root.classList.add('all');
  const later = [...document.querySelectorAll('main>section:nth-of-type(n+4),#exemplu,.po-end>.contact,.footer')];
  const idle = f => window.requestIdleCallback ? requestIdleCallback(f, { timeout: 400 }) : setTimeout(f, 60);
  const next = () => { const s = later.shift(); if (s) { s.classList.add('in'); idle(next); } else all(); };
  if (location.hash) all();
  else {
    addEventListener('load', () => idle(next));
    ['pointerdown', 'touchstart', 'keydown', 'wheel'].forEach(e => addEventListener(e, all, { once: true, passive: true, capture: true }));
  }

  /* a list and the picture it explains: one pair lit at a time, by itself until touched */
  $$('[data-tour]').forEach(t => {
    const b = $$('button[data-k]', t), parts = $$('mark[data-k],g[data-k]', t);
    const pick = i => { b.forEach((x, n) => x.setAttribute('aria-pressed', n === i)); parts.forEach(x => x.classList.toggle('on', +x.dataset.k === i)); };
    let i = 0, timer;
    pick(0);
    b.forEach((x, n) => x.addEventListener('click', () => { clearInterval(timer); timer = -1; pick(n); }));
    if (!reduce) new IntersectionObserver(e => {
      if (timer === -1) return;
      clearInterval(timer);
      if (e[e.length - 1].isIntersecting) timer = setInterval(() => { if (!t.getAnimations({ subtree: true }).some(a => a.playState === 'running')) pick(i = (i + 1) % b.length); }, 2600);
    }, { threshold: .35 }).observe(t);
  });

  /* sketches draw themselves, a prepared answer writes itself, once they are in view */
  if (!reduce) {
    $$('.ml__d p').forEach(p => { p.innerHTML = p.textContent.split(' ').map((w, i) => `<span style="--d:${i * 55}ms">${w}</span>`).join(' '); });
    const go = new IntersectionObserver(e => e.forEach(x => { if (x.isIntersecting) { go.unobserve(x.target); x.target.classList.add('go'); } }), { threshold: .3 });
    $$('.fl,.ml,.ml__d').forEach(s => {
      ($$('g[data-k]', s).length && s.matches('.fl') ? [s, ...$$('g[data-k]', s)] : [s]).forEach(g => { const l = [...g.children].filter(x => x.matches('path,text')), t = Math.min(110, 1300 / l.length); l.forEach((x, i) => x.style.setProperty('--d', Math.round(i * t) + 'ms')); });
      $$('mark,.ml__l li', s).forEach((x, i) => x.style.setProperty('--d', (x.matches('mark') ? i * 260 : (i - 4) * 260 + 180) + 'ms'));
      s.classList.add('wait'); go.observe(s);
    });
  }

  /* real sites scroll inside the laptop, one after the other; again when pointed at */
  const sites = reduce ? [] : $$('.laptop img[data-long]');
  if (sites.length) {
    const seen = new Set(), done = new Set(); let busy = false;
    const run = async img => {
      if (img.anim) return;
      img.anim = true;
      const long = new Image(); long.src = img.dataset.long; long.className = 'laptop__l'; long.alt = '';
      try { await long.decode(); } catch { img.anim = false; return; }
      img.after(long);
      const d = long.offsetHeight - img.offsetHeight;
      await long.animate([{ transform: 'none' }, { transform: `translateY(${-d}px)`, offset: .8 }, { transform: `translateY(${-d}px)`, offset: .86 }, { transform: 'none' }], { duration: 7000, easing: 'ease-in-out' }).finished.catch(() => {});
      long.remove(); img.anim = false;
    };
    const next = async () => {
      if (busy) return;
      const img = sites.find(x => seen.has(x) && !done.has(x));
      if (!img) return;
      busy = true; done.add(img); await run(img); busy = false; next();
    };
    const o = new IntersectionObserver(e => { e.forEach(x => seen[x.isIntersecting ? 'add' : 'delete'](x.target)); next(); }, { threshold: .6 });
    sites.forEach(x => { o.observe(x); x.closest('a').addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') run(x); }); });
  }

  /* what a year of the plan delivers, month by month */
  const yr = $('#an');
  if (yr) {
    const range = $('input', yr), out = k => $(`[data-yr=${k}]`, yr);
    const show = m => {
      const luni = m === 1 ? 'o lună' : m + ' luni';
      out('luni').textContent = luni; out('art').textContent = m * 2; out('aut').textContent = (m ? 1 + Math.floor((m - 1) / 3) : 0); out('int').textContent = m;
      yr.style.setProperty('--m', m); range.setAttribute('aria-valuetext', luni);
    };
    let timer;
    range.addEventListener('input', () => { clearInterval(timer); show(Math.max(1, +range.value)); });
    if (!reduce) {
      let m = 1; show(1);
      new IntersectionObserver((e, o) => { if (e.some(x => x.isIntersecting)) { o.disconnect(); timer = setInterval(() => { show(++m); if (m >= 12) clearInterval(timer); }, 190); } }, { threshold: .25 }).observe(yr);
    }
  }

  /* copy link in articles */
  const copy = $('#copyLink');
  if (copy) copy.addEventListener('click', () => navigator.clipboard.writeText(location.href).then(() => {
    const l = $('.lbl', copy), t = l.textContent;
    l.textContent = copy.dataset.done; setTimeout(() => { l.textContent = t; }, 2000);
  }));

  /* the campaign parameters follow the visitor from page to page through the links, nothing is stored */
  const q = new URLSearchParams(location.search), camp = new URLSearchParams();
  for (const k of ['gclid', 'gbraid', 'wbraid', 'utm_source', 'utm_medium', 'utm_campaign', 'utm_term']) if (q.get(k)) camp.set(k, q.get(k).slice(0, 200));
  if (camp.size) document.addEventListener('click', e => {
    const a = e.target.closest('a[href]');
    if (!a || a.origin !== location.origin || a.getAttribute('href')[0] === '#') return;
    const u = new URL(a.href); camp.forEach((v, k) => u.searchParams.set(k, v)); a.href = u;
  }, true);

  /* phone: action bar between the first screen and the form */
  const bar = $('#actBar'), contact = $('#contact');
  if (bar && contact) {
    const root = document.documentElement, place = () => {
      const r = contact.getBoundingClientRect(), on = scrollY > 480 && r.top > innerHeight * .85;
      bar.classList.toggle('is-on', on); root.classList.toggle('has-actbar', on);
      root.classList.toggle('at-form', r.top <= innerHeight * .85 && r.bottom > innerHeight * .3);
    };
    addEventListener('scroll', place, { passive: true }); addEventListener('resize', place); place();
  }

  /* contact form */
  const form = $('#contactForm');
  if (!form) return;
  const status = $('#formStatus'), t0 = Date.now(), f = form.elements;
  const say = (t, c = '') => { status.textContent = t; status.className = 'form__status ' + c; };
  const rules = [
    [f.nume, v => /^[\p{L} .'-]{2,}$/u.test(v), v => v ? 'Numele poate conține doar litere, spații și cratimă.' : 'Completați numele.'],
    [f.telefon, v => /^(0\d{9}|(\+|00)\d{8,15})$/.test(v.replace(/[^\d+]/g, '')), v => v ? 'Numărul trebuie să aibă 10 cifre, de exemplu 0722 123 456.' : 'Completați numărul de telefon.'],
    [f.email, v => !v || /^[^\s@]+@[^\s@]+\.[A-Za-z]{2,}$/.test(v), () => 'Adresa trebuie să fie de forma nume@firma.ro.'],
    [f.consimtamant, () => f.consimtamant.checked, () => 'Bifați acordul pentru prelucrarea datelor.'],
  ];
  // the message sits under its own field; an empty one clears the mark
  const mark = (el, t) => {
    const l = el.closest('label'), host = el.type === 'checkbox' ? l.parentNode : l;
    let m = $('[data-err=' + el.name + ']', form);
    if (!t) { if (m) m.remove(); el.removeAttribute('aria-invalid'); el.removeAttribute('aria-describedby'); return; }
    if (!m) { m = document.createElement('span'); m.className = 'form__err'; m.dataset.err = el.name; m.id = 'err-' + el.name; host.insertBefore(m, host === l ? null : l.nextSibling); }
    m.textContent = t; el.setAttribute('aria-invalid', 'true'); if (host !== l) el.setAttribute('aria-describedby', m.id);
  };
  const test = ([el, ok, msg]) => { const v = el.value.trim(), good = ok(v); mark(el, good ? '' : msg(v)); return good; };
  rules.forEach(r => {
    const el = r[0];
    el.addEventListener('change', () => { if (el.value.trim() || el.hasAttribute('aria-invalid')) test(r); });
    el.addEventListener('input', () => { if (el.hasAttribute('aria-invalid') && r[1](el.value.trim())) mark(el); });
  });
  f.mesaj.addEventListener('input', () => mark(f.mesaj));
  const loadCaptcha = () => {
    if (loadCaptcha.done) return; loadCaptcha.done = true;
    const s = document.createElement('script');
    s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js'; s.async = true;
    s.onerror = () => { loadCaptcha.failed = true; };
    document.head.appendChild(s);
  };
  form.addEventListener('focusin', loadCaptcha, { once: true });
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(([x]) => { if (x.isIntersecting) { io.disconnect(); loadCaptcha(); } }, { rootMargin: '300px' });
    io.observe(form);
  }
  const token = () => { const t = $('[name=cf-turnstile-response]', form); return t && t.value; };
  // on a slow connection the check can finish after the visitor presses the button
  const captcha = async () => { loadCaptcha(); for (let i = 0; i < 50 && !token() && !loadCaptcha.failed; i++) await new Promise(r => setTimeout(r, 200)); return token(); };
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const bad = rules.filter(r => !test(r));
    if (bad.length) { say(bad.length > 1 ? 'Corectați câmpurile marcate cu roșu.' : 'Corectați câmpul marcat cu roșu.', 'is-err'); bad[0][0].focus(); return; }
    const b = $('button[type=submit]', form), l = $('.btn__t', b), t = l.textContent;
    b.disabled = true; l.textContent = 'Se trimite'; say('');
    if (!await captcha()) {
      say(loadCaptcha.failed ? 'Verificarea anti-spam nu s-a încărcat. Sunați-ne sau scrieți-ne pe WhatsApp la 0727 959 331.' : 'Finalizați verificarea anti-spam și trimiteți din nou.', 'is-err');
      b.disabled = false; l.textContent = t; return;
    }
    f.ts.value = Date.now() - t0;
    const data = new FormData(form);
    data.set('telefon', f.telefon.value.replace(/[^\d+]/g, ''));
    data.set('pagina', location.pathname); data.set('campanie', camp.toString());
    try {
      const r = await fetch(form.action, { method: 'POST', body: data, headers: { Accept: 'application/json' } });
      const d = await r.json();
      if (r.ok) { form.reset(); say('Cererea a fost trimisă.', 'is-ok'); if (d.lead && window.bwTrack) bwTrack('trimitere_formular', { method: 'formular_contact', pagina: location.pathname }, d.lead); }
      else {
        const x = d.errors[0], el = x.field && f[x.field];
        if (el) { mark(el, x.message); say('Corectați câmpul marcat cu roșu.', 'is-err'); el.focus(); } else say(x.message, 'is-err');
      }
    } catch { say('Cererea nu a putut fi trimisă. Scrieți-ne pe WhatsApp la 0727 959 331.', 'is-err'); }
    if (window.turnstile) turnstile.reset();
    b.disabled = false; l.textContent = t;
  });
})();
