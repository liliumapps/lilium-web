// The palette, light and dark, from one brand colour, the way an app's theme
// comes from its seed. Worked out in OKLCH so lighter and darker steps keep the
// hue. Text colours are moved until they pass WCAG AA (4.5:1), so any seed
// gives readable links and buttons; a site may override any token, and the
// build fails if an override doesn't pass.

export interface BrandInput {
  /** The app's colour, as #rrggbb. */
  seed: string
  /** The hero's gradient: "vivid" (the seed itself, light to dark) or "deep" (a dark wash of its hue). Default vivid. */
  hero?: "vivid" | "deep"
  /** Any token by name, for light mode. */
  light?: Partial<Tokens>
  /** Any token by name, for dark mode. */
  dark?: Partial<Tokens>
}

export interface Tokens {
  /** The seed: decoration only (borders, stars, the FAQ's +), never text. */
  brand: string
  /** Links, eyebrows, and button fills: passes 4.5:1 on `bg` and under white text. */
  accent: string
  /** Hover on buttons and links. */
  "accent-deep": string
  ink: string
  "ink-soft": string
  bg: string
  card: string
  /** A faint wash of the hue: feature backdrops, code, callouts. */
  mist: string
  line: string
  "line-strong": string
  "nav-bg": string
  /** "r, g, b" of the shadow colour. */
  shadow: string
  hero: string
  "theme-color": string
}

type Lch = [number, number, number]

const hexToRgb = (hex: string): [number, number, number] => {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim())
  if (!m) throw new Error(`lilium-web: "${hex}" isn't a #rrggbb colour`)
  const n = parseInt(m[1], 16)
  return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]
}

const toLinear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
const fromLinear = (c: number) => (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055)

function hexToLch(hex: string): Lch {
  const [r, g, b] = hexToRgb(hex).map(toLinear)
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s
  return [L, Math.hypot(A, B), ((Math.atan2(B, A) * 180) / Math.PI + 360) % 360]
}

function lchToRgb([L, C, H]: Lch): [number, number, number] {
  const h = (H * Math.PI) / 180
  const A = C * Math.cos(h)
  const B = C * Math.sin(h)
  const l = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3
  const m = (L - 0.1055613458 * A - 0.0638541728 * B) ** 3
  const s = (L - 0.0894841775 * A - 1.291485548 * B) ** 3
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ].map(fromLinear) as [number, number, number]
}

/** The colour as hex, losing chroma until it fits in sRGB. */
function lch(L: number, C: number, H: number): string {
  L = Math.min(1, Math.max(0, L))
  for (let c = C; c >= 0; c -= 0.002) {
    const rgb = lchToRgb([L, c, H])
    if (rgb.every(v => v >= -0.0005 && v <= 1.0005)) return toHex(rgb)
  }
  return toHex(lchToRgb([L, 0, H]))
}

const toHex = (rgb: number[]) =>
  "#" + rgb.map(v => Math.round(Math.min(1, Math.max(0, v)) * 255).toString(16).padStart(2, "0")).join("")

const luminance = (hex: string) => {
  const [r, g, b] = hexToRgb(hex).map(toLinear)
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** The WCAG contrast ratio of two colours. */
export function contrast(a: string, b: string): number {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p)
  return (x + 0.05) / (y + 0.05)
}

/** The colour, moved darker (or lighter) in steps until it reaches `ratio` against every one of `against`. */
function untilContrast(hex: string, against: string[], ratio: number, direction: -1 | 1): string {
  let [L, C, H] = hexToLch(hex)
  let out = hex
  while (against.some(bg => contrast(out, bg) < ratio) && L > 0 && L < 1) {
    L += 0.01 * direction
    out = lch(L, C, H)
  }
  return out
}

const rgbTriplet = (hex: string) => hexToRgb(hex).map(v => Math.round(v * 255)).join(", ")

