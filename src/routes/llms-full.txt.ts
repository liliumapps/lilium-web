// /llms-full.txt: the guide, every article, and the plain pages as one
// markdown file, for assistants that read a whole site at once. One file
// unlike any page, so it doesn't compete with them in search.
import type { CollectionEntry } from "astro:content"
import { entries } from "../entries"
import site from "virtual:lilium/site"
import { getBlog, postUrl } from "../blog"
import { plain } from "../markdown"

const down = (text: string, levels: number) => text.replace(/^(#+) /gm, `$1${"#".repeat(levels)} `)

export async function GET() {
  const root = process.cwd()
  const md = (body = "") => plain(root, body, site.url)
  const out: string[] = [`# ${site.name}`, "", `> ${site.description} Source: ${site.url}/`, ""]
  if (site.docs) {
    const { getGuide } = await import("./docs/guide")
    const { sections } = await getGuide()
    out.push("## Guide", "")
    for (const s of sections) {
      out.push(`### ${s.title}`, "")
      for (const p of s.pages) out.push(`#### ${p.data.title}`, "", `${site.url}/docs/${p.id}/`, "", down(md(p.body), 2), "")
    }
  }
  const { posts } = await getBlog()
  if (posts.length) {
    out.push("## Blog", "")
    for (const p of posts) {
      const groups = p.data.groups.map(g => site.groups[g].title).join(", ")
      out.push(`### ${p.data.title}`, "", `${site.url}${postUrl(p.id)} · ${p.data.date.toISOString().slice(0, 10)} · ${groups}`, "", down(md(p.body), 2), "")
    }
  }
  for (const page of (await entries("pages")) as CollectionEntry<"pages">[]) {
    out.push(`## ${page.data.title}`, "", `${site.url}/${page.id}/`, "", down(md(page.body), 1), "")
  }
  return new Response(out.join("\n").replace(/\n{3,}/g, "\n\n"), { headers: { "Content-Type": "text/plain; charset=utf-8" } })
}
