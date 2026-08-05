/**
 * Hero orb — rotating particle sphere with electric arcs.
 * Pure canvas 2D with a hand-rolled 3D projection: no 3D library, ~4KB,
 * so the hero stays interactive without hurting Core Web Vitals.
 */
(function () {
  "use strict";

  var TAU = Math.PI * 2;

  function createOrb(canvas) {
    var ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return null;

    var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // Coarse pointer / small screens get a single static frame instead of a
    // live loop — the concept still reads, at zero ongoing cost.
    var staticOnly =
      window.matchMedia("(pointer: coarse)").matches ||
      window.matchMedia("(max-width: 767px)").matches;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var w = 0;
    var h = 0;
    var radius = 0;
    var points = [];
    var arcs = [];
    var rafId = 0;
    var running = false;
    var rotX = -0.32;
    var rotY = 0;
    var targetRotX = -0.32;
    var targetRotY = 0;
    var lastArc = 0;

    // Particle budget halved from the original (130/200/260) to cut per-frame
    // projection + mesh cost roughly in half without visibly thinning the orb.
    function pointCount() {
      var area = w * h;
      if (area < 90000) return 65;
      if (area < 200000) return 100;
      return 130;
    }

    /* Fibonacci sphere gives an even distribution without clustering at poles. */
    function buildPoints() {
      var n = pointCount();
      var golden = Math.PI * (3 - Math.sqrt(5));
      points = new Array(n);
      for (var i = 0; i < n; i += 1) {
        var y = 1 - (i / (n - 1)) * 2;
        var r = Math.sqrt(Math.max(0, 1 - y * y));
        var theta = golden * i;
        points[i] = {
          x: Math.cos(theta) * r,
          y: y,
          z: Math.sin(theta) * r,
          seed: Math.random() * TAU,
        };
      }
    }

    function resize() {
      var rect = canvas.getBoundingClientRect();
      w = Math.max(1, Math.round(rect.width));
      h = Math.max(1, Math.round(rect.height));
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      radius = Math.min(w, h) * 0.34;
      buildPoints();
    }

    function project(p, cosX, sinX, cosY, sinY) {
      // Rotate around Y then X, then apply a light perspective divide.
      var x1 = p.x * cosY - p.z * sinY;
      var z1 = p.x * sinY + p.z * cosY;
      var y2 = p.y * cosX - z1 * sinX;
      var z2 = p.y * sinX + z1 * cosX;
      var persp = 1.9 / (2.6 - z2);
      return {
        sx: w / 2 + x1 * radius * persp,
        sy: h / 2 + y2 * radius * persp,
        depth: (z2 + 1) / 2,
        scale: persp,
      };
    }

    function spawnArc(now) {
      if (points.length < 2) return;
      var a = (Math.random() * points.length) | 0;
      var b = (a + 4 + ((Math.random() * 10) | 0)) % points.length;
      arcs.push({ a: a, b: b, born: now, life: 260 + Math.random() * 220 });
      if (arcs.length > 7) arcs.shift();
    }

    function drawArc(from, to, alpha) {
      // Jagged midpoints read as an electric discharge rather than a plain line.
      var segments = 4;
      ctx.beginPath();
      ctx.moveTo(from.sx, from.sy);
      for (var s = 1; s < segments; s += 1) {
        var t = s / segments;
        var jitter = (Math.random() - 0.5) * 14;
        ctx.lineTo(
          from.sx + (to.sx - from.sx) * t + jitter,
          from.sy + (to.sy - from.sy) * t + jitter
        );
      }
      ctx.lineTo(to.sx, to.sy);
      ctx.strokeStyle = "rgba(0, 240, 255, " + alpha.toFixed(3) + ")";
      ctx.lineWidth = 1.1;
      ctx.shadowColor = "rgba(0, 240, 255, 0.9)";
      ctx.shadowBlur = 10;
      ctx.stroke();
      ctx.shadowBlur = 0;
    }

    function frame(now) {
      if (!running) return;

      rotY += 0.0022;
      rotX += (targetRotX - rotX) * 0.05;
      rotY += (targetRotY - rotY) * 0.02;

      var cosX = Math.cos(rotX);
      var sinX = Math.sin(rotX);
      var cosY = Math.cos(rotY);
      var sinY = Math.sin(rotY);

      ctx.clearRect(0, 0, w, h);

      var projected = new Array(points.length);
      var i;
      for (i = 0; i < points.length; i += 1) {
        projected[i] = project(points[i], cosX, sinX, cosY, sinY);
      }

      // Connective mesh — only near neighbours, keeps it readable and cheap.
      ctx.lineWidth = 0.6;
      for (i = 0; i < projected.length; i += 1) {
        var p = projected[i];
        if (p.depth < 0.35) continue;
        for (var j = i + 1; j < Math.min(i + 6, projected.length); j += 1) {
          var q = projected[j];
          if (q.depth < 0.35) continue;
          var dx = p.sx - q.sx;
          var dy = p.sy - q.sy;
          var dist = Math.sqrt(dx * dx + dy * dy);
          if (dist > radius * 0.42) continue;
          var la = (1 - dist / (radius * 0.42)) * 0.16 * p.depth;
          ctx.strokeStyle = "rgba(0, 240, 255, " + la.toFixed(3) + ")";
          ctx.beginPath();
          ctx.moveTo(p.sx, p.sy);
          ctx.lineTo(q.sx, q.sy);
          ctx.stroke();
        }
      }

      // Nodes
      for (i = 0; i < projected.length; i += 1) {
        var pt = projected[i];
        var pulse = 0.6 + Math.sin(now / 900 + points[i].seed) * 0.4;
        var size = (0.7 + pt.depth * 1.5) * pt.scale * pulse;
        var alpha = 0.18 + pt.depth * 0.72;
        var violet = pt.depth > 0.72 && i % 7 === 0;
        ctx.beginPath();
        ctx.arc(pt.sx, pt.sy, Math.max(0.3, size), 0, TAU);
        ctx.fillStyle = violet
          ? "rgba(168, 85, 247, " + alpha.toFixed(3) + ")"
          : "rgba(0, 240, 255, " + alpha.toFixed(3) + ")";
        ctx.fill();
      }

      // Electric discharges between nodes
      if (!reduced && now - lastArc > 420) {
        lastArc = now;
        spawnArc(now);
      }

      for (i = arcs.length - 1; i >= 0; i -= 1) {
        var arc = arcs[i];
        var age = now - arc.born;
        if (age > arc.life) {
          arcs.splice(i, 1);
          continue;
        }
        var pa = projected[arc.a];
        var pb = projected[arc.b];
        if (!pa || !pb || pa.depth < 0.4 || pb.depth < 0.4) continue;
        drawArc(pa, pb, (1 - age / arc.life) * 0.75);
      }

      rafId = window.requestAnimationFrame(frame);
    }

    function start() {
      if (running) return;
      running = true;
      // Parallax pointer tracking only matters while the orb is live + visible.
      window.addEventListener("pointermove", onPointer, { passive: true });
      rafId = window.requestAnimationFrame(frame);
    }

    function stop() {
      running = false;
      window.removeEventListener("pointermove", onPointer);
      if (rafId) window.cancelAnimationFrame(rafId);
      rafId = 0;
    }

    function onPointer(e) {
      var rect = canvas.getBoundingClientRect();
      var nx = (e.clientX - rect.left) / rect.width - 0.5;
      var ny = (e.clientY - rect.top) / rect.height - 0.5;
      targetRotY = rotY + nx * 0.6;
      targetRotX = -0.32 + ny * 0.5;
    }

    resize();

    if (reduced || staticOnly) {
      // One static frame still communicates the concept without any loop,
      // pointer listener or repaint cost.
      running = true;
      frame(0);
      running = false;
      canvas.classList.add("is-live");
      return { destroy: function () {} };
    }

    var resizeTimer = 0;
    function onResize() {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(resize, 180);
    }

    window.addEventListener("resize", onResize, { passive: true });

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

    canvas.classList.add("is-live");

    return {
      destroy: function () {
        stop();
        window.removeEventListener("resize", onResize);
        window.removeEventListener("pointermove", onPointer);
      },
    };
  }

  function init() {
    // Mount inside the display, not the stage: the display paints an opaque
    // panel background that would otherwise cover the orb entirely.
    var host =
      document.getElementById("heroCanvasDisplay") ||
      document.getElementById("heroParallaxStage");
    if (!host || document.getElementById("heroOrb")) return;

    var canvas = document.createElement("canvas");
    canvas.id = "heroOrb";
    canvas.className = "hero-orb";
    canvas.setAttribute("aria-hidden", "true");

    var bg = host.querySelector(".hero__canvas-bg");
    if (bg && bg.parentNode === host) {
      host.insertBefore(canvas, bg.nextSibling);
    } else {
      host.insertBefore(canvas, host.firstChild);
    }

    createOrb(canvas);
  }

  window.initHeroOrb = init;

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
