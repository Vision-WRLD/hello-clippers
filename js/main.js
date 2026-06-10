/* SOUTHPAW page behavior: stagger indexing + count-up stats.
   Heroes never animate (CSS contract); everything here is below-fold text motion. */
(function () {
  "use strict";

  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Line-rise masks: wrap plain-text section headings so they slide up out of
  // an overflow-hidden mask when their .reveal lands. Text motion only —
  // heroes are excluded by selector (no .h-section inside .hero).
  if (!reduced) {
    document.querySelectorAll(".h-section.reveal, .book-step h2").forEach(function (h) {
      if (h.children.length) return; // plain text headings only
      h.innerHTML = '<span class="rise-mask"><span class="rise-line">' + h.innerHTML + "</span></span>";
    });
  }

  // Gallery hover labels: surface each image's alt as a rising caption.
  document.querySelectorAll(".masonry .graded > img").forEach(function (img) {
    var alt = img.getAttribute("alt");
    if (alt) img.parentElement.setAttribute("data-label", alt);
  });

  // Scroll progress hairline. Plain style writes on scroll — creates no
  // Animation objects, so getAnimations() stays empty at rest.
  var bar = document.createElement("div");
  bar.className = "scroll-progress";
  bar.setAttribute("aria-hidden", "true");
  document.body.appendChild(bar);
  function progress() {
    var max = document.documentElement.scrollHeight - window.innerHeight;
    bar.style.width = max > 0 ? (window.scrollY / max) * 100 + "%" : "0%";
  }
  window.addEventListener("scroll", progress, { passive: true });
  progress();

  // Auto-stagger: index children of any [data-stagger] container.
  document.querySelectorAll("[data-stagger]").forEach(function (wrap) {
    Array.prototype.forEach.call(wrap.children, function (child, i) {
      child.style.setProperty("--d", String(i));
    });
  });

  // Count-up stats: Date.now-based easing + hard fallback so background tabs
  // and stalled rAF still land on the final value.
  function countUp(el) {
    var target = parseFloat(el.getAttribute("data-num"));
    var suffix = el.getAttribute("data-suf") || "";
    var dur = 1400;
    var start = Date.now();
    var done = false;
    function finish() {
      if (done) return;
      done = true;
      el.innerHTML = target + "<i>" + suffix + "</i>";
    }
    function tick() {
      var t = Math.min((Date.now() - start) / dur, 1);
      var eased = 1 - Math.pow(1 - t, 3);
      el.innerHTML = Math.round(target * eased) + "<i>" + suffix + "</i>";
      if (t < 1) requestAnimationFrame(tick);
      else finish();
    }
    requestAnimationFrame(tick);
    setTimeout(finish, dur + 200);
  }

  var stats = document.querySelectorAll("[data-num]");
  if (stats.length) {
    var fired = false;
    function fire() {
      if (fired) return;
      fired = true;
      stats.forEach(countUp);
    }
    if ("IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) { if (e.isIntersecting) fire(); });
      }, { rootMargin: "0px 0px -10% 0px" });
      stats.forEach(function (s) { io.observe(s); });
    }
    // Safety: always land final values even if IO never fires.
    setTimeout(fire, 2500);
  }
})();
