import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const root = process.cwd();
const files = [];
function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === ".git" || entry.name === "node_modules") continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else files.push(path.relative(root, full).replaceAll(path.sep, "/"));
  }
}
walk(root);
const fileSet = new Set(files);
const htmlFiles = files.filter((f) => f.endsWith(".html"));
const errors = [];
const docs = new Map();

for (const file of htmlFiles) {
  const source = fs.readFileSync(path.join(root, file), "utf8");
  docs.set(file, source);
  const ids = [...source.matchAll(/\bid=["']([^"']+)["']/gi)].map((m) => m[1]);
  const seen = new Set();
  for (const id of ids) {
    if (seen.has(id)) errors.push(file + ": duplicate id #" + id);
    seen.add(id);
  }

  for (const match of source.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
    const attrs = match[1];
    const body = match[2];
    if (/application\/ld\+json/i.test(attrs)) {
      try { JSON.parse(body); } catch (e) { errors.push(file + ": invalid JSON-LD: " + e.message); }
    } else if (body.trim()) {
      try { new vm.Script(body, { filename: file + " inline script" }); }
      catch (e) { errors.push(file + ": inline JavaScript syntax error: " + e.message); }
    }
  }

  const refs = [...source.matchAll(/(?:src|href)=["']([^"']+)["']/gi)].map((m) => m[1]);
  for (const ref of refs) {
    if (!ref || /^(?:[a-z]+:|\/\/|data:|#)/i.test(ref)) continue;
    const pathname = decodeURIComponent(ref.split(/[?#]/)[0]);
    if (!pathname) continue;
    const target = (pathname.startsWith("/")
      ? pathname.slice(1)
      : path.posix.normalize(path.posix.join(path.posix.dirname(file), pathname))) || "index.html";
    if (target.endsWith("/")) {
      if (!fileSet.has(target + "index.html")) errors.push(file + ": missing local target " + ref);
    } else if (!fileSet.has(target) && !fileSet.has(target + ".html") && !fileSet.has(target + "/index.html")) {
      errors.push(file + ": missing local target " + ref);
    }
  }

  if (file !== "404.html" && !file.startsWith("seo/")) {
    if (!/<title>[^<]+<\/title>/i.test(source)) errors.push(file + ": missing page title");
    if (!/<link[^>]+rel=["']canonical["']/i.test(source)) errors.push(file + ": missing canonical URL");
  }
}

const sitemapPath = path.join(root, "sitemap.xml");
if (!fs.existsSync(sitemapPath)) errors.push("Missing sitemap.xml");
else {
  const xml = fs.readFileSync(sitemapPath, "utf8");
  if (!xml.includes("<urlset") || !xml.includes("</urlset>")) errors.push("sitemap.xml: malformed urlset");
  const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].trim());
  if (!urls.length) errors.push("sitemap.xml: no URL entries");
  for (const url of urls) {
    try {
      const parsed = new URL(url);
      if (parsed.hostname !== "fashionbuddy.pages.dev") errors.push("sitemap.xml: unexpected host " + url);
      const target = decodeURIComponent(parsed.pathname.replace(/^\//, "")) || "index.html";
      if (!fileSet.has(target)) errors.push("sitemap.xml: URL has no matching file " + url);
    } catch { errors.push("sitemap.xml: invalid URL " + url); }
  }
}

if (errors.length) {
  console.error("Fashion Buddy validation failed:");
  for (const error of errors) console.error(" - " + error);
  process.exit(1);
}
console.log("Fashion Buddy validation passed: " + htmlFiles.length + " HTML files, inline scripts, JSON-LD, local assets/links, canonicals and sitemap.");
