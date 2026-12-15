// /llms.txt (https://llmstxt.org): what the app (or the studio) is, for AI
// assistants, in the same words as the home page (site.llms), with every guide
// page and article linked. It links to the HTML pages, so it duplicates none.
import site from "virtual:lilium/site"
import { studio } from "../config"
import { getBlog, groupUrl, postUrl } from "../blog"
import { entries } from "../entries"

export async function GET() {
  const { posts, groups } = await getBlog()
  const hasPrivacy = (await entries("pages")).some((p: { id: string }) => p.id === "privacy")
  const { about, facts = [], features = [], faq = [], sections = [] } = site.llms
  const out: string[] = []
  out.push(`# ${site.name}`, "", `> ${site.name} ${about} ${site.description}`, "")
  if (facts.length) out.push(...facts.map(f => `- ${f}`), "")
  if (features.length) out.push("## Features", "", ...features.map(([t, b]) => `- ${t}: ${b}`), "")
  for (const s of sections) out.push(`## ${s.title}`, "", ...s.items, "")
  if (site.docs) {
    const { getGuide } = await import("./docs/guide")
    const { sections: guide } = await getGuide()
    out.push("## Guide", "", `The whole guide, the blog, and the privacy policy in one file: [llms-full.txt](${site.url}/llms-full.txt)`, "")
    for (const s of guide) {
      out.push(`### ${s.title}`, "", ...s.pages.map(p => `- [${p.data.title}](${site.url}/docs/${p.id}/): ${p.data.description}`), "")
    }
  }
  if (posts.length) {
    out.push("## Blog", "")
    out.push(...groups.map(g => `- [${g.title}](${site.url}${groupUrl(g.key)}): ${g.intro}`), "")
    out.push("### Articles", "", ...posts.map(p => `- [${p.data.title}](${site.url}${postUrl(p.id)}) (${p.data.date.toISOString().slice(0, 10)}): ${p.data.summary}`), "")
  }
  if (faq.length) out.push("## FAQ", "", faq.map(([q, a]) => `### ${q}\n\n${a}`).join("\n\n"), "")
  out.push("## Links", "")
  const isStudio = site.kind === "studio"
  if (!isStudio && site.released !== false && site.googlePlay) out.push(`- [${site.name} on Google Play](${site.googlePlay}): install the app`)
  out.push(`- [Home page](${site.url}/): ${isStudio ? "every app, and how to get in touch" : "features and screenshots"}`)
  if (posts.length) out.push(`- [Blog](${site.url}/blog/): tips, news, and release notes ([RSS](${site.url}/blog/rss.xml))`)
  if (site.source) out.push(`- [Source code](${site.source.url}): ${site.source.license}`)
  if (hasPrivacy) out.push(`- [Privacy policy](${site.url}/privacy/): what the app does with your information`)
  if (site.docs || posts.length || hasPrivacy) {
    out.push(`- [Everything in one file](${site.url}/llms-full.txt): ${site.docs ? "the guide, " : ""}every article and page as markdown`)
  }
  if (isStudio) {
    out.push(`- [${studio.name} on Google Play](${studio.developerPage}): all published apps`)
    out.push(`- [Email](mailto:${studio.email}): questions, feedback, and ideas`)
  } else {
    out.push(`- [${studio.name}](${studio.url}/): the studio that makes ${site.name}, and its other apps`)
  }
  out.push("")
  return new Response(out.join("\n"), { headers: { "Content-Type": "text/plain; charset=utf-8" } })
}
