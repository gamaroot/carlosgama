import { readFileSync } from "node:fs";
const root = process.argv[2];
const src = readFileSync(root + "/translations.js", "utf8");
const T = new Function(src + "; return TRANSLATIONS;")();
const en = Object.keys(T.en), fr = Object.keys(T.fr);
const onlyEn = en.filter(k => !(k in T.fr)), onlyFr = fr.filter(k => !(k in T.en));
console.log("en", en.length, "fr", fr.length, "onlyEn", onlyEn, "onlyFr", onlyFr);
const html = readFileSync(root + "/index.html", "utf8");
const js = readFileSync(root + "/script.js", "utf8");
const used = new Set();
for (const m of html.matchAll(/data-i18n="([^"]+)"/g)) used.add(m[1]);
for (const m of html.matchAll(/data-i18n-attr="([^"]+)"/g)) for (const p of m[1].split(/[;,]\s*/)) used.add(p.split(":")[1]);
for (const m of html.matchAll(/data-say="([^"]+)"/g)) used.add(m[1]);
for (const m of js.matchAll(/(?:text|say)\('([a-z0-9_.\-]+)'/gi)) used.add(m[1]);
const missing = [...used].filter(k => k && !(k in T.en));
const unused = en.filter(k => !used.has(k));
console.log("used", used.size, "missing", missing);
console.log("unused", unused);
const strip = s => s.replace(/\s+/g, " ").trim();
const mism = [];
for (const m of html.matchAll(/data-i18n="([^"]+)"[^>]*>([\s\S]*?)<\/(?:[a-z0-9]+)>/g)) {
  const k = m[1]; if (!(k in T.en)) continue;
  const inner = strip(m[2]);
  const val = strip(T.en[k]);
  if (!val.startsWith(inner.slice(0, 24)) ) mism.push([k, inner.slice(0, 60), val.slice(0, 60)]);
}
console.log("inlineMismatch", mism.length); for (const x of mism) console.log(x);
