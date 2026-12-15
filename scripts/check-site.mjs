#!/usr/bin/env node
// Checks a built site (dist/) before it ships:
// - every internal link and anchor points at something that was built
// - every page has a canonical URL to itself, or asks not to be indexed
// - no two pages claim the same canonical URL (no duplicates in search)
// - everything in sitemap.xml was built and is indexable
// - no markdown addition ({{...}}, {#id}) was left unexpanded
//
//   node check-site.mjs dist

import fs from "node:fs"
import path from "node:path"

const dist = path.resolve(process.argv[2] ?? "dist")
const problems = []
const pages = new Map() // "/path/" -> html

const walk = dir => {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) walk(full)
    else if (entry.name.endsWith(".html")) {
      const rel = "/" + path.relative(dist, full).replace(/\\/g, "/")
      const url = rel.endsWith("/index.html") ? rel.slice(0, -"index.html".length) : rel
      pages.set(url, fs.readFileSync(full, "utf8"))
    }
  }
}
walk(dist)

const exists = p => {
  const clean = decodeURIComponent(p.split("#")[0].split("?")[0])
  if (pages.has(clean)) return true
  const file = path.join(dist, clean)
  return fs.existsSync(file) && fs.statSync(file).isFile()
}
const ids = html => new Set([...html.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]))

const canonicals = new Map()
const site = (() => {
  const robots = path.join(dist, "robots.txt")
  const m = fs.existsSync(robots) && /Sitemap: (https?:\/\/[^/\s]+)/.exec(fs.readFileSync(robots, "utf8"))
  return m ? m[1] : ""
})()

for (const [url, html] of pages) {
  const noindex = /<meta name="robots" content="noindex/.test(html)
  const canonical = /<link rel="canonical" href="([^"]+)"/.exec(html)?.[1]
  if (!noindex) {
    if (!canonical) problems.push(`${url}: no canonical URL and not noindex`)
    else if (canonical !== site + url) problems.push(`${url}: canonical is ${canonical}, not itself`)
    else if (canonicals.has(canonical)) problems.push(`${url}: same canonical as ${canonicals.get(canonical)}`)
    else canonicals.set(canonical, url)
  }
  const body = html.replace(/<script[\s\S]*?<\/script>/g, "")
  if (/\{\{[\w:-]+[^}]*\}\}|\{#[\w-]+\}/.test(body)) problems.push(`${url}: an unexpanded {{...}} or {#id}`)
  for (const [, href] of body.matchAll(/href="([^"]+)"/g)) {
    if (/^(https?:|mailto:|tel:|data:)/.test(href)) continue
    const [target, anchor] = href.split("#")
    const resolved = target === "" ? url : target.startsWith("/") ? target : path.posix.join(url, target)
    if (!exists(resolved)) {
      problems.push(`${url}: broken link ${href}`)
      continue
    }
    if (anchor) {
      const html2 = pages.get(resolved.split("?")[0])
      if (html2 && !ids(html2).has(decodeURIComponent(anchor))) problems.push(`${url}: no #${anchor} on ${resolved}`)
    }
  }
}

const sitemap = path.join(dist, "sitemap.xml")
if (!fs.existsSync(sitemap)) problems.push("no sitemap.xml")
else {
  for (const [, loc] of fs.readFileSync(sitemap, "utf8").matchAll(/<loc>([^<]+)<\/loc>/g)) {
    const url = loc.slice(site.length)
    if (!pages.has(url)) problems.push(`sitemap.xml: ${loc} wasn't built`)
    else if (!canonicals.has(loc)) problems.push(`sitemap.xml: ${loc} isn't indexable`)
  }
}
for (const file of ["llms.txt", "robots.txt", "404.html"]) {
  if (!fs.existsSync(path.join(dist, file))) problems.push(`no ${file}`)
}

if (problems.length) {
  console.error(`check-site: ${problems.length} problem(s)\n` + problems.map(p => `  - ${p}`).join("\n"))
  process.exit(1)
}
console.log(`check-site: ${pages.size} pages, ${canonicals.size} indexable, all links and anchors resolve`)
