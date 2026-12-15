import site from "virtual:lilium/site"
import { getBlog, groupUrl } from "../../blog"
import { feed } from "./feed"

export async function getStaticPaths() {
  const { groups } = await getBlog()
  return groups.map(g => ({ params: { group: g.key }, props: { group: g } }))
}

export async function GET({ props }: { props: { group: Awaited<ReturnType<typeof getBlog>>["groups"][number] } }) {
  const g = props.group
  return feed(`${g.title} · ${site.name}`, g.intro, groupUrl(g.key), g.posts)
}
