import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { Script } from "node:vm";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const templatePath = path.join(root, "src", "index.template.html");
const cssPath = path.join(root, "src", "styles.css");
const outputPath = path.join(root, "index.html");

const [template, css] = await Promise.all([
  readFile(templatePath, "utf8"),
  readFile(cssPath, "utf8"),
]);

const modules = ["story.js", "i18n.js", "engine.js", "exporter.js", "app.js"];
const source = [];

for (const moduleName of modules) {
  const file = await readFile(path.join(root, "src", moduleName), "utf8");
  const body = file
    .replace(/^import[\s\S]*?from\s+["'][^"']+["'];\s*$/gm, "")
    .replace(/^export\s+/gm, "")
    .trim();
  source.push(`/* --- ${moduleName} --- */\n${body}`);
}

const js = `(() => {\n"use strict";\n\n${source.join("\n\n")}\n})();`.replace(
  /<\/script/gi,
  "<\\/script",
);

// Catch syntax errors before writing the single-file build.
new Script(js, { filename: "index.html#inline-script" });

let html = template.replace("/*__STYLES__*/", () => css.trim());
html = html.replace("/*__SCRIPT__*/", () => js.trim());
await writeFile(outputPath, html, "utf8");

console.log(`Built index.html (${(Buffer.byteLength(html) / 1024).toFixed(1)} KiB)`);
