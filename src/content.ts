// The content collections every site has, for its src/content.config.ts:
//
//   import { liliumCollections } from "@liliumapps/web/content"
//   import site from "../site.config"
//   export const collections = liliumCollections(site)
//
//   src/content/blog/<slug>.md    articles, at /blog/<slug>/
//   src/content/pages/<slug>.md   plain pages (privacy), at /<slug>/
//   src/content/docs/<id>.md      the guide, at /docs/<id>/ (when site.docs is set)

import { defineCollection } from "astro:content"
import { z } from "astro/zod"
import type { SiteConfig } from "./config"
import { markdownLoader } from "./loader"

export function liliumCollections(site: SiteConfig) {
  const options = { host: new URL(site.url).hostname, utmSource: site.utmSource, screens: site.screens ?? {} }
  const groups = Object.keys(site.groups)
  if (groups.length === 0) throw new Error("site.config.ts: give the blog at least one group")
  const blog = defineCollection({
    loader: markdownLoader("src/content/blog", "blog", options),
    schema: z.object({
      title: z.string(),
      /** One or two sentences: the list card, meta description, and feeds. */
      summary: z.string(),
      date: z.coerce.date(),
      updated: z.coerce.date().optional(),
      /** The groups it's listed in; the first is its main one (breadcrumbs). */
      groups: z.array(z.enum(groups as [string, ...string[]])).min(1),
      /** A picture in public/, shown at the top and as the social image. */
      cover: z.string().optional(),
      coverAlt: z.string().optional(),
      /** Drafts are built nowhere. */
      draft: z.boolean().default(false),
    }),
  })
  const pages = defineCollection({
    loader: markdownLoader("src/content/pages", "page", options),
    schema: z.object({
      /** The <title>, such as "Privacy policy" (the site's name follows it). */
      title: z.string(),
      /** The page's heading, when it differs: "Tessel Pass privacy policy". */
      heading: z.string().optional(),
      description: z.string(),
      updated: z.coerce.date().optional(),
    }),
  })
  const collections: Record<string, ReturnType<typeof defineCollection>> = { blog, pages }
  if (site.docs) {
    collections.docs = defineCollection({
      loader: markdownLoader("src/content/docs", "docs", options),
      schema: z.object({
        title: z.string(),
        /** Its name in the sidebar, when shorter than the title. */
        label: z.string().optional(),
        description: z.string(),
      }),
    })
  }
  return collections
}
