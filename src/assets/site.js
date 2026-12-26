// Remember an explicit language choice, and stay on the same section when switching.
for (const a of document.querySelectorAll('[data-lang]')) {
  a.addEventListener('click', () => {
    try { localStorage.setItem('tiktak-lang', a.dataset.lang); } catch {}
    a.hash = location.hash;
  });
}

const menuBtn = document.querySelector('.menu-btn');
const nav = document.getElementById('nav');
const setMenu = (open) => {
  menuBtn.setAttribute('aria-expanded', open);
  nav.classList.toggle('open', open);
};
menuBtn.addEventListener('click', () => setMenu(menuBtn.getAttribute('aria-expanded') !== 'true'));
nav.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && nav.classList.contains('open')) { setMenu(false); menuBtn.focus(); }
});

const strip = document.querySelector('.strip');
if (strip) {
  const arrows = document.querySelector('.arrows');
  const [prev, next] = arrows.querySelectorAll('button');
  arrows.hidden = false;
  const update = () => {
    prev.disabled = strip.scrollLeft < 4;
    next.disabled = strip.scrollLeft + strip.clientWidth > strip.scrollWidth - 4;
  };
  arrows.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (b) strip.scrollBy({ left: b.dataset.dir * strip.clientWidth * 0.7 });
  });
  strip.addEventListener('scroll', update, { passive: true });
  new ResizeObserver(update).observe(strip);

  const box = document.querySelector('.lightbox');
  const big = box.querySelector('img');
  strip.addEventListener('click', (e) => {
    const a = e.target.closest('a');
    if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    big.src = a.href;
    big.alt = a.querySelector('img').alt;
    box.showModal();
  });
  box.addEventListener('click', () => box.close());
}
