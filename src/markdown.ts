// Markdown additions, for every collection (blog, docs, pages):
//
//   {{<partial> key=value ...}}  on a line of its own: src/content/partials/<partial>.md,
//                                with each {{key}} in it filled in
//   {{phone:<screen>}}           on a line of its own: public/screens/<screen>.webp in a
//                                phone frame (its alt text from site.config.ts `screens`)
//   ## Heading {#id}             a heading with its own anchor (others get one from their words)
//
// Links to Google Play and other Lilium places get UTM tags in the HTML; the
// plain text for llms-full.txt keeps them raw. All of it works on the text
// before Astro renders it and on the HTML after (loader.ts), so it doesn't
// depend on which Markdown processor Astro uses.

import fs from "node:fs"
import path from "node:path"
import { isTagged, utm } from "./utm"

export interface MarkdownOptions {
  host: string
  utmSource: string
  screens: Record<string, string>
}


/** The partial's text, with its {{key}}s filled in from `args` ("os=windows vlc=https://..."). */
export function partial(root: string, name: string, args: string): string {
  const values: Record<string, string> = {}
  for (const [, key, value] of args.matchAll(/(\w+)=(.*?)(?=\s+\w+=|$)/gs)) values[key] = value.trim()
  const file = path.join(root, "src/content/partials", `${name}.md`)
  if (!fs.existsSync(file)) throw new Error(`{{${name}}}: no partial at src/content/partials/${name}.md`)
  return fs.readFileSync(file, "utf8").replace(/\{\{(\w+)\}\}/g, (_, key) => {
    if (!(key in values)) throw new Error(`{{${name}}} needs ${key}=`)
    return values[key]
  })
}

/** Markdown with every line-of-its-own partial filled in. */
export function expand(root: string, body: string): string {
  return body.replace(/^\{\{([\w-]+)(\s[^}]*)?\}\}$/gm, (whole, name, args = "") =>
    name.startsWith("phone:") ? whole : partial(root, name, args),
  )
}

export function phoneHtml(screen: string, alt: string): string {
  return `<div class="doc-phone"><div class="phone"><div class="phone-body"><span class="phone-button power" aria-hidden="true"></span><span class="phone-button volume" aria-hidden="true"></span><div class="phone-screen"><img src="/screens/${screen}.webp" alt="${alt.replace(/"/g, "&quot;")}" width="1080" height="2424" loading="lazy" decoding="async"><span class="phone-camera" aria-hidden="true"></span></div></div></div></div>`
}

/** Markdown for llms-full.txt: partials filled in, pictures dropped, links absolute, no anchors. */
export function plain(root: string, body: string, siteUrl: string): string {
  return expand(root, body)
    .replace(/^\{\{phone:[\w-]+\}\}\n?/gm, "")
    .replace(/^\s*!\[[^\]]*\]\([^)]*\)\n?/gm, "")
    .replace(/\s*\{#[\w-]+\}/g, "")
    .replace(/\]\(\//g, `](${siteUrl}/`)
    .replace(/\n{3,}/g, "\n\n")
    .trim()
}

/** Markdown ready to render: partials filled in, phones as HTML, {#id} as a marker the HTML pass turns into the heading's id. */
export function beforeRender(root: string, body: string, options: MarkdownOptions): string {
  return expand(root, body)
    .replace(/^\{\{phone:([\w-]+)\}\}$/gm, (_, screen) => {
      const alt = options.screens[screen]
      if (!alt) throw new Error(`{{phone:${screen}}}: add "${screen}" to screens in site.config.ts`)
      return `\n${phoneHtml(screen, alt)}\n`
    })
    .replace(/^(#{1,6} .*?)\s*\{#([\w-]+)\}\s*$/gm, (_, heading, id) => `${heading} <span data-heading-id="${id}"></span>`)
}

const slug = (s: string) =>
  s
    .toLowerCase()
    .replace(/<[^>]+>/g, "")
    .replace(/&[#\w]+;|['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")

/** Rendered HTML with an anchor on every h2–h4 (its {#id} if it had one) and UTM tags on links out to Lilium places. */
export function afterRender(html: string, options: MarkdownOptions, campaign: string): string {
  const used = new Set<string>()
  return html
    .replace(/<h([2-4])((?:\s[^>]*)?)>([\s\S]*?)<\/h\1>/g, (_, level, attrs: string, inner: string) => {
      const marker = /\s*<span data-heading-id="([\w-]+)"><\/span>\s*/.exec(inner)
      const text = marker ? inner.replace(marker[0], "") : inner
      let id = marker ? marker[1] : slug(text) || "section"
      if (!marker) for (let n = 1; used.has(id); n++) id = `${slug(text)}-${n}`
      used.add(id)
      const rest = attrs.replace(/\s*id="[^"]*"/, "")
      return `<h${level} id="${id}"${rest}><a class="anchor" href="#${id}">${text}</a></h${level}>`
    })
    .replace(/href="(https?:\/\/[^"]+)"/g, (whole, raw: string) => {
      const href = raw.replace(/&amp;/g, "&")
      return isTagged(href, options.host) ? `href="${utm(href, options.utmSource, campaign).replace(/&/g, "&amp;")}"` : whole
    })
}
