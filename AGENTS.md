# lilium-web: agent notes

The shared Astro 7 theme for the app sites. Read README.md first.

- Every change here ships to every site that uses it (liliumapps.com, lumen,
  tesselpass, vlc, hop). After a change, run `npm run check` in each site; all
  five must pass. `apps.ts` feeds the studio page and every app site's footer.
- Keep sites free of their own CSS and layout: if a site needs something
  new, add a component or option here, built from the tokens.
- Colours come only from tokens (`var(--accent)` and so on). Don't hard-code
  a colour in CSS, except the phone frame, white text on the hero, and Buy Me a
  Coffee's yellow.
- One URL per piece of content. Never add a route that shows an article's
  text anywhere except `/blog/<slug>/`. Lists link to articles; they don't
  embed them.
- Markdown is extended on the text before Astro renders it and on the HTML
  after (`loader.ts`, `markdown.ts`), not with remark/rehype plugins, so the
  theme works with Astro's default processor (Sätteri). The loader's cache key
  includes `markdown.ts`; if you move that code, keep it in the key.
- No dependencies beyond `astro` (a peer). The sites resolve the theme's
  imports from their own node_modules (`preserveSymlinks`).
- Nothing is published or tagged. Pushing needs approval.
