/* nav.js — mobile burger + scroll-aware header. Reuse as-is.
   - opens via forced reflow (NOT rAF — rAF stalls in a hidden/backgrounded tab)
   - Escape + click-outside close; locks body scroll while open
   - adds .is-stuck to [data-header] after scroll for a skin hook
   - fills [data-year] with current year
*/
(function () {
  'use strict';
  var toggle = document.querySelector('[data-nav-toggle]');
  var menu   = document.querySelector('[data-nav-menu]');
  var header = document.querySelector('[data-header]');

  function setOpen(open) {
    if (!menu || !toggle) return;
    if (open) { void menu.offsetWidth; } // force reflow so the transition runs
    menu.classList.toggle('is-open', open);
    document.body.classList.toggle('nav-open', open);
    toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
  }

  if (toggle && menu) {
    toggle.addEventListener('click', function () {
      setOpen(!menu.classList.contains('is-open'));
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') setOpen(false);
    });
    document.addEventListener('click', function (e) {
      if (!menu.classList.contains('is-open')) return;
      if (!menu.contains(e.target) && !toggle.contains(e.target)) setOpen(false);
    });
    menu.addEventListener('click', function (e) {
      if (e.target.closest('a')) setOpen(false);
    });
  }

  // Scroll-aware header (rAF-throttled).
  if (header) {
    var ticking = false;
    function onScroll() {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function () {
        header.classList.toggle('is-stuck', window.scrollY > 8);
        ticking = false;
      });
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  // Auto year in footer.
  var y = document.querySelector('[data-year]');
  if (y) y.textContent = new Date().getFullYear();
})();
