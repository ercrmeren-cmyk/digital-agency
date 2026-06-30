/**
 * Process section — scroll-linked vertical timeline.
 */
(function () {
  function initProcessTimeline() {
    var timeline = document.getElementById("processTimeline");
    if (!timeline) return;

    var steps = timeline.querySelectorAll(".process-timeline__step");
    if (!steps.length) return;

    var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (reduced) {
      timeline.classList.add("process-timeline--static");
      steps.forEach(function (step) {
        step.classList.add("is-complete");
      });
      timeline.style.setProperty("--fill-progress", "1");
      return;
    }

    function setState(activeIndex) {
      var max = steps.length - 1;
      var clamped = Math.max(0, Math.min(activeIndex, max));
      var fill = max > 0 ? clamped / max : 1;

      steps.forEach(function (step, i) {
        step.classList.toggle("is-complete", i < clamped);
        step.classList.toggle("is-active", i === clamped);
        step.classList.toggle("is-pending", i > clamped);
      });

      timeline.style.setProperty("--fill-progress", String(fill));
      timeline.dataset.activeStep = String(clamped + 1);
    }

    function resolveActiveIndex() {
      var vh = window.innerHeight;
      var trigger = vh * 0.58;
      var active = 0;

      steps.forEach(function (step, i) {
        var rect = step.getBoundingClientRect();
        var center = rect.top + rect.height * 0.35;
        if (center <= trigger) {
          active = i;
        }
      });

      return active;
    }

    var ticking = false;

    function onScroll() {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(function () {
          setState(resolveActiveIndex());
          ticking = false;
        });
      }
    }

    if ("IntersectionObserver" in window) {
      var observer = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting) {
              onScroll();
            }
          });
        },
        { root: null, rootMargin: "0px 0px -20% 0px", threshold: 0.15 }
      );

      steps.forEach(function (step) {
        observer.observe(step);
      });
    }

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    setState(0);
    onScroll();
  }

  window.initProcessTimeline = initProcessTimeline;
})();
