import site from "virtual:lilium/site"
import { getBlog } from "../../blog"
import { feed } from "./feed"

export async function GET() {
  const { posts } = await getBlog()
  return feed(`${site.name} blog`, `Tips, news, and release notes for ${site.name}.`, "/blog/", posts)
}
