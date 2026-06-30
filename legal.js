(function () {
  "use strict";

  var pageKey = document.body.getAttribute("data-legal-page");
  if (!pageKey || !window.ERN_LEGAL) return;

  var contentEl = document.getElementById("legalContent");
  var titleEl = document.querySelector("[data-legal-title]");
  var updatedEl = document.querySelector("[data-legal-updated]");
  var introEl = document.querySelector("[data-legal-intro]");
  if (!contentEl) return;

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function getLang() {
    var lang = document.documentElement.getAttribute("lang") || "tr";
    return lang === "en" ? "en" : "tr";
  }

  function getDict() {
    var pack = window.ERN_I18N || {};
    var lang = getLang();
    return pack[lang] || pack.tr || {};
  }

  function renderSection(section) {
    var html = '<section class="legal-prose__section" id="' + escapeHtml(section.id) + '">';
    html += "<h2>" + escapeHtml(section.heading) + "</h2>";

    (section.paragraphs || []).forEach(function (p) {
      html += "<p>" + escapeHtml(p) + "</p>";
    });

    if (section.list && section.list.length) {
      html += "<ul>";
      section.list.forEach(function (item) {
        html += "<li>" + escapeHtml(item) + "</li>";
      });
      html += "</ul>";
    }

    (section.paragraphsAfter || []).forEach(function (p) {
      html += "<p>" + escapeHtml(p) + "</p>";
    });

    html += "</section>";
    return html;
  }

  function renderLegal(lang) {
    var pack = window.ERN_LEGAL[lang] || window.ERN_LEGAL.tr;
    var doc = pack[pageKey];
    if (!doc) return;

    var dict = getDict();
    var updatedLabel = dict.legal_updated_label || "Son güncelleme";

    if (titleEl) titleEl.textContent = doc.title;
    if (updatedEl) {
      updatedEl.textContent = updatedLabel + ": " + doc.updated;
    }
    if (introEl) introEl.textContent = doc.intro;

    contentEl.innerHTML = doc.sections.map(renderSection).join("");

    document.title = doc.pageTitle;

    var meta = document.querySelector('meta[name="description"]');
    if (meta && doc.metaDescription) {
      meta.setAttribute("content", doc.metaDescription);
    }

    document.querySelectorAll(".legal-nav__link").forEach(function (link) {
      var target = link.getAttribute("data-legal-nav");
      link.classList.toggle("is-active", target === pageKey);
      link.setAttribute("aria-current", target === pageKey ? "page" : "false");
    });
  }

  function init() {
    renderLegal(getLang());
    document.addEventListener("ern:languageChanged", function (e) {
      var lang = e.detail && e.detail.lang ? e.detail.lang : getLang();
      renderLegal(lang === "en" ? "en" : "tr");
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