export function palette(brand: BrandInput): { light: Tokens; dark: Tokens } {
  const seed = brand.seed.toLowerCase()
  const [L, C, H] = hexToLch(seed)
  const hue = (l: number, c: number) => lch(l, c, H)

  const hero =
    brand.hero === "deep"
      ? [hue(0.34, Math.min(C * 0.35, 0.09)), hue(0.27, Math.min(C * 0.3, 0.07)), hue(0.19, Math.min(C * 0.22, 0.045))]
      : [lch(L + 0.06, C, H), lch(L - 0.04, C, H), lch(L - 0.13, C, H)]
  const heroCss = `linear-gradient(160deg, ${hero[0]} 0%, ${hero[1]} 50%, ${hero[2]} 100%)`

  const lightBg = "#ffffff"
  const lightAccent = untilContrast(seed, [lightBg], 4.5, -1)
  const [aL, aC, aH] = hexToLch(lightAccent)
  const lightInk = hue(0.22, Math.min(C * 0.18, 0.04))
  const light: Tokens = {
    brand: seed,
    accent: lightAccent,
    "accent-deep": lch(aL - 0.1, aC, aH),
    ink: lightInk,
    "ink-soft": untilContrast(hue(0.48, Math.min(C * 0.15, 0.035)), [lightBg, hue(0.975, Math.min(C * 0.08, 0.016))], 4.5, -1),
    bg: lightBg,
    card: "#ffffff",
    mist: hue(0.975, Math.min(C * 0.08, 0.016)),
    line: hue(0.925, Math.min(C * 0.2, 0.04)),
    "line-strong": hue(0.84, Math.min(C * 0.45, 0.09)),
    "nav-bg": "rgba(255, 255, 255, 0.92)",
    shadow: rgbTriplet(lightInk),
    hero: heroCss,
    "theme-color": hero[1],
  }

  const darkBg = hue(0.17, Math.min(C * 0.12, 0.02))
  const darkCard = hue(0.205, Math.min(C * 0.14, 0.025))
  const darkMist = hue(0.235, Math.min(C * 0.18, 0.035))
  // In the dark, text accents are lighter than the seed; buttons keep a fill white text can sit on.
  const darkAccentText = untilContrast(seed, [darkBg, darkCard, darkMist], 4.5, 1)
  const dark: Tokens = {
    brand: seed,
    accent: darkAccentText,
    "accent-deep": hexToLch(darkAccentText)[0] < 0.9 ? lch(hexToLch(darkAccentText)[0] + 0.08, aC, aH) : darkAccentText,
    ink: hue(0.95, Math.min(C * 0.06, 0.012)),
    "ink-soft": untilContrast(hue(0.76, Math.min(C * 0.1, 0.02)), [darkBg, darkCard, darkMist], 4.5, 1),
    bg: darkBg,
    card: darkCard,
    mist: darkMist,
    line: hue(0.3, Math.min(C * 0.2, 0.04)),
    "line-strong": hue(0.42, Math.min(C * 0.4, 0.08)),
    "nav-bg": `rgba(${rgbTriplet(darkCard)}, 0.9)`,
    shadow: "0, 0, 0",
    hero: brand.hero === "deep" ? heroCss : `linear-gradient(160deg, ${lch(L - 0.02, C, H)} 0%, ${lch(L - 0.12, C, H)} 50%, ${lch(L - 0.24, C * 0.8, H)} 100%)`,
    "theme-color": darkBg,
  }

  const out = { light: { ...light, ...brand.light }, dark: { ...dark, ...brand.dark } }
  for (const [mode, t] of Object.entries(out)) {
    for (const [fg, bgs] of [
      ["accent", ["bg", "card"]],
      ["ink", ["bg", "card", "mist"]],
      ["ink-soft", ["bg", "card", "mist"]],
    ] as const) {
      for (const bg of bgs) {
        const ratio = contrast(t[fg], t[bg])
        if (ratio < 4.5) {
          throw new Error(`lilium-web: ${mode} ${fg} ${t[fg]} on ${bg} ${t[bg]} is ${ratio.toFixed(2)}:1, below WCAG AA's 4.5:1`)
        }
      }
    }
  }
  return out
}

/** The palette as CSS: light by default, dark when asked for or when the system is dark (unless asked for light). */
export function tokensCss(brand: BrandInput): string {
  const { light, dark } = palette(brand)
  // Buttons: white text on the light accent, in both modes.
  const vars = (t: Tokens, buttonFill: string) =>
    Object.entries(t)
      .map(([k, v]) => `--${k}:${v};`)
      .join("") + `--button:${buttonFill};--button-hover:${light["accent-deep"]};`
  return (
    `:root{${vars(light, light.accent)}color-scheme:light}` +
    `:root[data-theme="dark"]{${vars(dark, light.accent)}color-scheme:dark}` +
    `@media (prefers-color-scheme: dark){:root:not([data-theme="light"]){${vars(dark, light.accent)}color-scheme:dark}}`
  )
}
