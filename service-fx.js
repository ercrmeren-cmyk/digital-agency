/**
 * Service card interaction layer.
 *
 *  - 3D tilt (max 5deg) driven by pointer position, composed through CSS
 *    custom properties so it stacks with the hover lift instead of fighting it.
 *    The angle is eased toward its target and faded out near the card border,
 *    which keeps a tilting surface from sliding out from under the cursor.
 *  - Cursor-tracked spotlight via --mouse-x / --mouse-y.
 *  - Orbiting electric arc + luminous dots around the icon.
 *  - Glitch reveal that scrambles the description and resolves it on hover.
 *
 * Pointer work is coalesced into a single animation frame, and will-change is
 * only set while a card is actually being tilted.
 */
(function () {
  "use strict";

  var MAX_TILT = 5;
  var EDGE_BAND = 0.2; // fraction of the card where the tilt fades to zero
  var EASE = 0.16; // per-frame approach to the target angle
  var LEAVE_GRACE = 90; // ms of pointerleave chatter to absorb before resetting
  var EXIT_PAD = 12; // px beyond the card that still counts as "on the card"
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

      /* Scrambled glyphs are not the width of the real ones, so the paragraph
         can gain a line mid-reveal, grow the card, push the whole equal-height
         row down and drop the cursor outside the card — which then restarts
         the reveal. Pinning the box for the duration keeps the layout still. */
      var box = textEl.getBoundingClientRect();
      if (box.height) {
        textEl.style.height = box.height + "px";
        textEl.style.overflow = "hidden";
      }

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
        release();
      }

      function release() {
        textEl.classList.remove("is-glitching");
        textEl.style.height = "";
        textEl.style.overflow = "";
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
      textEl.style.height = "";
      textEl.style.overflow = "";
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

  /* A tilting surface moves out from under a stationary cursor near its own
     border, which fires pointerleave, resets the tilt, fires pointerenter and
     starts over. Two guards break that loop: the rotation fades out over the
     outer band of the card, and a leave is only honoured after a short delay
     so any enter/leave chatter is absorbed instead of animated. */
  function edgeFalloff(n) {
    var d = Math.min(n, 1 - n) / EDGE_BAND;
    if (d >= 1) return 1;
    return d * d * (3 - 2 * d); // smoothstep
  }

  function bindTilt(card) {
    if (reduced.matches) return;

    var rafId = 0;
    var leaveTimer = 0;
    var px = 0;
    var py = 0;
    var havePointer = false;
    var engaged = false;
    var moved = false;
    var watching = false;

    var tx = 0, ty = 0, sx = 50, sy = 50;       // targets
    var cx = 0, cy = 0, csx = 50, csy = 50;     // current (eased)

    function readTarget() {
      if (!engaged || !havePointer) {
        tx = 0;
        ty = 0;
        return;
      }

      // Measured per frame (never more than once) so scrolling stays accurate
      // without needing a separate scroll listener per card.
      var rect = card.getBoundingClientRect();
      if (!rect.width || !rect.height) return;

      var nx = (px - rect.left) / rect.width;
      var ny = (py - rect.top) / rect.height;

      // Clamp so a fast exit cannot throw the card past its limits.
      nx = Math.max(0, Math.min(1, nx));
      ny = Math.max(0, Math.min(1, ny));

      sx = nx * 100;
      sy = ny * 100;

      var falloff = edgeFalloff(nx) * edgeFalloff(ny);
      ty = (nx - 0.5) * 2 * MAX_TILT * falloff;
      tx = (0.5 - ny) * 2 * MAX_TILT * falloff;
    }

    function frame() {
      rafId = 0;
      readTarget();
      moved = false;

      cx += (tx - cx) * EASE;
      cy += (ty - cy) * EASE;
      csx += (sx - csx) * EASE;
      csy += (sy - csy) * EASE;

      card.style.setProperty("--tilt-x", cx.toFixed(3) + "deg");
      card.style.setProperty("--tilt-y", cy.toFixed(3) + "deg");
      card.style.setProperty("--mouse-x", csx.toFixed(2) + "%");
      card.style.setProperty("--mouse-y", csy.toFixed(2) + "%");

      var settled =
        Math.abs(tx - cx) < 0.01 &&
        Math.abs(ty - cy) < 0.01 &&
        Math.abs(sx - csx) < 0.2 &&
        Math.abs(sy - csy) < 0.2;

      if (!settled || moved) {
        rafId = window.requestAnimationFrame(frame);
        return;
      }

      // Snap the residue away, then park until the pointer moves again.
      cx = tx; cy = ty; csx = sx; csy = sy;
      card.style.setProperty("--tilt-x", cx.toFixed(3) + "deg");
      card.style.setProperty("--tilt-y", cy.toFixed(3) + "deg");
      card.style.setProperty("--mouse-x", csx.toFixed(2) + "%");
      card.style.setProperty("--mouse-y", csy.toFixed(2) + "%");

      if (!engaged) card.classList.remove("is-tilting");
    }

    function kick() {
      if (!rafId) rafId = window.requestAnimationFrame(frame);
    }

    function engage() {
      window.clearTimeout(leaveTimer);
      leaveTimer = 0;
      unwatchDoc();
      engaged = true;
      card.classList.add("is-tilting");
      kick();
    }

    card.addEventListener(
      "pointerenter",
      function (e) {
        if (e.pointerType === "touch") return;
        px = e.clientX;
        py = e.clientY;
        havePointer = true;
        engage();
      },
      { passive: true }
    );

    card.addEventListener(
      "pointermove",
      function (e) {
        if (e.pointerType === "touch") return;
        px = e.clientX;
        py = e.clientY;
        havePointer = true;
        moved = true;
        if (!engaged) engage();
        else kick();
      },
      { passive: true }
    );

    function outside(pad) {
      var r = card.getBoundingClientRect();
      return (
        px < r.left - pad || px > r.right + pad || py < r.top - pad || py > r.bottom + pad
      );
    }

    function onDocMove(e) {
      px = e.clientX;
      py = e.clientY;
      if (outside(EXIT_PAD)) release();
      else kick();
    }

    function watchDoc() {
      if (watching) return;
      watching = true;
      document.addEventListener("pointermove", onDocMove, { passive: true });
    }

    function unwatchDoc() {
      if (!watching) return;
      watching = false;
      document.removeEventListener("pointermove", onDocMove);
    }

    function release() {
      window.clearTimeout(leaveTimer);
      leaveTimer = 0;
      unwatchDoc();
      engaged = false;
      sx = 50;
      sy = 50;
      kick();
    }

    /* The lift pulls the card out from under a cursor resting near its edge,
       which fires pointerleave even though the user never moved. Treating that
       as an exit made the card bob. Only let go once the pointer is clearly
       beyond the distance the card itself can travel. */
    card.addEventListener(
      "pointerleave",
      function () {
        if (outside(EXIT_PAD)) {
          release();
          return;
        }
        watchDoc();
        window.clearTimeout(leaveTimer);
        leaveTimer = window.setTimeout(function () {
          if (outside(EXIT_PAD)) release();
        }, LEAVE_GRACE);
      },
      { passive: true }
    );

    card.addEventListener("pointercancel", release, { passive: true });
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
