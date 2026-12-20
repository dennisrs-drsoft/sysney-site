import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { canonicalPath } from "../admin-api/src/services/site-analytics-model.mjs";

function walk(dir, visit, parts = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const file = join(dir, entry.name);
    if (entry.isDirectory()) walk(file, visit, [...parts, entry.name]);
    else if (entry.isFile()) visit(file, parts, entry.name);
  }
}

// Only actual public pages may be collected. Never infer routes from visitor-supplied URLs.
export function prepareAnalytics(root) {
  const paths = new Set(["/404"]);
  walk(join(root, "app"), (_, parts, name) => {
    if (!/^page\.(tsx?|jsx?|mdx)$/.test(name)) return;
    const segments = parts.filter(s => !/^\(.+\)$/.test(s));
    const path = canonicalPath("/" + segments.join("/"));
    if (path) paths.add(path);
  });
  walk(join(root, "public", "portfolio-demos"), (file, parts, name) => {
    if (name !== "index.html") return;
    const path = canonicalPath("/portfolio-demos/" + parts.join("/") + "/index.html");
    if (!path) return;
    paths.add(path);
    const html = readFileSync(file, "utf8");
    if (!/<script\b[^>]*\bsrc=["']\/site-analytics\.js(?:\?[^"']*)?["']/i.test(html)) {
      if (!/<\/head>/i.test(html)) throw Error("Demonstração sem cabeçalho: " + file);
      writeFileSync(file, html.replace(/<\/head>/i, '<script defer src="/site-analytics.js"></script></head>'));
    }
  });
  const pages = [...paths].sort();
  writeFileSync(join(root, "lib", "analytics-pages.generated.js"),
    "export const publicPages = " + JSON.stringify(pages) + ";\n");
  return pages;
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const pages = prepareAnalytics(fileURLToPath(new URL("../", import.meta.url)));
  console.log("Audiência habilitada em " + pages.length + " páginas, incluindo a 404.");
}
