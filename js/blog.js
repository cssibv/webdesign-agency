(() => {
  const box = document.getElementById('filters'), posts = [...document.querySelectorAll('#posts .post')];
  if (!box) return;
  box.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    box.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b));
    posts.forEach(p => { p.hidden = b.dataset.filter !== 'all' && !p.dataset.cat.split(' ').includes(b.dataset.filter); });
  });
})();
