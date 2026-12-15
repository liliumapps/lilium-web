// The guide's pages in order, from site.docs and src/content/docs.
import { getCollection, type CollectionEntry } from "astro:content"
import site from "virtual:lilium/site"

export type DocPage = CollectionEntry<"docs">

export async function getGuide() {
  const all = new Map((await getCollection("docs")).map((d: DocPage) => [d.id, d]))
  const sections = site.docs!.sections.map(s => ({
    title: s.title,
    pages: s.pages.map(id => {
      const page = all.get(id)
      if (!page) throw new Error(`site.config.ts docs: no src/content/docs/${id}.md`)
      return page as DocPage
    }),
  }))
  const listed = new Set(site.docs!.sections.flatMap(s => s.pages))
  for (const id of all.keys()) {
    if (!listed.has(id)) throw new Error(`src/content/docs/${id}.md isn't in any section of site.config.ts docs`)
  }
  return { sections, order: sections.flatMap(s => s.pages) }
}
