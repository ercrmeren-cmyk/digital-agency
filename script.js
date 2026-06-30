(function () {
  "use strict";

  var STORAGE_THEME = "ernwebstudio-theme";
  var STORAGE_LANG = "ernwebstudio-lang";

  var navToggle = document.getElementById("navToggle");
  var primaryNav = document.getElementById("primaryNav");
  var navBackdrop = document.getElementById("navBackdrop");
  var themeToggle = document.getElementById("themeToggle");
  var siteHeader = document.getElementById("siteHeader");
  var yearEl = document.getElementById("year");
  var langTr = document.getElementById("langTr");
  var langEn = document.getElementById("langEn");
  var waBtn = document.getElementById("waCta");

  function getStoredTheme() {
    try {
      return localStorage.getItem(STORAGE_THEME);
    } catch (e) {
      return null;
    }
  }

  function setStoredTheme(theme) {
    try {
      localStorage.setItem(STORAGE_THEME, theme);
    } catch (e) {
      /* ignore */
    }
  }

  function applyTheme(theme) {
    var root = document.documentElement;
    if (theme === "dark") {
      root.setAttribute("data-theme", "dark");
    } else {
      root.removeAttribute("data-theme");
    }
    if (themeToggle) {
      themeToggle.setAttribute("aria-pressed", theme === "dark" ? "true" : "false");
      var dict = getLangDict();
      themeToggle.setAttribute(
        "aria-label",
        theme === "dark" ? dict.theme_aria_light : dict.theme_aria_dark
      );
    }
  }

  function initTheme() {
    var stored = getStoredTheme();
    var prefersDark =
      window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
    var theme = stored === "dark" || stored === "light" ? stored : prefersDark ? "dark" : "light";
    applyTheme(theme);
  }

  function toggleTheme() {
    var isDark = document.documentElement.getAttribute("data-theme") === "dark";
    var next = isDark ? "light" : "dark";
    applyTheme(next);
    setStoredTheme(next);
  }

  function getStoredLang() {
    try {
      return localStorage.getItem(STORAGE_LANG);
    } catch (e) {
      return null;
    }
  }

  function setStoredLang(lang) {
    try {
      localStorage.setItem(STORAGE_LANG, lang);
    } catch (e) {
      /* ignore */
    }
  }

  function getLangDict() {
    var lang = document.documentElement.getAttribute("lang") || "tr";
    var pack = window.ERN_I18N || {};
    return pack[lang] || pack.tr || {};
  }

  function applyTranslations(lang) {
    var pack = window.ERN_I18N || {};
    var dict = pack[lang] || pack.tr || {};
    document.documentElement.setAttribute("lang", lang === "en" ? "en" : "tr");
    document.documentElement.setAttribute("data-lang", lang);

    var titleEl = document.querySelector("title");
    if (titleEl && dict.page_title) titleEl.textContent = dict.page_title;

    var meta = document.querySelector('meta[name="description"]');
    if (meta && dict.meta_description) meta.setAttribute("content", dict.meta_description);

    document.querySelectorAll("[data-i18n]").forEach(function (el) {
      var key = el.getAttribute("data-i18n");
      if (key && dict[key] !== undefined) el.textContent = dict[key];
    });

    document.querySelectorAll("[data-i18n-html]").forEach(function (el) {
      var key = el.getAttribute("data-i18n-html");
      if (key && dict[key] !== undefined) el.innerHTML = dict[key];
    });

    document.querySelectorAll("[data-i18n-placeholder]").forEach(function (el) {
      var key = el.getAttribute("data-i18n-placeholder");
      if (key && dict[key] !== undefined) el.setAttribute("placeholder", dict[key]);
    });

    document.querySelectorAll("[data-i18n-aria]").forEach(function (el) {
      var key = el.getAttribute("data-i18n-aria");
      if (key && dict[key] !== undefined) el.setAttribute("aria-label", dict[key]);
    });

    document.querySelectorAll("[data-i18n-alt]").forEach(function (el) {
      var key = el.getAttribute("data-i18n-alt");
      if (key && dict[key] !== undefined) el.setAttribute("alt", dict[key]);
    });

    if (langTr && langEn) {
      langTr.classList.toggle("is-active", lang === "tr");
      langEn.classList.toggle("is-active", lang === "en");
      langTr.setAttribute("aria-pressed", lang === "tr" ? "true" : "false");
      langEn.setAttribute("aria-pressed", lang === "en" ? "true" : "false");
    }

    if (waBtn && dict.wa_msg) {
      waBtn.setAttribute("href", "https://wa.me/905072882279?text=" + encodeURIComponent(dict.wa_msg));
    }

    var isDark = document.documentElement.getAttribute("data-theme") === "dark";
    if (themeToggle && dict.theme_aria_light && dict.theme_aria_dark) {
      themeToggle.setAttribute(
        "aria-label",
        isDark ? dict.theme_aria_light : dict.theme_aria_dark
      );
    }

    if (navToggle && dict.nav_toggle_open && dict.nav_toggle_close) {
      var open = primaryNav && primaryNav.classList.contains("is-open");
      navToggle.setAttribute(
        "aria-label",
        open ? dict.nav_toggle_close : dict.nav_toggle_open
      );
    }

    document.dispatchEvent(
      new CustomEvent("ern:languageChanged", {
        detail: { lang: lang, dict: dict },
      })
    );

    setStoredLang(lang);
  }

  function initLang() {
    var stored = getStoredLang();
    var lang = stored === "en" || stored === "tr" ? stored : "tr";
    applyTranslations(lang);

    function bind(btn, targetLang) {
      if (!btn) return;
      btn.addEventListener("click", function () {
        applyTranslations(targetLang);
      });
    }
    bind(langTr, "tr");
    bind(langEn, "en");
  }

  function setNavOpen(open) {
    if (!primaryNav || !navToggle) return;
    primaryNav.classList.toggle("is-open", open);
    navToggle.setAttribute("aria-expanded", open ? "true" : "false");
    document.body.classList.toggle("nav-open", open);
    if (navBackdrop) {
      navBackdrop.setAttribute("aria-hidden", open ? "false" : "true");
    }
    var dict = getLangDict();
    navToggle.setAttribute("aria-label", open ? dict.nav_toggle_close : dict.nav_toggle_open);
  }

  function closeNav() {
    setNavOpen(false);
  }

  function initNav() {
    if (!navToggle || !primaryNav) return;

    navToggle.addEventListener("click", function () {
      var open = !primaryNav.classList.contains("is-open");
      setNavOpen(open);
    });

    primaryNav.querySelectorAll('a[href^="#"]').forEach(function (link) {
      link.addEventListener("click", function () {
        if (window.matchMedia("(max-width: 959px)").matches) {
          closeNav();
        }
      });
    });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") closeNav();
    });

    window.addEventListener("resize", function () {
      if (window.innerWidth >= 960) closeNav();
    });

    if (navBackdrop) {
      navBackdrop.addEventListener("click", function () {
        closeNav();
      });
    }

  }

  function syncHeaderMetrics() {
    var headerHeight = siteHeader ? siteHeader.offsetHeight : 0;
    var root = document.documentElement;
    root.style.setProperty("--topbar-h", "0px");
    root.style.setProperty("--header-h", headerHeight + "px");
  }

  function getFixedHeaderHeight() {
    var h = siteHeader ? siteHeader.offsetHeight : 0;
    return h + 16;
  }

  function smoothScrollToHash(hash) {
    if (!hash || hash === "#") return;
    var target = document.querySelector(hash);
    if (!target) return;
    var top = target.getBoundingClientRect().top + window.scrollY - getFixedHeaderHeight();
    window.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
  }

  function initSmoothScroll() {
    document.querySelectorAll('a[href^="#"]').forEach(function (anchor) {
      anchor.addEventListener("click", function (e) {
        var href = anchor.getAttribute("href");
        if (!href || href.length < 2) return;
        var target = document.querySelector(href);
        if (!target) return;
        e.preventDefault();
        if (history.pushState) {
          history.pushState(null, "", href);
        } else {
          location.hash = href;
        }
        smoothScrollToHash(href);
      });
    });
  }

  var sectionSelectors = [
    "#anasayfa",
    "#hizmetler",
    "#kurumsal",
    "#neden-biz",
    "#referanslar",
    "#blog",
    "#iletisim",
  ];

  function initScrollSpy() {
    var navLinks = document.querySelectorAll(".nav__link[data-section]");
    if (!navLinks.length) return;

    var sections = sectionSelectors
      .map(function (sel) {
        return document.querySelector(sel);
      })
      .filter(Boolean);

    if (!sections.length) return;

    function updateActive() {
      var scrollPos = window.scrollY + getFixedHeaderHeight();
      var current = sections[0];
      for (var i = 0; i < sections.length; i++) {
        var sec = sections[i];
        if (sec.offsetTop <= scrollPos) {
          current = sec;
        }
      }

      var id = current.getAttribute("id");
      var matchSection = id;

      if (id === "neden-biz") {
        matchSection = "kurumsal";
      }

      navLinks.forEach(function (link) {
        var sec = link.getAttribute("data-section");
        link.classList.toggle("is-active", sec === matchSection);
      });
    }

    var ticking = false;
    window.addEventListener(
      "scroll",
      function () {
        if (!ticking) {
          window.requestAnimationFrame(function () {
            updateActive();
            ticking = false;
          });
          ticking = true;
        }
      },
      { passive: true }
    );

    updateActive();
  }

  function initHeaderScroll() {
    if (!siteHeader) return;
    var onScroll = function () {
      siteHeader.classList.toggle("is-scrolled", window.scrollY > 24);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  function initReveal() {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      document.querySelectorAll(".reveal").forEach(function (el) {
        el.classList.add("is-visible");
      });
      return;
    }

    var els = document.querySelectorAll(".reveal");
    if (!els.length || !("IntersectionObserver" in window)) {
      els.forEach(function (el) {
        el.classList.add("is-visible");
      });
      return;
    }

    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { root: null, rootMargin: "0px 0px -8% 0px", threshold: 0.08 }
    );

    els.forEach(function (el) {
      observer.observe(el);
    });
  }

  function initHeroEnter() {
    var hero = document.querySelector(".hero");
    if (!hero) return;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      hero.classList.add("hero--entered");
      return;
    }

    requestAnimationFrame(function () {
      hero.classList.add("hero--entered");
    });
  }

  function initHeroParallax() {
    var hero = document.getElementById("heroParallaxRoot");
    var stage = document.getElementById("heroParallaxStage");
    var canvas = document.getElementById("heroCanvasDisplay");
    if (!hero || !stage) return;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;

    hero.addEventListener(
      "mousemove",
      function (e) {
        var rect = hero.getBoundingClientRect();
        var px = (e.clientX - rect.left) / rect.width - 0.5;
        var py = (e.clientY - rect.top) / rect.height - 0.5;
        stage.style.setProperty("--px", String(px));
        stage.style.setProperty("--py", String(py));
      },
      { passive: true }
    );

    hero.addEventListener("mouseleave", function () {
      stage.style.setProperty("--px", "0");
      stage.style.setProperty("--py", "0");
    });

    if (!canvas) return;

    canvas.addEventListener(
      "mousemove",
      function (e) {
        var rect = canvas.getBoundingClientRect();
        var tx = (e.clientX - rect.left) / rect.width - 0.5;
        var ty = (e.clientY - rect.top) / rect.height - 0.5;
        canvas.style.setProperty("--tilt-x", String(tx));
        canvas.style.setProperty("--tilt-y", String(ty));
      },
      { passive: true }
    );

    canvas.addEventListener("mouseleave", function () {
      canvas.style.setProperty("--tilt-x", "0");
      canvas.style.setProperty("--tilt-y", "0");
    });
  }

  function initHeroStatCount() {
    var statsRoot = document.querySelector(".hero__stats");
    if (!statsRoot) return;

    var counters = statsRoot.querySelectorAll("[data-count]");
    if (!counters.length) return;

    var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    function runCount(el) {
      var target = parseFloat(el.getAttribute("data-count"), 10);
      var suffix = el.getAttribute("data-suffix") || "";
      var decimals = parseInt(el.getAttribute("data-decimals") || "0", 10);
      if (Number.isNaN(target)) return;

      if (reduced) {
        el.textContent = decimals ? target.toFixed(decimals) : String(Math.round(target)) + suffix;
        return;
      }

      var start = performance.now();
      var duration = 1400;

      function frame(now) {
        var t = Math.min(1, (now - start) / duration);
        var eased = 1 - Math.pow(1 - t, 3);
        var value = target * eased;
        el.textContent = decimals ? value.toFixed(decimals) : String(Math.round(value)) + suffix;
        if (t < 1) requestAnimationFrame(frame);
      }

      requestAnimationFrame(frame);
    }

    function trigger() {
      counters.forEach(runCount);
    }

    if (!("IntersectionObserver" in window)) {
      trigger();
      return;
    }

    var done = false;
    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting && !done) {
            done = true;
            trigger();
            observer.disconnect();
          }
        });
      },
      { threshold: 0.35 }
    );

    observer.observe(statsRoot);
  }

  function initYear() {
    if (yearEl) {
      yearEl.textContent = String(new Date().getFullYear());
    }
  }

  function initAboutElectricCard() {
    var frame = document.getElementById("aboutElectricCard");
    if (!frame) return;

    var touchLike = window.matchMedia("(hover: none), (pointer: coarse)");

    frame.addEventListener("click", function (e) {
      if (!touchLike.matches) return;
      e.stopPropagation();
      frame.classList.toggle("is-energized");
    });

    document.addEventListener("click", function (e) {
      if (touchLike.matches && !frame.contains(e.target)) {
        frame.classList.remove("is-energized");
      }
    });
  }

  initTheme();
  initLang();
  document.documentElement.classList.add("prefs-ready");
  syncHeaderMetrics();
  initHeroEnter();

  if (themeToggle) {
    themeToggle.addEventListener("click", toggleTheme);
  }

  initNav();
  initSmoothScroll();
  initScrollSpy();
  initHeaderScroll();
  initReveal();
  initYear();
  initHeroParallax();
  initHeroStatCount();
  initAboutElectricCard();

  if (typeof window.initEnergyLine === "function") {
    window.initEnergyLine();
  }

  if (typeof window.initCardSpotlight === "function") {
    window.initCardSpotlight();
  }

  if (typeof window.initProcessTimeline === "function") {
    window.initProcessTimeline();
  }

  if (typeof window.initPortfolioMetrics === "function") {
    window.initPortfolioMetrics();
  }

  window.addEventListener("resize", syncHeaderMetrics);
  document.addEventListener("ern:languageChanged", syncHeaderMetrics);

  window.addEventListener("storage", function (e) {
    if (e.key === STORAGE_THEME && e.newValue) {
      applyTheme(e.newValue === "dark" ? "dark" : "light");
    }
    if (e.key === STORAGE_LANG && (e.newValue === "tr" || e.newValue === "en")) {
      applyTranslations(e.newValue);
    }
  });

  // Keep a single contact destination across pages.
  document.querySelectorAll('a[href="#iletisim"]').forEach(function (link) {
    link.setAttribute("href", "contact.html");
  });
})();
