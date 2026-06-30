/**
 * Electric spark feedback on pointer tap.
 * PoC selector: .btn--primary — expand via initElectricSpark({ selector }).
 */
(function () {
  "use strict";

  var DURATION_MS = 380;
  var LINE_COUNT = 6;
  var DEFAULT_SELECTOR = ".btn--primary";

  var reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  var activeSelector = DEFAULT_SELECTOR;
  var bound = false;

  function spawnSpark(clientX, clientY) {
    var spark = document.createElement("span");
    spark.className = "electric-spark";
    spark.setAttribute("aria-hidden", "true");
    spark.style.left = clientX + "px";
    spark.style.top = clientY + "px";

    var ring = document.createElement("span");
    ring.className = "electric-spark__ring";
    spark.appendChild(ring);

    for (var i = 0; i < LINE_COUNT; i += 1) {
      var line = document.createElement("span");
      line.className = "electric-spark__line";
      line.style.setProperty("--spark-angle", Math.floor(Math.random() * 360) + "deg");
      line.style.setProperty("--spark-delay", Math.floor(Math.random() * 45) + "ms");
      line.style.setProperty("--spark-scale", (0.85 + Math.random() * 0.55).toFixed(2));
      spark.appendChild(line);
    }

    document.body.appendChild(spark);
    spark.getBoundingClientRect();
    spark.classList.add("is-active");

    window.setTimeout(function () {
      spark.remove();
    }, DURATION_MS + 60);
  }

  function applyReducedTap(el) {
    el.classList.add("is-spark-tap");
    window.setTimeout(function () {
      el.classList.remove("is-spark-tap");
    }, 220);
  }

  function handlePointerDown(e) {
    if (typeof e.button === "number" && e.button !== 0) return;

    var el = e.target.closest(activeSelector);
    if (!el || el.disabled || el.getAttribute("aria-disabled") === "true") return;

    if (reducedMotion.matches) {
      applyReducedTap(el);
      return;
    }

    spawnSpark(e.clientX, e.clientY);
  }

  function bind() {
    if (bound) return;
    document.addEventListener("pointerdown", handlePointerDown, { passive: true });
    bound = true;
  }

  function unbind() {
    if (!bound) return;
    document.removeEventListener("pointerdown", handlePointerDown);
    bound = false;
  }

  window.initElectricSpark = function (options) {
    options = options || {};
    if (typeof options.selector === "string" && options.selector.length) {
      activeSelector = options.selector;
    }
    if (options.enabled === false) {
      unbind();
      return;
    }
    bind();
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () {
      window.initElectricSpark();
    });
  } else {
    window.initElectricSpark();
  }
})();
