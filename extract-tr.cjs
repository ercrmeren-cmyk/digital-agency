const fs = require("fs");
const path = require("path");
const html = fs.readFileSync(path.join(__dirname, "index.html"), "utf8");
const tr = {};
const re = /data-i18n="([^"]+)"[^>]*>([^<]+)</g;
let m;
while ((m = re.exec(html)) !== null) {
  tr[m[1]] = m[2]
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .trim();
}
const reA = /data-i18n-aria="([^"]+)"[^>]*aria-label="([^"]+)"/g;
while ((m = reA.exec(html)) !== null) {
  tr[m[1]] = m[2].trim();
}
fs.writeFileSync(path.join(__dirname, "extracted-tr.json"), JSON.stringify(tr, null, 2), "utf8");
console.log("keys", Object.keys(tr).length);
