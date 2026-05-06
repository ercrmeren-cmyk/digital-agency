const fs = require("fs");
const path = require("path");

const tr = JSON.parse(
  fs.readFileSync(path.join(__dirname, "extracted-tr.json"), "utf8")
);
const html = fs.readFileSync(path.join(__dirname, "index.html"), "utf8");

const md = html.match(/<meta\s+name="description"\s+content="([^"]*)"/i);
const ti = html.match(/<title>([^<]+)<\/title>/i);
if (md) tr.meta_description = md[1].trim();
if (ti) tr.page_title = ti[1].trim();

Object.assign(tr, {
  wa_msg: "Merhaba, Ern Web Studio hakkında bilgi almak istiyorum. Bu numaradan bana ulaşabilirsiniz.",
  theme_aria_dark: "Koyu tema ile görünümü değiştir",
  theme_aria_light: "Açık tema ile görünümü değiştir",
  nav_toggle_open: "Menüyü aç veya kapat",
  nav_toggle_close: "Menüyü kapat",
  nav_toggle_open_short: "Menüyü aç",
});

const en = JSON.parse(
  fs.readFileSync(path.join(__dirname, "translations-en.json"), "utf8")
);

fs.writeFileSync(
  path.join(__dirname, "i18n.js"),
  "window.ERN_I18N=" + JSON.stringify({ tr, en }) + ";",
  "utf8"
);
console.log(
  "OK",
  "tr keys",
  Object.keys(tr).length,
  "en keys",
  Object.keys(en).length
);
