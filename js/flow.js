(() => {
  const root = document.getElementById('flow');
  if (!root) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const scenes = [...root.querySelectorAll('.scene')];
  const steps = [...root.querySelectorAll('.flow__steps li')];
  let cur = 0, timer = null, visible = false, typers = [];

  const clearTypers = () => { typers.forEach(clearTimeout); typers = []; };

  const typeIn = scene => {
    scene.querySelectorAll('.type').forEach(el => {
      const text = el.dataset.text;
      if (reduce) { el.textContent = text; return; }
      el.textContent = '';
      const start = +(el.dataset.delay || 0);
      [...text].forEach((ch, i) => typers.push(setTimeout(() => { el.textContent += ch; }, start + i * 55)));
    });
  };

  const countUp = scene => {
    scene.querySelectorAll('[data-count]').forEach(el => {
      const n = +el.dataset.count;
      if (reduce) { el.textContent = n; return; }
      el.textContent = '0';
      const t0 = performance.now() + 300, dur = 900;
      const tick = now => {
        const p = Math.min(1, Math.max(0, (now - t0) / dur));
        el.textContent = Math.round(n * (1 - Math.pow(1 - p, 3)));
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
  };

  const show = i => {
    clearTypers();
    clearTimeout(timer);
    cur = (i + scenes.length) % scenes.length;
    scenes.forEach(s => s.classList.remove('is-active'));
    const s = scenes[cur];
    void s.offsetWidth;               // restart CSS animations
    s.classList.add('is-active');
    typeIn(s);
    countUp(s);
    const step = +s.dataset.step;
    const dur = +s.dataset.dur;
    steps.forEach((li, k) => {
      li.classList.toggle('is-done', k < step);
      li.classList.remove('is-on');
      if (k === step) { void li.offsetWidth; li.classList.add('is-on'); li.style.setProperty('--dur', dur + 'ms'); }
    });
    if (!reduce && visible) timer = setTimeout(() => show(cur + 1), dur);
  };

  steps.forEach((li, k) => li.querySelector('button').addEventListener('click', () => {
    show(scenes.findIndex(s => +s.dataset.step === k));
  }));

  window.__flowShow = show;
  show(0);
  if (reduce) return;

  new IntersectionObserver(es => {
    const was = visible;
    visible = es[0].isIntersecting;
    if (visible && !was) show(cur);
    if (!visible) { clearTimeout(timer); }
  }, { threshold: .35 }).observe(root);

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) clearTimeout(timer); else if (visible) show(cur);
  });
})();
