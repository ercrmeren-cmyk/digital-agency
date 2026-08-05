/**
 * Cursor-following spotlight on dark-themed cards site-wide.
 */
(function () {
  // NOTE: .service-card is intentionally omitted — service-fx.js owns the
  // spotlight + tilt for service cards, so binding it here too would run two
  // mousemove-driven spotlight systems on the same elements.
  var CARD_SELECTORS = [
    ".portfolio-card",
    ".why-card",
    ".blog-card",
    ".problem__panel",
    ".contact-form-card",
    ".contact-side__card"
  ].join(",");

  var hoverCapable = window.matchMedia("(hover: hover) and (pointer: fine)");
  var reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  function isDarkTheme() {
    return document.documentElement.getAttribute("data-theme") === "dark";
  }

  function injectLayers(card) {
    if (card.querySelector(".card-cursor-spot")) return;

    var spot = document.createElement("span");
    spot.className = "card-cursor-spot";
    spot.setAttribute("aria-hidden", "true");

    var border = document.createElement("span");
    border.className = "card-cursor-border";
    border.setAttribute("aria-hidden", "true");

    card.insertBefore(border, card.firstChild);
    card.insertBefore(spot, card.firstChild);
  }

  function bindCard(card) {
    injectLayers(card);

    if (reducedMotion.matches) {
      card.classList.add("card--spot-static");
      return;
    }

    if (!hoverCapable.matches) return;

    var rafId = 0;
    var pendingX = 50;
    var pendingY = 50;

    function applySpot() {
      rafId = 0;
      if (!isDarkTheme()) return;
      card.style.setProperty("--spot-x", pendingX + "%");
      card.style.setProperty("--spot-y", pendingY + "%");
    }

    card.addEventListener(
      "mousemove",
      function (e) {
        if (!isDarkTheme()) return;
        var rect = card.getBoundingClientRect();
        pendingX = ((e.clientX - rect.left) / rect.width) * 100;
        pendingY = ((e.clientY - rect.top) / rect.height) * 100;
        if (!rafId) {
          rafId = window.requestAnimationFrame(applySpot);
        }
      },
      { passive: true }
    );

    card.addEventListener("mouseenter", function () {
      if (!isDarkTheme()) return;
      card.classList.add("card--cursor-lit");
    });

    card.addEventListener("mouseleave", function () {
      card.classList.remove("card--cursor-lit");
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    });
  }

  function initCardSpotlight() {
    var cards = document.querySelectorAll(CARD_SELECTORS);
    if (!cards.length) return;

    cards.forEach(bindCard);

    reducedMotion.addEventListener("change", function () {
      cards.forEach(function (card) {
        card.classList.toggle("card--spot-static", reducedMotion.matches);
      });
    });
  }

  window.initCardSpotlight = initCardSpotlight;
})();
