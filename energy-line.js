/**
 * Signature energy cable — contact page only.
 * Scroll-linked current + branch spark toward the contact hero heading.
 */
(function () {
  var CONTACT_SECTIONS = [{ headingSel: ".contact-hero__title" }];

  var root;
  var svg;
  var dimPath;
  var flowPath;
  var currentDot;
  var currentGlow;
  var branchLayer;
  var sections = [];
  var reducedMotion = false;
  var mobileQuery = window.matchMedia("(max-width: 767px)");
  var ticking = false;
  var cableLength = 0;

  function isContactPage() {
    return !!document.querySelector("main.contact-page");
  }

  function isLegalPage() {
    var main = document.getElementById("main");
    return main && main.classList.contains("legal-page");
  }

  function getLineX() {
    var vw = window.innerWidth;
    var gutter = Math.max(16, (vw - Math.min(1140, vw - (vw >= 768 ? 48 : 32))) / 2);
    return Math.max(10, gutter - 22);
  }

  function buildCablePath(x, y0, y1) {
    var mid = (y0 + y1) * 0.5;
    return (
      "M " +
      x +
      " " +
      y0 +
      " C " +
      (x - 3.5) +
      " " +
      (y0 + (mid - y0) * 0.45) +
      " " +
      (x + 3.5) +
      " " +
      (mid - (mid - y0) * 0.15) +
      " " +
      x +
      " " +
      mid +
      " S " +
      (x - 3) +
      " " +
      (y1 - (y1 - mid) * 0.25) +
      " " +
      x +
      " " +
      y1
    );
  }

  function buildBranchPath(x0, y0, x1) {
    var cx = x0 + (x1 - x0) * 0.42;
    return "M " + x0 + " " + y0 + " Q " + cx + " " + (y0 - 10) + " " + x1 + " " + y0;
  }

  function getScrollProgress() {
    var doc = document.documentElement;
    var max = Math.max(1, doc.scrollHeight - window.innerHeight);
    return Math.min(1, Math.max(0, window.scrollY / max));
  }

  function resolveSections() {
    var list = [];
    CONTACT_SECTIONS.forEach(function (cfg) {
      var heading = document.querySelector(cfg.headingSel);
      if (heading) list.push({ heading: heading, branch: null, armed: false });
    });
    return list;
  }

  function createDom() {
    root = document.createElement("div");
    root.id = "energyLine";
    root.className = "energy-line";
    root.setAttribute("aria-hidden", "true");

    root.innerHTML =
      '<svg class="energy-line__svg" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="none">' +
      "<defs>" +
      '<linearGradient id="energyCableGrad" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0%" stop-color="#22d3ee"/>' +
      '<stop offset="48%" stop-color="#6366f1"/>' +
      '<stop offset="100%" stop-color="#a855f7"/>' +
      "</linearGradient>" +
      '<filter id="energyCableGlow" x="-50%" y="-50%" width="200%" height="200%">' +
      '<feGaussianBlur in="SourceGraphic" stdDeviation="2.2" result="blur"/>' +
      '<feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>' +
      "</filter>" +
      "</defs>" +
      '<path class="energy-line__cable energy-line__cable--dim" fill="none"/>' +
      '<path class="energy-line__cable energy-line__cable--flow" fill="none"/>' +
      '<g class="energy-line__branches"></g>' +
      '<circle class="energy-line__current-glow" r="9" cx="0" cy="0"/>' +
      '<circle class="energy-line__current" r="3.5" cx="0" cy="0"/>' +
      "</svg>";

    document.body.appendChild(root);
    document.body.classList.add("has-energy-line");

    svg = root.querySelector(".energy-line__svg");
    dimPath = root.querySelector(".energy-line__cable--dim");
    flowPath = root.querySelector(".energy-line__cable--flow");
    currentDot = root.querySelector(".energy-line__current");
    currentGlow = root.querySelector(".energy-line__current-glow");
    branchLayer = root.querySelector(".energy-line__branches");

    sections.forEach(function (sec, i) {
      var branch = document.createElementNS("http://www.w3.org/2000/svg", "path");
      branch.setAttribute("class", "energy-line__branch");
      branch.setAttribute("fill", "none");
      branch.dataset.index = String(i);

      var spark = document.createElementNS("http://www.w3.org/2000/svg", "circle");
      spark.setAttribute("class", "energy-line__branch-spark");
      spark.setAttribute("r", "2.5");

      branchLayer.appendChild(branch);
      branchLayer.appendChild(spark);
      sec.branch = branch;
      sec.spark = spark;
    });

    if (reducedMotion) {
      root.classList.add("energy-line--static");
    }
  }

  function layoutCable() {
    var x = getLineX();
    var y0 = Math.max(56, parseInt(getComputedStyle(document.documentElement).getPropertyValue("--header-h"), 10) || 72);
    var y1 = window.innerHeight - 20;
    var d = buildCablePath(x, y0, y1);

    dimPath.setAttribute("d", d);
    flowPath.setAttribute("d", d);
    cableLength = dimPath.getTotalLength();

    root.style.setProperty("--cable-len", String(cableLength));

    if (!reducedMotion) {
      dimPath.style.strokeDasharray = String(cableLength);
      dimPath.style.strokeDashoffset = "0";
    }
  }

  function updateFlow() {
    var progress = getScrollProgress();
    var x = getLineX();
    var y0 = Math.max(56, parseInt(getComputedStyle(document.documentElement).getPropertyValue("--header-h"), 10) || 72);
    var y1 = window.innerHeight - 20;
    var d = buildCablePath(x, y0, y1);

    dimPath.setAttribute("d", d);
    flowPath.setAttribute("d", d);
    cableLength = dimPath.getTotalLength();

    if (reducedMotion) {
      currentDot.setAttribute("opacity", "0");
      currentGlow.setAttribute("opacity", "0");
      flowPath.style.strokeDasharray = "0 " + (cableLength + 1);
      return;
    }

    var flowLen = Math.max(0, progress * cableLength);
    flowPath.style.strokeDasharray = flowLen + " " + (cableLength + 2);

    var pt = dimPath.getPointAtLength(flowLen);
    currentDot.setAttribute("cx", String(pt.x));
    currentDot.setAttribute("cy", String(pt.y));
    currentGlow.setAttribute("cx", String(pt.x));
    currentGlow.setAttribute("cy", String(pt.y));
    currentDot.setAttribute("opacity", flowLen > 4 ? "1" : "0");
    currentGlow.setAttribute("opacity", flowLen > 4 ? "1" : "0");

    updateBranches(x);
  }

  function updateBranches(lineX) {
    var vh = window.innerHeight;

    sections.forEach(function (sec) {
      if (!sec.branch || !sec.heading) return;

      var rect = sec.heading.getBoundingClientRect();
      var cy = rect.top + rect.height * 0.5;
      var endX = rect.left - 14;
      var visible = rect.bottom > 0 && rect.top < vh && endX > lineX + 16;

      if (!visible) {
        sec.branch.setAttribute("opacity", "0");
        if (sec.spark) sec.spark.setAttribute("opacity", "0");
        if (cy > vh * 0.92) sec.armed = false;
        return;
      }

      var d = buildBranchPath(lineX, cy, endX);
      sec.branch.setAttribute("d", d);
      var bl = sec.branch.getTotalLength();
      sec.branch.style.setProperty("--branch-len", String(bl));

      var inZone = cy > vh * 0.28 && cy < vh * 0.72;

      if (inZone && !sec.armed && !reducedMotion) {
        sec.armed = true;
        sec.branch.setAttribute("opacity", "1");
        sec.branch.classList.remove("is-live");
        void sec.branch.offsetWidth;
        sec.branch.classList.add("is-live");
        sec.heading.classList.remove("is-energy-lit");
        void sec.heading.offsetWidth;
        sec.heading.classList.add("is-energy-lit");
        window.setTimeout(function () {
          sec.heading.classList.remove("is-energy-lit");
        }, 1500);
      } else if (!inZone && cy < vh * 0.15) {
        sec.armed = false;
        sec.branch.classList.remove("is-live");
      }

      if (reducedMotion) {
        sec.branch.setAttribute("opacity", inZone ? "0.35" : "0");
        sec.branch.style.strokeDashoffset = "0";
        sec.branch.style.strokeDasharray = String(bl);
      } else if (sec.branch.classList.contains("is-live")) {
        sec.branch.setAttribute("opacity", "1");
      } else {
        sec.branch.setAttribute("opacity", inZone ? "0.5" : "0.25");
      }

      if (sec.spark) {
        sec.spark.setAttribute("cx", String(endX));
        sec.spark.setAttribute("cy", String(cy));
        sec.spark.setAttribute("opacity", sec.branch.classList.contains("is-live") ? "1" : "0");
      }
    });
  }

  function onScrollOrResize() {
    if (!ticking) {
      ticking = true;
      window.requestAnimationFrame(function () {
        updateFlow();
        ticking = false;
      });
    }
  }

  function initEnergyLine() {
    if (root) return;
    if (!isContactPage()) return;
    if (isLegalPage()) return;
    if (mobileQuery.matches) return;

    sections = resolveSections();
    if (!sections.length) return;

    reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    createDom();
    layoutCable();
    updateFlow();

    if (!reducedMotion && !root.classList.contains("energy-line--drawn")) {
      root.classList.add("energy-line--drawn");
      dimPath.style.strokeDasharray = String(cableLength);
      dimPath.style.strokeDashoffset = String(cableLength);
      window.requestAnimationFrame(function () {
        dimPath.style.transition = "stroke-dashoffset 1.1s cubic-bezier(0.22, 1, 0.36, 1)";
        dimPath.style.strokeDashoffset = "0";
      });
    }

    window.addEventListener("scroll", onScrollOrResize, { passive: true });
    window.addEventListener("resize", onScrollOrResize, { passive: true });

    if (mobileQuery.addEventListener) {
      mobileQuery.addEventListener("change", onMobileChange);
    }
  }

  function onMobileChange(e) {
    if (e.matches) {
      teardown();
    } else {
      initEnergyLine();
    }
  }

  function teardown() {
    window.removeEventListener("scroll", onScrollOrResize);
    window.removeEventListener("resize", onScrollOrResize);
    if (mobileQuery.removeEventListener) {
      mobileQuery.removeEventListener("change", onMobileChange);
    }
    if (root && root.parentNode) root.parentNode.removeChild(root);
    document.body.classList.remove("has-energy-line");
    root = null;
    svg = null;
    sections = [];
  }

  window.initEnergyLine = initEnergyLine;
})();
