# lilium-web

The shared Astro theme for Lilium Apps' websites: the app sites (lumen,
tesselpass, vlc, hop) and the studio's own, liliumapps.com (`kind: "studio"`).
Nothing is published: each site depends on it as
`"@liliumapps/web": "file:../../liliumapps/lilium-web"`, so it must sit
beside the sites as in the LiliumApps folder. In CI, each site's deploy
workflow checks out this repository into the same place.

A site gives the theme one config file and its content; the theme draws
everything else.

```
<app>.liliumapps.com/
  site.config.ts          name, brand colour, store link, nav, blog groups, guide, llms.txt words
  astro.config.ts         integrations: [lilium(site)]
  src/content.config.ts   collections = liliumCollections(site)
  src/pages/index.astro   the home page, from the theme's sections
  src/data/content.ts     the home page's words (features, FAQ, facts)
  src/content/blog/       articles: <slug>.md at /blog/<slug>/
  src/content/pages/      plain pages: privacy.md at /privacy/
  src/content/docs/       the guide, when site.docs is set: <id>.md at /docs/<id>/
  src/content/partials/   shared markdown for {{<partial> key=value}}
  public/                 icons, og-image.png, lilium-mark.svg, screens/<name>.webp
```

## What the theme gives a site

- **Look:** one stylesheet (`src/styles/global.css`). Every colour, light and
  dark, comes from `brand.seed` (`src/tokens.ts`, worked out in OKLCH).
  Text and button colours are adjusted until they pass WCAG AA (4.5:1), and
  the build fails if an override doesn't pass. `brand.hero` is `"vivid"`
  (the seed) or `"deep"` (a dark wash of its hue). The nav has a light/dark
  switch, and the site follows the system until it's used.
- **Home page sections** (`src/components`): `Hero`, `StoreButton`,
  `Features`, `Principles`, `Reviews`, `Tiles`, `Faq`, `LatestPosts`, `Cta`,
  and `PhoneScreen`. `Base` (`src/layouts`) draws `<head>`, the nav, and the
  footer (Lilium Apps' mark, tagline, other apps, website, email, Reddit, X).
- **Typefaces** (`site.fonts`): a site's own, from font packages it depends on.
- **Terminal apps** (`src/components/tui`, `src/styles/tui.css`): `Palette`,
  `Window`, and `Slides` (screenshots that change as the page scrolls), and the
  styles of hop's home page: the stage, a playable terminal, the trail, and the
  keyboard. Only pages that use `Palette` load them, and
  their colours come from the site.
- **Blog** with groups, turned on by a site's first article. Each article has one URL, `/blog/<slug>/`. The lists
  only link to articles: everything is at `/blog/`, each group at
  `/blog/<group>/`, 12 to a page (`/blog/page/2/`, `/blog/<group>/page/2/`).
  An article in several groups (`groups: [tips, news]`) is still one page.
  A group with fewer than 2 articles gets `noindex` and stays out of the
  sitemap. RSS feeds are at `/blog/rss.xml` and `/blog/<group>/rss.xml`.
- **Guide** at `/docs/` and `/docs/<id>/` (sidebar, previous and next), when
  `site.docs` lists its sections.
- **Search and AI:** a self-referencing canonical on every indexable page;
  `sitemap.xml` built from the pages that were actually built, minus `noindex`
  pages; `robots.txt`; JSON-LD (`MobileApplication`, `FAQPage`,
  `BlogPosting`, `BreadcrumbList`, `CollectionPage`); `llms.txt` (an index
  linking the HTML pages); and `llms-full.txt` (the guide, every article, and
  the privacy policy as one markdown file). There are no per-page `.md`
  copies: GitHub Pages can't mark them `noindex`, so they would show up as
  duplicates.
- **Markdown additions** (`src/markdown.ts`), on a line of their own:
  `{{<partial> key=value ...}}` (from `src/content/partials/<partial>.md`),
  `{{phone:<screen>}}` (a screenshot in a phone frame; its alt text goes in
  `site.screens`), and `## Heading {#id}` (a fixed anchor). Links to Google
  Play and other Lilium places get UTM tags.

## The project list

`src/apps.ts` lists every Lilium Apps project once. The studio site draws its
app and developer-tool cards from it (`AppGrid`, `AppCard`, `HeroBanners`), and
every app site's footer links to the other projects with a website.

## Scripts

```bash
node scripts/check-site.mjs <site>/dist            # links, anchors, canonicals, sitemap; every site's `npm run check`
node scripts/changelog-to-posts.mjs <CHANGELOG.md> <site>/src/content/blog --app Lumen --prefix lumen
node scripts/medium.mjs <site> <slug>              # opens a built article as a page to copy into Medium
```

`changelog-to-posts.mjs` writes one release-notes article per version in an
app's `CHANGELOG.md`, dated by the commit that added the version. It never
overwrites an existing article, so notes you've edited stay edited.

Changing the theme changes every site. Build and check each one
(`npm run check` in each site) before pushing.
