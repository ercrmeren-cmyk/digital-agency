/**
 * Ern Web Studio — premium interaction layer.
 * Preloader, electric cursor, magnetic buttons, staggered reveals,
 * stat counters and the availability indicator.
 */
(function () {
  "use strict";

  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------------------------------------------------------------------
     Preloader
     --------------------------------------------------------------------- */

  function initPreloader() {
    var el = document.getElementById("preloader");
    if (!el) return;

    if (reduced) {
      el.remove();
      document.body.classList.add("page-reveal");
      return;
    }

    // Give each traced path its true length so the draw animation is exact.
    el.querySelectorAll(".preloader__trace").forEach(function (path) {
      if (typeof path.getTotalLength !== "function") return;
      var len = Math.ceil(path.getTotalLength());
      path.style.setProperty("--trace-len", len);
    });

    var dismissed = false;
    function dismiss() {
      if (dismissed) return;
      dismissed = true;
      el.classList.add("is-done");
      document.body.classList.add("page-reveal");
      window.setTimeout(function () {
        if (el.parentNode) el.remove();
      }, 700);
    }

    var minimum = window.setTimeout(dismiss, 1900);
    window.addEventListener("load", function () {
      window.clearTimeout(minimum);
      window.setTimeout(dismiss, 900);
    });
    // Never trap the visitor behind the loader if something stalls.
    window.setTimeout(dismiss, 4500);
  }

  /* ---------------------------------------------------------------------
     Magnetic buttons
     --------------------------------------------------------------------- */

  function initMagnetic() {
    if (reduced) return;
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;

    var targets = document.querySelectorAll(".btn, .nav__link--cta, .social-link");
    if (!targets.length) return;

    var STRENGTH = 0.32;
    var RANGE = 26;

    targets.forEach(function (el) {
      el.classList.add("is-magnetic");

      el.addEventListener(
        "pointermove",
        function (e) {
          var rect = el.getBoundingClientRect();
          var dx = e.clientX - (rect.left + rect.width / 2);
          var dy = e.clientY - (rect.top + rect.height / 2);
          el.style.setProperty("--mx", clamp(dx * STRENGTH, RANGE) + "px");
          el.style.setProperty("--my", clamp(dy * STRENGTH, RANGE) + "px");
        },
        { passive: true }
      );

      el.addEventListener("pointerleave", function () {
        el.style.setProperty("--mx", "0px");
        el.style.setProperty("--my", "0px");
      });
    });

    function clamp(v, max) {
      return Math.max(-max, Math.min(max, v)).toFixed(2);
    }
  }

  /* ---------------------------------------------------------------------
     Staggered reveal indices
     script.js owns the IntersectionObserver; this only assigns the delay
     so siblings cascade instead of firing as one block.
     --------------------------------------------------------------------- */

  function initStagger() {
    var groups = new Map();

    document.querySelectorAll(".reveal").forEach(function (el) {
      var parent = el.parentElement;
      if (!parent) return;
      var index = groups.get(parent) || 0;
      el.style.setProperty("--stagger", Math.min(index, 6));
      groups.set(parent, index + 1);
    });

    // Release will-change once the transition has played out.
    document.addEventListener(
      "transitionend",
      function (e) {
        var el = e.target;
        if (el.classList && el.classList.contains("reveal") && el.classList.contains("is-visible")) {
          el.classList.add("is-settled");
        }
      },
      { passive: true }
    );
  }

  /* ---------------------------------------------------------------------
     Stat counters (About)
     --------------------------------------------------------------------- */

  function initStatCounters() {
    var counters = document.querySelectorAll("[data-stat-count]");
    if (!counters.length) return;

    function run(el) {
      var target = parseFloat(el.getAttribute("data-stat-count"));
      if (isNaN(target)) return;
      var suffix = el.getAttribute("data-suffix") || "";
      var decimals = parseInt(el.getAttribute("data-decimals") || "0", 10);

      if (reduced) {
        el.textContent = target.toFixed(decimals) + suffix;
        return;
      }

      var duration = 1600;
      var start = 0;

      function step(now) {
        if (!start) start = now;
        var p = Math.min((now - start) / duration, 1);
        var eased = 1 - Math.pow(1 - p, 3);
        el.textContent = (target * eased).toFixed(decimals) + suffix;
        if (p < 1) window.requestAnimationFrame(step);
      }

      window.requestAnimationFrame(step);
    }

    if (!("IntersectionObserver" in window)) {
      counters.forEach(run);
      return;
    }

    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          run(entry.target);
          io.unobserve(entry.target);
        });
      },
      { threshold: 0.4 }
    );

    counters.forEach(function (el) {
      io.observe(el);
    });
  }

  /* ---------------------------------------------------------------------
     Availability indicator
     Derived from the calendar month so every visitor sees the same number
     and it moves predictably instead of being randomised per page load.
     --------------------------------------------------------------------- */

  function initScarcity() {
    var nodes = document.querySelectorAll("[data-scarcity-count]");
    if (!nodes.length) return;

    var now = new Date();
    var slots = Math.max(1, 4 - Math.floor((now.getDate() - 1) / 8));

    nodes.forEach(function (el) {
      el.textContent = String(slots);
    });

    document.querySelectorAll("[data-scarcity-month]").forEach(function (el) {
      var lang = document.documentElement.getAttribute("lang") === "en" ? "en-GB" : "tr-TR";
      el.textContent = now.toLocaleDateString(lang, { month: "long" });
    });
  }

  /* ---------------------------------------------------------------------
     Off-screen animation gate
     Decorative infinite CSS animations (blurred orbs, the fast "about bolt"
     flicker, hero chart/streaks, etc.) previously repainted even when their
     section was scrolled out of view. Toggling a class per block lets the
     stylesheet pause every animation inside off-screen blocks; a small
     rootMargin resumes them just before they scroll back in.
     --------------------------------------------------------------------- */

  function initAnimationGate() {
    if (reduced) return;
    if (!("IntersectionObserver" in window)) return;

    var blocks = document.querySelectorAll(".hero, main > section, .site-footer, footer");
    if (!blocks.length) return;

    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          entry.target.classList.toggle("is-anim-paused", !entry.isIntersecting);
        });
      },
      { rootMargin: "120px 0px" }
    );

    blocks.forEach(function (block) {
      io.observe(block);
    });
  }

  /* ---------------------------------------------------------------------
     Boot
     --------------------------------------------------------------------- */

  function init() {
    initPreloader();
    initMagnetic();
    initStagger();
    initStatCounters();
    initScarcity();
    initAnimationGate();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
