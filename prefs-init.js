(function () {
  "use strict";

  var STORAGE_THEME = "ernwebstudio-theme";
  var STORAGE_LANG = "ernwebstudio-lang";
  var root = document.documentElement;

  try {
    var storedTheme = localStorage.getItem(STORAGE_THEME);
    var prefersDark =
      window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
    var theme =
      storedTheme === "dark" || storedTheme === "light"
        ? storedTheme
        : prefersDark
          ? "dark"
          : "light";

    if (theme === "dark") {
      root.setAttribute("data-theme", "dark");
    } else {
      root.removeAttribute("data-theme");
    }

    var storedLang = localStorage.getItem(STORAGE_LANG);
    var lang = storedLang === "en" || storedLang === "tr" ? storedLang : "tr";
    root.setAttribute("lang", lang === "en" ? "en" : "tr");
    root.setAttribute("data-lang", lang);
  } catch (e) {
    root.setAttribute("data-lang", "tr");
  }
})();
