/**
 * Service card interaction layer.
 *
 *  - 3D tilt (max 8deg) driven by pointer position, composed through CSS
 *    custom properties so it stacks with the hover lift instead of fighting it.
 *  - Cursor-tracked spotlight via --mouse-x / --mouse-y.
 *  - Orbiting electric arc + luminous dots around the icon.
 *  - Glitch reveal that scrambles the description and resolves it on hover.
 *
 * Pointer work is coalesced into a single animation frame, and will-change is
 * only set while a card is actually being tilted.
 */
(function () {
  "use strict";

  var MAX_TILT = 8;
  var GLITCH_CHARS = "!<>-_\\/[]{}—=+*^?#01ABCDEFXYZ";
  var GLITCH_DURATION = 460;

  var finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)");

  /* Prefer the live dictionary so a language switch mid-glitch still resolves
     to the correct final string. */
  function resolveText(el, fallback) {
    var key = el.getAttribute("data-i18n");
    if (!key) return fallback;
    var lang = document.documentElement.getAttribute("lang") === "en" ? "en" : "tr";
    var pack = window.ERN_I18N && window.ERN_I18N[lang];
    if (pack && typeof pack[key] === "string") return pack[key];
    return fallback;
  }

  function injectLayers(card) {
    if (!card.querySelector(".service-card__spot")) {
      var spot = document.createElement("span");
      spot.className = "service-card__spot";
      spot.setAttribute("aria-hidden", "true");
      card.insertBefore(spot, card.firstChild);
    }

    var iconWrap = card.querySelector(".service-card__icon-wrap");
    if (iconWrap && !iconWrap.querySelector(".service-card__orbit")) {
      var orbit = document.createElement("span");
      orbit.className = "service-card__orbit";
      orbit.setAttribute("aria-hidden", "true");

      var d1 = document.createElement("span");
      d1.className = "service-card__orbit-dot";
      var d2 = document.createElement("span");
      d2.className = "service-card__orbit-dot service-card__orbit-dot--2";

      orbit.appendChild(d1);
      orbit.appendChild(d2);
      iconWrap.appendChild(orbit);
    }
  }

  function bindGlitch(card) {
    var textEl = card.querySelector(".service-card__text");
    if (!textEl || reduced.matches) return;

    var rafId = 0;
    var running = false;

    function run() {
      if (running) return;
      var original = resolveText(textEl, textEl.textContent);
      if (!original) return;

      running = true;
      textEl.classList.add("is-glitching");

      var chars = Array.from(original);
      var start = 0;

      function frame(now) {
        if (!start) start = now;
        var progress = Math.min((now - start) / GLITCH_DURATION, 1);
        var settled = Math.floor(chars.length * progress);

        var out = "";
        for (var i = 0; i < chars.length; i += 1) {
          if (i < settled || chars[i] === " ") {
            out += chars[i];
          } else {
            out += GLITCH_CHARS.charAt((Math.random() * GLITCH_CHARS.length) | 0);
          }
        }
        textEl.textContent = out;

        if (progress < 1) {
          rafId = window.requestAnimationFrame(frame);
          return;
        }

        // Re-resolve at the end so a language change mid-run still lands right.
        textEl.textContent = resolveText(textEl, original);
        textEl.classList.remove("is-glitching");
        running = false;
        rafId = 0;
      }

      rafId = window.requestAnimationFrame(frame);
    }

    function cancel() {
      if (!running) return;
      if (rafId) window.cancelAnimationFrame(rafId);
      rafId = 0;
      running = false;
      textEl.classList.remove("is-glitching");
      textEl.textContent = resolveText(textEl, textEl.textContent);
    }

    card.addEventListener("pointerenter", function (e) {
      if (e.pointerType === "touch") return;
      run();
    });

    // Keyboard users get the same reveal.
    card.addEventListener("focus", run);
    card.addEventListener("blur", cancel);
  }

  function bindTilt(card) {
    if (reduced.matches) return;

    var rafId = 0;
    var px = 0;
    var py = 0;
    var active = false;

    function apply() {
      rafId = 0;
      if (!active) return;

      // Measured per frame (never more than once) so scrolling stays accurate
      // without needing a separate scroll listener per card.
      var rect = card.getBoundingClientRect();
      if (!rect.width || !rect.height) return;

      var nx = (px - rect.left) / rect.width;
      var ny = (py - rect.top) / rect.height;

      // Clamp so a fast exit cannot throw the card past its limits.
      nx = Math.max(0, Math.min(1, nx));
      ny = Math.max(0, Math.min(1, ny));

      card.style.setProperty("--mouse-x", (nx * 100).toFixed(2) + "%");
      card.style.setProperty("--mouse-y", (ny * 100).toFixed(2) + "%");
      card.style.setProperty("--tilt-y", ((nx - 0.5) * 2 * MAX_TILT).toFixed(2) + "deg");
      card.style.setProperty("--tilt-x", ((0.5 - ny) * 2 * MAX_TILT).toFixed(2) + "deg");
    }

    card.addEventListener(
      "pointerenter",
      function (e) {
        if (e.pointerType === "touch") return;
        active = true;
        card.classList.add("is-tilting");
      },
      { passive: true }
    );

    card.addEventListener(
      "pointermove",
      function (e) {
        if (e.pointerType === "touch" || !active) return;
        px = e.clientX;
        py = e.clientY;
        if (!rafId) rafId = window.requestAnimationFrame(apply);
      },
      { passive: true }
    );

    function reset() {
      active = false;
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
      // Drop will-change so the card stops holding a compositor layer.
      card.classList.remove("is-tilting");
      card.style.setProperty("--tilt-x", "0deg");
      card.style.setProperty("--tilt-y", "0deg");
      card.style.setProperty("--mouse-x", "50%");
      card.style.setProperty("--mouse-y", "50%");
    }

    card.addEventListener("pointerleave", reset, { passive: true });
    card.addEventListener("pointercancel", reset, { passive: true });
  }

  function init() {
    var cards = document.querySelectorAll(".service-card");
    if (!cards.length) return;

    cards.forEach(function (card) {
      injectLayers(card);
      bindGlitch(card);
      if (finePointer.matches) bindTilt(card);
    });
  }

  window.initServiceFx = init;

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
