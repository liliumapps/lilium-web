// A collection's entries, or none when its folder has no markdown (the studio
// has no blog or pages yet), without Astro's "does not exist or is empty" warning.
import fs from "node:fs"
import path from "node:path"
import { getCollection } from "astro:content"

export async function entries(name: "blog" | "pages" | "docs", filter?: (entry: any) => boolean): Promise<any[]> {
  const dir = path.join(process.cwd(), "src/content", name)
  if (!fs.existsSync(dir) || !fs.readdirSync(dir).some(f => f.endsWith(".md"))) return []
  return getCollection(name, filter)
}
