// RSS 2.0 for a list of articles: everything, or one group.
import site from "virtual:lilium/site"
import { postUrl, type Post } from "../../blog"

const escape = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;")

export function feed(title: string, description: string, path: string, posts: Post[]): Response {
  const items = posts
    .slice(0, 50)
    .map(p => {
      const url = `${site.url}${postUrl(p.id)}`
      return `    <item>
      <title>${escape(p.data.title)}</title>
      <link>${url}</link>
      <guid isPermaLink="true">${url}</guid>
      <pubDate>${p.data.date.toUTCString()}</pubDate>
      <description>${escape(p.data.summary)}</description>
${p.data.groups.map(g => `      <category>${escape(site.groups[g].title)}</category>`).join("\n")}
    </item>`
    })
    .join("\n")
  const body = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escape(title)}</title>
    <link>${site.url}${path}</link>
    <atom:link href="${site.url}${path}rss.xml" rel="self" type="application/rss+xml" />
    <description>${escape(description)}</description>
    <language>en</language>
${items}
  </channel>
</rss>
`
  return new Response(body, { headers: { "Content-Type": "application/rss+xml; charset=utf-8" } })
}
