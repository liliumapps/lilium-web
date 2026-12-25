// What one app site tells the theme about itself: its site.config.ts, passed to
// lilium() in astro.config.ts and read by every component through
// `virtual:lilium/site`.

import type { BrandInput } from "./tokens"

export interface Group {
  /** The group page's heading and <title>, such as "Tips & tricks". */
  title: string
  /** One or two sentences under the heading. Each group's own intro keeps its page from looking like the others. */
  intro: string
}

export interface DocsConfig {
  /** The guide's front page heading, such as "Set up and use VLC Stream and Remote". */
  heading: string
  /** The guide front page's meta description. */
  description: string
  /** Sections in order; each page is src/content/docs/<id>.md at /docs/<id>/. */
  sections: { title: string; pages: string[] }[]
}

export interface SiteConfig {
  /** An app's site (the default), or the studio's own (no app structured data, no store button, its own footer). */
  kind?: "app" | "studio"
  /** The brand name: "Lumen", "Tessel Pass". */
  name: string
  /** The name in the nav, when shorter than `name`. */
  shortName?: string
  /** A wordmark in public/ to show in the nav instead of the icon and name: "/logo.svg". */
  logo?: { src: string; width: number; height: number }
  /** The nav's button, instead of the store button: { label: "Contact", href: "/#contact" }. */
  cta?: { label: string; href: string }
  /** public/og-image.png's size, when it isn't the Play feature graphic's 1024 × 500. */
  ogImage?: { width: number; height: number }
  /** The home page's <title> after the name: "Lumen - File manager". */
  tagline: string
  /** The site's default meta description. */
  description: string
  /** The site's origin, no trailing slash: "https://lumen.liliumapps.com". */
  url: string
  /** utm_source on links that leave the site: "lumen_site". */
  utmSource: string
  /** The app's colour; the whole palette, light and dark, comes from it (see tokens.ts). */
  brand: BrandInput
  /** Typefaces instead of the theme's: `load` is the packages with the font files (a site dependency), the others are CSS font-family values. */
  fonts?: { load: string[]; heading?: string; mono?: string }
  /** The app's Google Play page. */
  googlePlay?: string
  /** False until the app is on Google Play: store buttons say "Coming soon" and link nowhere. Default true. */
  released?: boolean
  /** A public source repository, shown in the nav and footer. */
  source?: { url: string; license: string }
  /** Links in the nav before Blog and Privacy. Default: Features and FAQ on the home page. */
  nav?: { label: string; href: string }[]
  /** The blog's groups. Every post names one or more in `groups:`; the first is its main one. The blog appears once there's an article. */
  groups: Record<string, Group>
  /** A guide at /docs/, when the app has one. */
  docs?: DocsConfig
  /** Alt text for each screenshot that markdown may show with {{phone:<name>}}. */
  screens?: Record<string, string>
  /** What llms.txt says, in the same words as the home page. */
  llms: {
    /** The rest of the sentence after the app's name: "is a file manager for Android by Lilium Apps." */
    about: string
    facts?: string[]
    features?: [string, string][]
    faq?: [string, string][]
    /** More sections, each a heading over its lines: { title: "Apps", items: ["- Lumen: ..."] }. */
    sections?: { title: string; items: string[] }[]
  }
  /** The app's MobileApplication structured data (app sites). */
  app?: {
    /** The name on Google Play, when it differs: "Lumen - File manager". */
    storeName?: string
    category: string
    operatingSystem?: string
    /** Offered free (adds a zero-price Offer). */
    free?: boolean
  }
}

/** Gives site.config.ts its types. */
export const defineSite = (site: SiteConfig): SiteConfig => site

/** The studio, the same on every site (kit `LiliumApps`). */
export const studio = {
  name: "Lilium Apps",
  url: "https://liliumapps.com",
  tagline: "Thoughtful software for desktop and mobile.",
  email: "liliumappshq@gmail.com",
  developerPage: "https://play.google.com/store/apps/dev?id=6497481824038903914",
  reddit: "https://www.reddit.com/r/LiliumApps/",
  x: "https://x.com/liliumapps",
  coffee: "https://buymeacoffee.com/liliumapps",
}

/** Buy Me a Coffee shows on the studio's site and on open-source projects' sites. */
export const showsCoffee = (site: { kind?: string; source?: unknown }) => site.kind === "studio" || !!site.source

export { projects, type Project } from "./apps"
import { projects } from "./apps"

/** Every listed project with a website, for "More from Lilium Apps" (from apps.ts). */
export const apps = projects.filter(p => p.listed && p.url)
