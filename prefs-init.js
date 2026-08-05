(function () {
  "use strict";

  var STORAGE_THEME = "ernwebstudio-theme";
  var STORAGE_LANG = "ernwebstudio-lang";
  var root = document.documentElement;

  try {
    var storedTheme = localStorage.getItem(STORAGE_THEME);
    // Obsidian dark is the canonical brand experience; light is opt-in.
    var theme = storedTheme === "light" ? "light" : "dark";

    root.setAttribute("data-theme", theme);

    var storedLang = localStorage.getItem(STORAGE_LANG);
    var lang = storedLang === "en" || storedLang === "tr" ? storedLang : "tr";
    root.setAttribute("lang", lang === "en" ? "en" : "tr");
    root.setAttribute("data-lang", lang);
  } catch (e) {
    root.setAttribute("data-theme", "dark");
    root.setAttribute("data-lang", "tr");
  }
})();
