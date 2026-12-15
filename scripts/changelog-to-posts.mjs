#!/usr/bin/env node
// Writes a release-notes article for each version in an app's CHANGELOG.md
// (the kit's `## <version>` format: a summary line, then ### sections) into a
// site's src/content/blog, dated by the commit that added the version. Leaves
// articles that already exist alone, so edited notes stay edited.
//
//   node changelog-to-posts.mjs <CHANGELOG.md> <site>/src/content/blog --app Lumen --prefix lumen [--since 0.9.9.10]

import { execFileSync } from "node:child_process"
import fs from "node:fs"
import path from "node:path"

const [changelog, outDir, ...rest] = process.argv.slice(2)
const flag = name => {
  const i = rest.indexOf(`--${name}`)
  return i < 0 ? undefined : rest[i + 1]
}
const app = flag("app")
const prefix = flag("prefix")
const since = flag("since")
if (!changelog || !outDir || !app || !prefix) {
  console.error("usage: changelog-to-posts.mjs <CHANGELOG.md> <blog dir> --app <name> --prefix <slug> [--since <version>]")
  process.exit(2)
}

const text = fs.readFileSync(changelog, "utf8")
const versions = [...text.matchAll(/^## (\S+)\n([\s\S]*?)(?=^## |(?![\s\S]))/gm)].map(([, version, body]) => ({ version, body: body.trim() }))
const compare = (a, b) => {
  const x = a.split(".").map(Number)
  const y = b.split(".").map(Number)
  for (let i = 0; i < Math.max(x.length, y.length); i++) if ((x[i] ?? 0) !== (y[i] ?? 0)) return (x[i] ?? 0) - (y[i] ?? 0)
  return 0
}

const dir = path.dirname(path.resolve(changelog))
const dateOf = version => {
  // The oldest commit whose diff adds the version's heading.
  const out = execFileSync("git", ["log", "--format=%as", "-S", `## ${version}\n`, "--", path.basename(changelog)], { cwd: dir, encoding: "utf8" }).trim().split("\n").filter(Boolean)
  return out[out.length - 1]
}

const quote = s => JSON.stringify(s)
let written = 0
for (const { version, body } of versions) {
  if (since && compare(version, since) < 0) continue
  const slug = `${prefix}-${version.replace(/\./g, "-")}`
  const file = path.join(outDir, `${slug}.md`)
  if (fs.existsSync(file)) continue
  const [first, ...more] = body.split(/\n\n/)
  const summary = first.startsWith("#") ? `What changed in ${app} ${version}.` : first.replace(/\s+/g, " ")
  const content = (first.startsWith("#") ? body : more.join("\n\n")).replace(/^### /gm, "## ")
  const date = dateOf(version)
  if (!date) {
    console.warn(`${version}: no commit adds it; skipped`)
    continue
  }
  fs.writeFileSync(
    file,
    `---\ntitle: ${quote(`${app} ${version}`)}\nsummary: ${quote(summary)}\ndate: ${date}\ngroups: [releases]\n---\n\n${content}\n`,
  )
  written++
}
console.log(`${written} release note(s) written to ${outDir}`)
