// The blog: one URL per article (/blog/<slug>/), and lists that only link to
// articles: everything (/blog/) and each group (/blog/<group>/), 12 to a page
// (/blog/page/2/, /blog/<group>/page/2/). An article in several groups is still
// one page, so nothing is duplicated.

import type { CollectionEntry } from "astro:content"
import { entries } from "./entries"
import site from "virtual:lilium/site"

export type Post = CollectionEntry<"blog">

export const PAGE_SIZE = 12
/** A group page with fewer articles than this is kept out of search results and the sitemap. */
export const INDEXABLE_GROUP = 2
const RESERVED = new Set(["page", "rss.xml"])

export const postUrl = (id: string) => `/blog/${id}/`
export const blogUrl = (page = 1) => (page === 1 ? "/blog/" : `/blog/page/${page}/`)
export const groupUrl = (key: string, page = 1) => (page === 1 ? `/blog/${key}/` : `/blog/${key}/page/${page}/`)

export interface BlogGroup {
  key: string
  title: string
  intro: string
  posts: Post[]
  indexable: boolean
}

export async function getBlog(): Promise<{ posts: Post[]; groups: BlogGroup[] }> {
  const posts = (await entries("blog", (p: Post) => !p.data.draft)).sort(
    (a: Post, b: Post) => b.data.date.getTime() - a.data.date.getTime() || b.id.localeCompare(a.id, "en", { numeric: true }),
  )
  for (const post of posts) {
    if (post.id in site.groups || RESERVED.has(post.id)) {
      throw new Error(`src/content/blog/${post.id}.md: "${post.id}" is a group or reserved name; rename the file`)
    }
  }
  const groups = Object.entries(site.groups)
    .map(([key, g]) => {
      const inGroup = posts.filter(p => p.data.groups.includes(key))
      return { key, ...g, posts: inGroup, indexable: inGroup.length >= INDEXABLE_GROUP }
    })
    .filter(g => g.posts.length > 0)
  return { posts, groups }
}

export const pageCount = (n: number) => Math.max(1, Math.ceil(n / PAGE_SIZE))
export const pageOf = <T>(items: T[], page: number) => items.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

export const formatDate = (date: Date) =>
  date.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })
