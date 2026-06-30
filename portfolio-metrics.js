/**
 * Portfolio reference cards — scroll-triggered metric count-up + bar fill.
 */
(function () {
  function initPortfolioMetrics() {
    var metrics = document.querySelectorAll(".portfolio-card__metric");
    if (!metrics.length) return;

    var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    function animateMetric(el) {
      if (el.dataset.animated === "true") return;
      el.dataset.animated = "true";

      var count = parseFloat(el.getAttribute("data-count"), 10);
      var suffix = el.getAttribute("data-suffix") || "";
      var prefix = el.getAttribute("data-prefix") || "";
      var decimals = parseInt(el.getAttribute("data-decimals") || "0", 10);
      var bar = parseFloat(el.getAttribute("data-bar"), 10);
      var numEl = el.querySelector(".portfolio-card__metric-num");
      var fillEl = el.querySelector(".portfolio-card__metric-fill");

      if (Number.isNaN(count) || !numEl) return;

      if (reduced) {
        numEl.textContent =
          prefix +
          (decimals ? count.toFixed(decimals) : String(Math.round(count))) +
          suffix;
        if (fillEl && !Number.isNaN(bar)) {
          fillEl.style.transform = "scaleX(" + bar / 100 + ")";
        }
        el.classList.add("is-animated");
        return;
      }

      el.classList.add("is-animated");
      if (fillEl && !Number.isNaN(bar)) {
        fillEl.style.setProperty("--bar-target", String(bar / 100));
      }

      var start = performance.now();
      var duration = 1200;

      function frame(now) {
        var t = Math.min(1, (now - start) / duration);
        var eased = 1 - Math.pow(1 - t, 3);
        var value = count * eased;
        numEl.textContent =
          prefix +
          (decimals ? value.toFixed(decimals) : String(Math.round(value))) +
          suffix;
        if (t < 1) requestAnimationFrame(frame);
      }

      requestAnimationFrame(frame);
    }

    if (!("IntersectionObserver" in window)) {
      metrics.forEach(animateMetric);
      return;
    }

    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            animateMetric(entry.target);
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.35, rootMargin: "0px 0px -8% 0px" }
    );

    metrics.forEach(function (el) {
      observer.observe(el);
    });
  }

  window.initPortfolioMetrics = initPortfolioMetrics;
})();
