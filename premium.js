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
     Custom cursor — electric dot with a lagging glow trail
     --------------------------------------------------------------------- */

  var INTERACTIVE =
    "a, button, input, textarea, select, label, summary, [role='button']," +
    " [tabindex]:not([tabindex='-1']), .service-card, .portfolio-card, .blog-card," +
    " .why-card, .contact__card, .about-stat, .hero__trust-chip, .social-link";

  function initCursor() {
    if (reduced) return;
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;

    var root = document.documentElement;

    function layer(className, innerClass) {
      var outer = document.createElement("div");
      outer.className = className;
      outer.setAttribute("aria-hidden", "true");
      var inner = document.createElement("span");
      inner.className = innerClass;
      outer.appendChild(inner);
      document.body.appendChild(outer);
      return outer;
    }

    var ring = layer("e-cursor__ring", "e-cursor__ring-inner");
    var dot = layer("e-cursor", "e-cursor__dot");

    // Start centred so the very first frame has somewhere sane to be.
    var mx = window.innerWidth / 2;
    var my = window.innerHeight / 2;
    var rx = mx;
    var ry = my;
    var hovering = false;
    var started = false;

    function activate() {
      if (started) return;
      started = true;
      rx = mx;
      ry = my;
      root.classList.add("cursor-active");
    }

    // pointerover fires for every element under the pointer, so the hover
    // state is derived from the current target rather than tracked with
    // enter/leave pairs that can desync on nested markup.
    document.addEventListener(
      "pointermove",
      function (e) {
        if (e.pointerType === "touch") return;
        mx = e.clientX;
        my = e.clientY;
        activate();

        var next = !!(e.target && e.target.closest && e.target.closest(INTERACTIVE));
        if (next !== hovering) {
          hovering = next;
          root.classList.toggle("cursor-hover", hovering);
        }
      },
      { passive: true }
    );

    document.addEventListener(
      "pointerdown",
      function (e) {
        if (e.pointerType === "touch") return;
        root.classList.add("cursor-press");
      },
      { passive: true }
    );

    document.addEventListener(
      "pointerup",
      function () {
        root.classList.remove("cursor-press");
      },
      { passive: true }
    );

    // Only fade out when the pointer truly leaves the window.
    document.addEventListener("mouseleave", function (e) {
      if (e.relatedTarget === null && !e.toElement) {
        root.classList.remove("cursor-active", "cursor-hover", "cursor-press");
        started = false;
      }
    });

    window.addEventListener("blur", function () {
      root.classList.remove("cursor-hover", "cursor-press");
    });

    // Keyboard focus should light the ring too, so the two input modes match.
    document.addEventListener("focusin", function (e) {
      if (e.target && e.target.matches && e.target.matches(INTERACTIVE)) {
        root.classList.add("cursor-hover");
      }
    });

    document.addEventListener("focusout", function () {
      if (!hovering) root.classList.remove("cursor-hover");
    });

    // One always-on loop: the dot tracks the pointer exactly, the ring eases
    // toward it, and snaps tighter while over something interactive.
    function render() {
      var ease = hovering ? 0.42 : 0.15;
      rx += (mx - rx) * ease;
      ry += (my - ry) * ease;
      dot.style.transform = "translate3d(" + mx + "px," + my + "px,0)";
      ring.style.transform = "translate3d(" + rx + "px," + ry + "px,0)";
      window.requestAnimationFrame(render);
    }

    window.requestAnimationFrame(render);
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
     Boot
     --------------------------------------------------------------------- */

  function init() {
    initPreloader();
    initCursor();
    initMagnetic();
    initStagger();
    initStatCounters();
    initScarcity();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
