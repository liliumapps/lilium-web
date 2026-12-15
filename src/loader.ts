// A content loader for a folder of markdown files (one entry per <id>.md):
// frontmatter checked by the collection's schema, the body rendered by Astro
// after markdown.ts's additions. Watches the folder and the partials in dev.

import fs from "node:fs"
import path from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"
import type { Loader } from "astro/loaders"
import { parseFrontmatter } from "astro/markdown"
import { afterRender, beforeRender, type MarkdownOptions } from "./markdown"

export function markdownLoader(base: string, campaign: string, options: MarkdownOptions): Loader {
  return {
    name: "lilium-markdown",
    load: async ctx => {
      const root = fileURLToPath(ctx.config.root)
      const dir = path.join(root, base)
      const partials = path.join(root, "src/content/partials")
      const partialsDigest = () =>
        fs.existsSync(partials)
          ? fs.readdirSync(partials).map(f => f + fs.readFileSync(path.join(partials, f), "utf8")).join("\n")
          : ""

      const sync = async () => {
        const files = fs.existsSync(dir) ? fs.readdirSync(dir).filter(f => f.endsWith(".md")).sort() : []
        // A change to the partials, the site's options, or the theme's markdown code re-renders everything.
        const shared = partialsDigest() + JSON.stringify(options) + fs.readFileSync(new URL("./markdown.ts", import.meta.url), "utf8")
        const seen = new Set<string>()
        for (const file of files) {
          const id = file.slice(0, -3)
          seen.add(id)
          const filePath = path.join(dir, file)
          const code = fs.readFileSync(filePath, "utf8")
          const digest = ctx.generateDigest(code + shared)
          if (ctx.store.get(id)?.digest === digest) continue
          const relative = path.relative(root, filePath)
          let parsed
          try {
            parsed = parseFrontmatter(code)
          } catch (e) {
            throw new Error(`${relative}: its frontmatter isn't valid YAML (quote values that contain ": "). ${(e as Error).message}`)
          }
          const { frontmatter, content } = parsed
          const data = await ctx.parseData({ id, data: frontmatter, filePath: relative })
          const rendered = await ctx.renderMarkdown(beforeRender(root, content, options), { fileURL: pathToFileURL(filePath) })
          rendered.html = afterRender(rendered.html, options, campaign)
          ctx.store.set({ id, data, body: content, rendered, digest, filePath: relative })
        }
        for (const id of ctx.store.keys()) if (!seen.has(id)) ctx.store.delete(id)
      }

      await sync()
      ctx.watcher?.on("all", (_event, changed) => {
        if (changed.startsWith(dir) || changed.startsWith(partials)) sync().catch(e => ctx.logger.error(String(e)))
      })
    },
  }
}
