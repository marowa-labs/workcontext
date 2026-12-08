import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import nextConfig from "../next.config.ts";
import { docsCardLinks, docsSections } from "../app/lib/docs-nav.ts";
import { securityHeaders } from "../app/lib/security-headers.ts";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const pageFiles = new Set([
  "page.tsx",
  "page.ts",
  "page.jsx",
  "page.js",
  "page.mdx",
]);

type CompiledRedirect = {
  source: string;
  destination: string;
  permanent: boolean;
  match: RegExp;
};

function walkPages(directory: string, segments: string[], found: string[][]) {
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    if (
      entry.name === "node_modules" ||
      entry.name.startsWith("_") ||
      entry.name.startsWith("@")
    ) {
      continue;
    }
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      const isGroup = entry.name.startsWith("(") && entry.name.endsWith(")");
      walkPages(
        fullPath,
        isGroup ? segments : [...segments, entry.name],
        found,
      );
      continue;
    }
    if (pageFiles.has(entry.name)) found.push(segments);
  }
}

function segmentToPattern(segment: string): string {
  if (segment.startsWith("[[...") && segment.endsWith("]]")) return ":optional*";
  if (segment.startsWith("[...") && segment.endsWith("]")) return ":catch+";
  if (segment.startsWith("[") && segment.endsWith("]")) return ":param";
  return segment;
}

function compilePathPattern(source: string): RegExp {
  const parts = source.split("/").filter((part) => part.length > 0);
  let pattern = "";
  for (const part of parts) {
    if (part.startsWith(":")) {
      const modifier = part.at(-1);
      if (modifier === "*") pattern += "(?:/[^/]+)*";
      else if (modifier === "+") pattern += "(?:/[^/]+)+";
      else if (modifier === "?") pattern += "(?:/[^/]+)?";
      else pattern += "/[^/]+";
      continue;
    }
    if (/[()+*?]/.test(part)) {
      throw new Error(`Unsupported route pattern segment: ${part}`);
    }
    pattern += `/${part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`;
  }
  return new RegExp(`^${pattern || "/"}$`);
}

function pagePatterns(): RegExp[] {
  const found: string[][] = [];
  walkPages(path.join(root, "app"), [], found);
  return found.map((segments) =>
    compilePathPattern(segments.map(segmentToPattern).join("/")),
  );
}

function normalizePath(pathname: string): string {
  const pathOnly = pathname.split("?")[0] || "/";
  if (pathOnly.length > 1 && pathOnly.endsWith("/")) return pathOnly.slice(0, -1);
  return pathOnly || "/";
}

function resolvePath(
  pathname: string,
  pages: RegExp[],
  redirects: CompiledRedirect[],
  seen = new Set<string>(),
): "page" | "external" | "missing" {
  const normalized = normalizePath(pathname);
  if (pages.some((pattern) => pattern.test(normalized))) return "page";
  for (const redirect of redirects) {
    if (!redirect.match.test(normalized)) continue;
    if (/^https?:\/\//.test(redirect.destination)) return "external";
    if (redirect.destination.includes(":")) {
      throw new Error(
        `Redirect destination parameters are not resolved by this test: ${redirect.source} -> ${redirect.destination}`,
      );
    }
    if (seen.has(normalized)) return "missing";
    seen.add(normalized);
    return resolvePath(redirect.destination, pages, redirects, seen);
  }
  return "missing";
}

function literalInternalHrefs(directory: string): string[] {
  const hrefs: string[] = [];
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      hrefs.push(...literalInternalHrefs(fullPath));
      continue;
    }
    if (!entry.name.endsWith(".tsx") && !entry.name.endsWith(".ts")) continue;
    const source = fs.readFileSync(fullPath, "utf8");
    for (const match of source.matchAll(/href="(\/[^"]+)"/g)) {
      hrefs.push(match[1] ?? "");
    }
  }
  return hrefs;
}

function sitemapPaths(): string[] {
  const xml = fs.readFileSync(path.join(root, "public/sitemap.xml"), "utf8");
  return [...xml.matchAll(/<loc>\s*([^<]+?)\s*<\/loc>/g)].map((match) => {
    const url = new URL(match[1] ?? "");
    assert.ok(
      url.hostname === "workcontext.me" || url.hostname === "www.workcontext.me",
      `unexpected sitemap host ${url.hostname}`,
    );
    return normalizePath(url.pathname);
  });
}

async function loadRedirects(): Promise<CompiledRedirect[]> {
  const load = nextConfig.redirects;
  assert.ok(load);
  const redirects = await load();
  return redirects.map((redirect) => ({
    source: redirect.source,
    destination: redirect.destination,
    permanent: redirect.permanent === true,
    match: compilePathPattern(redirect.source),
  }));
}

test("docs nav, docs cards, docs-page links, and sitemap URLs resolve to a page", async () => {
  const pages = pagePatterns();
  const redirects = await loadRedirects();
  const navHrefs = docsSections.flatMap((section) =>
    section.links.map((link) => link.href),
  );
  const cardHrefs = docsCardLinks().map((link) => link.href);
  const pageHrefs = literalInternalHrefs(path.join(root, "app/(site)/docs"));
  const targets = [
    ...navHrefs.map((href) => ({ source: "docs nav", href })),
    ...cardHrefs.map((href) => ({ source: "docs card", href })),
    ...pageHrefs.map((href) => ({ source: "docs page", href })),
    ...sitemapPaths().map((href) => ({ source: "sitemap", href })),
  ];
  const missing = targets.filter(
    (target) => resolvePath(target.href, pages, redirects) !== "page",
  );

  assert.deepEqual(missing, []);
  assert.ok(navHrefs.includes("/docs/plugin"));
  assert.equal(
    cardHrefs.findIndex((href) => href === "/docs/plugin"),
    5,
  );
  assert.ok(sitemapPaths().includes("/docs/plugin"));
});

test("a docs path with no page and no redirect is reported missing", async () => {
  const pages = pagePatterns();
  const redirects = await loadRedirects();
  assert.equal(
    resolvePath("/docs/plugin-does-not-exist", pages, redirects),
    "missing",
  );
  assert.equal(resolvePath("/docs/install", pages, redirects), "page");
  assert.equal(resolvePath("/solutions/ai-workspace", pages, redirects), "page");
});

test("legacy legal URLs permanently redirect to an existing page", async () => {
  const redirects = await loadRedirects();
  const pages = pagePatterns();
  const privacy = redirects.find((redirect) => redirect.source === "/legal/privacy");
  const terms = redirects.find((redirect) => redirect.source === "/legal/terms");

  assert.equal(privacy?.destination, "/docs/privacy");
  assert.equal(privacy?.permanent, true);
  assert.equal(terms?.destination, "/");
  assert.equal(terms?.permanent, true);
  assert.equal(resolvePath("/legal/privacy", pages, redirects), "page");
  assert.equal(resolvePath("/legal/terms", pages, redirects), "page");
});

test("security headers still include framing and content-type protections", () => {
  const byKey = new Map(securityHeaders.map((header) => [header.key, header.value]));
  assert.equal(byKey.get("X-Frame-Options"), "DENY");
  assert.equal(byKey.get("X-Content-Type-Options"), "nosniff");
  assert.equal(byKey.get("Referrer-Policy"), "strict-origin-when-cross-origin");
  assert.match(byKey.get("Permissions-Policy") ?? "", /camera=\(\)/);
  assert.match(byKey.get("Content-Security-Policy") ?? "", /frame-ancestors 'none'/);
});
