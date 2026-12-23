// The theme as an Astro integration. In a site's astro.config.ts:
//
//   import lilium from "@liliumapps/web"
//   import site from "./site.config"
//   export default defineConfig({ integrations: [lilium(site)] })
//
// It adds the blog, the guide (when site.docs is set), plain pages, the 404,
// feeds, llms.txt and llms-full.txt, and, after the build, sitemap.xml and
// robots.txt from the pages actually built.

import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"
import type { AstroIntegration } from "astro"
import type { SiteConfig } from "./config"
import { palette } from "./tokens"

export { defineSite, studio, apps, projects } from "./config"
export type { SiteConfig, Group, DocsConfig } from "./config"

const VIRTUAL = "virtual:lilium/site"
const FONTS = "virtual:lilium/fonts"

export default function lilium(site: SiteConfig): AstroIntegration {
  // Fail early on a palette that doesn't pass contrast.
  palette(site.brand)
  return {
    name: "@liliumapps/web",
    hooks: {
      "astro:config:setup": ({ config, injectRoute, updateConfig }) => {
        const root = fileURLToPath(config.root)
        const route = (pattern: string, file: string) =>
          injectRoute({ pattern, entrypoint: `@liliumapps/web/routes/${file}` })

        const hasMarkdown = (dir: string) => {
          const full = path.join(root, dir)
          return fs.existsSync(full) && fs.readdirSync(full).some(f => f.endsWith(".md"))
        }
        // The blog appears with its first article (restart the dev server after adding it).
        if (hasMarkdown("src/content/blog")) {
          route("/blog", "blog/index.astro")
          route("/blog/page/[n]", "blog/page.astro")
          route("/blog/[slug]", "blog/[slug].astro")
          route("/blog/[group]/page/[n]", "blog/group-page.astro")
          route("/blog/rss.xml", "blog/rss.xml.ts")
          route("/blog/[group]/rss.xml", "blog/group-rss.xml.ts")
        }
        if (site.docs) {
          route("/docs", "docs/index.astro")
          route("/docs/[id]", "docs/[id].astro")
        }
        if (hasMarkdown("src/content/pages")) route("/[page]", "page.astro")
        route("/404", "404.astro")
        route("/llms.txt", "llms.txt.ts")
        if (site.docs || hasMarkdown("src/content/blog") || hasMarkdown("src/content/pages")) {
          route("/llms-full.txt", "llms-full.txt.ts")
        }

        const siteConfig = path.join(root, "site.config.ts")
        updateConfig({
          site: site.url,
          trailingSlash: "always",
          build: { format: "directory" },
          // Code in both modes: global.css picks the one that matches the page.
          markdown: { shikiConfig: { themes: { light: "github-light-high-contrast", dark: "github-dark" }, defaultColor: false } },
          vite: {
            plugins: [
              {
                name: "lilium-site-config",
                resolveId: (id: string) => (id === VIRTUAL ? "\0" + VIRTUAL : undefined),
                load: (id: string) =>
                  id === "\0" + VIRTUAL ? `export { default } from ${JSON.stringify(siteConfig)}` : undefined,
              },
              {
                name: "lilium-fonts",
                resolveId: (id: string) => (id === FONTS ? "\0" + FONTS : undefined),
                load: (id: string) =>
                  id === "\0" + FONTS ? (site.fonts?.load ?? []).map(f => `import ${JSON.stringify(f)}`).join("\n") + "\nexport {}" : undefined,
              },
            ],
            // The theme is linked from ../../liliumapps/lilium-web: resolve its
            // imports (astro, astro:content) from the site's node_modules.
            resolve: { preserveSymlinks: true },
            ssr: { noExternal: ["@liliumapps/web"] },
          },
        })
      },

      "astro:build:done": ({ dir, pages, logger }) => {
        const out = fileURLToPath(dir)
        const urls = pages
          .map(p => "/" + p.pathname.replace(/^\/|\/$/g, ""))
          .map(p => (p === "/" ? "/" : `${p}/`))
          .filter(p => !/^\/404\/$/.test(p) && !/\/page\/\d+\/$/.test(p))
          .filter(p => {
            const file = path.join(out, p, "index.html")
            if (!fs.existsSync(file)) return false
            // Pages that ask not to be indexed stay out of the sitemap.
            return !/<meta name="robots" content="noindex/.test(fs.readFileSync(file, "utf8"))
          })
          .sort()
        const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(p => `  <url><loc>${site.url}${p}</loc></url>`).join("\n")}
</urlset>
`
        const robots = `User-agent: *
Allow: /

Sitemap: ${site.url}/sitemap.xml
`
        fs.writeFileSync(path.join(out, "sitemap.xml"), sitemap)
        fs.writeFileSync(path.join(out, "robots.txt"), robots)
        logger.info(`sitemap.xml: ${urls.length} pages`)
      },
    },
  }
}
