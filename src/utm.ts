// UTM tags for links that leave a site (other Lilium Apps sites, Google Play,
// r/LiliumApps, @liliumapps on X), so their analytics can tell where a visit
// came from. Tag where a link is drawn; keep raw URLs in config and content so
// canonical URLs, structured data, and llms.txt stay untagged. `campaign`
// names the spot on the page (header, hero, footer, blog, docs, ...).

export function utm(url: string, source: string, campaign: string): string {
  const at = url.indexOf("#")
  const base = at < 0 ? url : url.slice(0, at)
  const fragment = at < 0 ? "" : url.slice(at)
  const join = base.includes("?") ? "&" : "?"
  return `${base}${join}utm_source=${source}&utm_campaign=${campaign}${fragment}`
}

/** Whether a link in content goes to a place the studio wants tagged (not this site itself). */
export function isTagged(href: string, ownHost: string): boolean {
  try {
    const { hostname, pathname } = new URL(href)
    if (hostname === ownHost) return false
    return (
      hostname === "play.google.com" ||
      hostname === "liliumapps.com" ||
      hostname.endsWith(".liliumapps.com") ||
      (/(^|\.)reddit\.com$/.test(hostname) && /^\/r\/liliumapps\b/i.test(pathname)) ||
      (hostname === "x.com" && /^\/liliumapps\b/i.test(pathname))
    )
  } catch {
    return false
  }
}
