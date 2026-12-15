// Structured data (schema.org JSON-LD).

import { studio, type SiteConfig } from "./config"

const organization = { "@type": "Organization", name: studio.name, url: studio.url }

export function appJsonLd(site: SiteConfig) {
  if (!site.app) throw new Error("site.config.ts: set `app` for the app's structured data")
  const released = site.released !== false && site.googlePlay
  return {
    "@context": "https://schema.org",
    "@type": "MobileApplication",
    name: site.app.storeName ?? site.name,
    operatingSystem: site.app.operatingSystem ?? "Android",
    applicationCategory: site.app.category,
    description: site.description,
    url: `${site.url}/`,
    image: `${site.url}/icon-512.png`,
    ...(released ? { installUrl: site.googlePlay } : {}),
    ...(site.app.free ? { offers: { "@type": "Offer", price: "0", priceCurrency: "USD" } } : {}),
    author: organization,
  }
}

export const faqJsonLd = (items: [string, string][]) => ({
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: items.map(([question, answer]) => ({
    "@type": "Question",
    name: question,
    acceptedAnswer: { "@type": "Answer", text: answer },
  })),
})

export const breadcrumbJsonLd = (site: SiteConfig, crumbs: [string, string][]) => ({
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: crumbs.map(([name, path], i) => ({
    "@type": "ListItem",
    position: i + 1,
    name,
    item: `${site.url}${path}`,
  })),
})

/** The studio itself, with its profiles. */
export const organizationJsonLd = () => ({
  "@context": "https://schema.org",
  "@type": "Organization",
  name: studio.name,
  url: `${studio.url}/`,
  logo: `${studio.url}/icon-512.png`,
  email: studio.email,
  sameAs: [studio.developerPage, "https://github.com/liliumapps", studio.reddit, studio.x],
})

export function postJsonLd(site: SiteConfig, post: { id: string; data: any }) {
  const url = `${site.url}/blog/${post.id}/`
  return {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.data.title,
    description: post.data.summary,
    datePublished: post.data.date.toISOString().slice(0, 10),
    ...(post.data.updated ? { dateModified: post.data.updated.toISOString().slice(0, 10) } : {}),
    url,
    mainEntityOfPage: url,
    image: `${site.url}${post.data.cover ?? "/og-image.png"}`,
    author: organization,
    publisher: { ...organization, logo: { "@type": "ImageObject", url: `${studio.url}/icon-512.png` } },
    ...(site.app ? { about: { "@type": "MobileApplication", name: site.app.storeName ?? site.name, url: `${site.url}/` } } : {}),
  }
}

export const collectionJsonLd = (site: SiteConfig, name: string, path: string, description: string) => ({
  "@context": "https://schema.org",
  "@type": "CollectionPage",
  name,
  description,
  url: `${site.url}${path}`,
  isPartOf: { "@type": "WebSite", name: site.name, url: `${site.url}/` },
})
