/**
 * About visual — a drifting particle network that resolves into the
 * Ern Web Studio mark on hover / focus, then dissolves back.
 *
 * Logo targets are sampled from the real logo bitmap at runtime, so the
 * shape stays in sync with the brand asset instead of being hand-plotted.
 */
(function () {
  "use strict";

  var TAU = Math.PI * 2;
  var LOGO_SRC = "pic/logo-mark.png";

  /* Neon cyan disappears on a white panel, so each theme gets its own ink.
     Light mode leans on a deeper indigo at a higher alpha to stay readable. */
  var PALETTES = {
    dark: {
      link: "0, 240, 255",
      linkAlpha: 1,
      lit: "rgba(0, 240, 255, 0.92)",
      idle: "rgba(140, 210, 235, 0.42)",
    },
    light: {
      link: "46, 92, 190",
      linkAlpha: 1.5,
      lit: "rgba(37, 78, 173, 0.95)",
      idle: "rgba(71, 105, 168, 0.55)",
    },
  };

  function currentPalette() {
    return document.documentElement.getAttribute("data-theme") === "light"
      ? PALETTES.light
      : PALETTES.dark;
  }

  function build(canvas, host) {
    var ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var w = 0;
    var h = 0;
    var particles = [];
    var targets = [];
    var focused = false;
    var running = false;
    var rafId = 0;

    function count() {
      var area = w * h;
      if (area < 100000) return 90;
      if (area < 240000) return 150;
      return 210;
    }

    function seedParticles() {
      var n = count();
      particles = new Array(n);
      for (var i = 0; i < n; i += 1) {
        particles[i] = {
          x: Math.random() * w,
          y: Math.random() * h,
          vx: (Math.random() - 0.5) * 0.28,
          vy: (Math.random() - 0.5) * 0.28,
          tx: 0,
          ty: 0,
          hasTarget: false,
        };
      }
      assignTargets();
    }

    function assignTargets() {
      if (!targets.length) return;
      for (var i = 0; i < particles.length; i += 1) {
        var t = targets[i % targets.length];
        particles[i].tx = t.x * w;
        particles[i].ty = t.y * h;
        particles[i].hasTarget = i < targets.length * 1.6;
      }
    }

    function resize() {
      var rect = canvas.getBoundingClientRect();
      w = Math.max(1, Math.round(rect.width));
      h = Math.max(1, Math.round(rect.height));
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      seedParticles();
    }

    /* Sample the logo into normalised 0..1 coordinates. */
    function loadTargets() {
      var img = new Image();
      img.decoding = "async";
      img.onload = function () {
        var S = 76;
        var off = document.createElement("canvas");
        off.width = S;
        off.height = S;
        var octx = off.getContext("2d", { willReadFrequently: true });
        if (!octx) return;

        octx.drawImage(img, 0, 0, S, S);

        var data;
        try {
          data = octx.getImageData(0, 0, S, S).data;
        } catch (e) {
          return; // tainted canvas — network simply keeps drifting
        }

        var found = [];
        for (var y = 0; y < S; y += 2) {
          for (var x = 0; x < S; x += 2) {
            var idx = (y * S + x) * 4;
            var alpha = data[idx + 3];
            if (alpha < 120) continue;
            var lum = (data[idx] + data[idx + 1] + data[idx + 2]) / 3;
            if (lum < 40) continue;
            found.push({
              x: 0.2 + (x / S) * 0.6,
              y: 0.2 + (y / S) * 0.6,
            });
          }
        }

        if (!found.length) return;

        // Thin the sample down so the mark reads as a constellation.
        var stride = Math.max(1, Math.floor(found.length / 150));
        targets = found.filter(function (_, i) {
          return i % stride === 0;
        });

        assignTargets();
      };
      img.src = LOGO_SRC;
    }

    function frame() {
      if (!running) return;

      ctx.clearRect(0, 0, w, h);

      var i;
      for (i = 0; i < particles.length; i += 1) {
        var p = particles[i];

        if (focused && p.hasTarget) {
          p.x += (p.tx - p.x) * 0.075;
          p.y += (p.ty - p.y) * 0.075;
        } else {
          p.x += p.vx;
          p.y += p.vy;
          if (p.x < 0 || p.x > w) p.vx *= -1;
          if (p.y < 0 || p.y > h) p.vy *= -1;
          p.x = Math.max(0, Math.min(w, p.x));
          p.y = Math.max(0, Math.min(h, p.y));
        }
      }

      var palette = currentPalette();

      // Links
      var linkDist = focused ? 42 : 88;
      ctx.lineWidth = 0.6;
      for (i = 0; i < particles.length; i += 1) {
        for (var j = i + 1; j < particles.length; j += 1) {
          var dx = particles[i].x - particles[j].x;
          var dy = particles[i].y - particles[j].y;
          var d2 = dx * dx + dy * dy;
          if (d2 > linkDist * linkDist) continue;
          var a =
            (1 - Math.sqrt(d2) / linkDist) *
            (focused ? 0.4 : 0.16) *
            palette.linkAlpha;
          ctx.strokeStyle = "rgba(" + palette.link + ", " + a.toFixed(3) + ")";
          ctx.beginPath();
          ctx.moveTo(particles[i].x, particles[i].y);
          ctx.lineTo(particles[j].x, particles[j].y);
          ctx.stroke();
        }
      }

      // Nodes
      for (i = 0; i < particles.length; i += 1) {
        var node = particles[i];
        var lit = focused && node.hasTarget;
        ctx.beginPath();
        ctx.arc(node.x, node.y, lit ? 1.5 : 1.1, 0, TAU);
        ctx.fillStyle = lit ? palette.lit : palette.idle;
        ctx.fill();
      }

      rafId = window.requestAnimationFrame(frame);
    }

    function start() {
      if (running) return;
      running = true;
      rafId = window.requestAnimationFrame(frame);
    }

    function stop() {
      running = false;
      if (rafId) window.cancelAnimationFrame(rafId);
      rafId = 0;
    }

    resize();
    loadTargets();
    canvas.classList.add("is-live");

    /* A parked canvas would otherwise keep the previous theme's ink until the
       next scroll, so flip it with one repaint. */
    if (window.MutationObserver) {
      new MutationObserver(function () {
        if (running) return;
        running = true;
        frame();
        running = false;
      }).observe(document.documentElement, {
        attributes: true,
        attributeFilter: ["data-theme"],
      });
    }

    if (reduced) {
      running = true;
      frame();
      running = false;
      return;
    }

    var resizeTimer = 0;
    window.addEventListener(
      "resize",
      function () {
        window.clearTimeout(resizeTimer);
        resizeTimer = window.setTimeout(resize, 200);
      },
      { passive: true }
    );

    function energize() {
      focused = true;
      host.classList.add("is-energized");
    }

    function relax() {
      focused = false;
      host.classList.remove("is-energized");
    }

    host.addEventListener("pointerenter", energize);
    host.addEventListener("pointerleave", relax);
    host.addEventListener("focusin", energize);
    host.addEventListener("focusout", relax);

    if ("IntersectionObserver" in window) {
      var io = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting) start();
            else stop();
          });
        },
        { threshold: 0.05 }
      );
      io.observe(canvas);
    } else {
      start();
    }
  }

  function init() {
    var host = document.getElementById("aboutElectricCard");
    if (!host || document.getElementById("aboutNetwork")) return;

    var canvas = document.createElement("canvas");
    canvas.id = "aboutNetwork";
    canvas.className = "about-network";
    canvas.setAttribute("aria-hidden", "true");
    host.appendChild(canvas);

    build(canvas, host);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
