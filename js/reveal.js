/* reveal.js — canonical scroll-reveal engine. Encodes every reveal bug fix from the ledger:
   - reveals in-view elements IMMEDIATELY on load (no blank above-fold)
   - IntersectionObserver is the ENHANCEMENT for below-fold, never the gate
   - setTimeout safety force-reveals anything still hidden (~1.6s)
   - window.revealScan() re-scans after dynamic injection (cards added after init)
   - reduced-motion → reveal everything instantly
   Usage: add class="reveal" to elements. Call window.revealScan() after innerHTML injection.
*/
(function () {
  'use strict';
  var SELECTOR = '.reveal';
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function show(el) { el.classList.add('in'); }
  function inView(el) {
    var r = el.getBoundingClientRect();
    var h = window.innerHeight || document.documentElement.clientHeight;
    return r.top < h * 0.92 && r.bottom > 0;
  }

  var io = null;
  if (!reduce && 'IntersectionObserver' in window) {
    io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { show(e.target); io.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
  }

  // Scan: reveal in-view now, observe the rest. Idempotent — safe to call repeatedly.
  function revealScan() {
    var els = document.querySelectorAll(SELECTOR);
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      if (el.classList.contains('in') || el.dataset.revBound) continue;
      if (reduce || !io) { show(el); continue; }
      if (inView(el)) { show(el); }
      else { io.observe(el); el.dataset.revBound = '1'; }
    }
  }
  window.revealScan = revealScan;

  function init() {
    revealScan();
    // Safety net: nothing stays invisible even if IO/observer misfires.
    setTimeout(function () {
      var els = document.querySelectorAll(SELECTOR);
      for (var i = 0; i < els.length; i++) show(els[i]);
    }, 1600);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
