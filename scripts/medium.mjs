// Turns a built article into a page to copy into Medium's editor.
//
//   node scripts/medium.mjs <site> <slug> [--no-open]
//
// Medium drops or mangles tables, anchors in headings, relative links, and
// lazy-loaded WebP pictures. The page has the article with those converted,
// and a numbered marker where each picture goes; each picture has its own copy
// button (as PNG, tall phone screenshots centred on a wide background).
// Reads <site>/dist, so build the site first. Writes only to the temp folder.

import { execFileSync } from "node:child_process"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"

const args = process.argv.slice(2)
const [siteDir, slug] = args.filter(a => !a.startsWith("--"))
const fail = message => {
  console.error(message)
  process.exit(1)
}
if (!siteDir || !/^[\w-]+$/.test(slug ?? "")) fail("Usage: node medium.mjs <site> <slug> [--no-open]")

const dist = path.resolve(siteDir, "dist")
const file = path.join(dist, "blog", slug, "index.html")
if (!fs.existsSync(file)) fail(`No built article at ${file}. Run "npm run build" in the site first.`)
const source = path.resolve(siteDir, "src/content/blog", `${slug}.md`)
if (fs.existsSync(source) && fs.statSync(source).mtimeMs > fs.statSync(file).mtimeMs)
  fail(`${slug}.md is newer than the build. Run "npm run build" in the site first.`)

const html = fs.readFileSync(file, "utf8")
const article = /<article class="section post"[^>]*>[\s\S]*?<\/article>/.exec(html)?.[0]
const canonical = /<link rel="canonical" href="([^"]+)"/.exec(html)?.[1]
if (!article || !canonical) fail(`${file} isn't an article page.`)

const types = { ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".svg": "image/svg+xml", ".gif": "image/gif", ".avif": "image/avif" }
const images = {}
for (const [, src] of article.matchAll(/<img[^>]*?\ssrc="(\/[^"]+)"/g)) {
  const image = path.join(dist, decodeURIComponent(src.split(/[?#]/)[0]))
  const type = types[path.extname(image).toLowerCase()]
  if (!type || !fs.existsSync(image)) fail(`Can't read the picture ${src}`)
  images[src] = `data:${type};base64,${fs.readFileSync(image).toString("base64")}`
}

// Runs in the page.
async function convert({ article, canonical, images }) {
  const $ = id => document.getElementById(id)
  const doc = new DOMParser().parseFromString(article, "text/html")
  const title = doc.querySelector("h1").textContent.trim()
  const prose = doc.querySelector(".prose")
  const el = (tag, content = "") => Object.assign(doc.createElement(tag), { innerHTML: content })
  const cover = doc.querySelector(".post-cover")
  if (cover) prose.prepend(cover)

  const pictures = []
  for (const img of prose.querySelectorAll("img")) {
    pictures.push({ src: images[img.getAttribute("src")] ?? img.src, alt: img.alt })
    const marker = el("p")
    marker.textContent = `[IMAGE ${pictures.length}]`
    const paragraph = img.closest("p")
    const block = img.closest(".doc-phone") ?? (paragraph && !paragraph.textContent.trim() && paragraph.querySelectorAll("img").length === 1 ? paragraph : null)
    if (block) block.replaceWith(marker)
    else if (paragraph) { paragraph.after(marker); img.remove() }
    else img.replaceWith(marker)
  }
  // A table becomes a list: first cell in bold, then the others.
  for (const table of prose.querySelectorAll("table")) {
    const list = el("ul")
    for (const row of table.querySelectorAll("tbody tr")) {
      const [first, ...rest] = [...row.cells].map(c => c.innerHTML.trim())
      list.append(el("li", `<strong>${first.replace(/<\/?strong>/g, "")}</strong>: ${rest.join("; ")}`))
    }
    table.replaceWith(list)
  }
  for (const a of prose.querySelectorAll("a.anchor")) a.replaceWith(...a.childNodes)
  for (const a of prose.querySelectorAll("a[href]")) a.setAttribute("href", new URL(a.getAttribute("href"), canonical).href)
  for (const pre of prose.querySelectorAll("pre")) {
    const text = pre.textContent.trimEnd()
    const plain = el("pre")
    plain.textContent = text
    pre.replaceWith(plain)
  }
  // Medium has two heading sizes and flat lists.
  for (const h of prose.querySelectorAll("h2,h3,h4,h5,h6")) h.replaceWith(el(h.tagName === "H2" ? "h3" : "h4", h.innerHTML))
  for (let nested; (nested = prose.querySelector("li ul, li ol")); ) {
    nested.parentElement.closest("li").after(...nested.children)
    nested.remove()
  }
  for (const p of prose.querySelectorAll("li > p, blockquote > p")) {
    if (p.nextElementSibling) p.after(doc.createElement("br"))
    p.replaceWith(...p.childNodes)
  }
  // Wrapped source lines would otherwise arrive as line breaks.
  const walker = doc.createTreeWalker(prose, NodeFilter.SHOW_TEXT)
  while (walker.nextNode()) if (!walker.currentNode.parentElement.closest("pre")) walker.currentNode.data = walker.currentNode.data.replace(/\s+/g, " ")
  for (const node of prose.querySelectorAll("*"))
    for (const { name } of [...node.attributes]) if (name !== "href") node.removeAttribute(name)

  $("title").textContent = title
  $("canonical").textContent = canonical
  $("body").innerHTML = prose.innerHTML

  const button = (node, data) =>
    node.addEventListener("click", async () => {
      const label = node.textContent
      try {
        await navigator.clipboard.write([new ClipboardItem(data())])
        node.textContent = "Copied"
      } catch (error) {
        node.textContent = `Failed: ${error.message}`
      }
      setTimeout(() => (node.textContent = label), 1500)
    })
  const text = value => new Blob([value], { type: "text/plain" })
  button($("copy-title"), () => ({ "text/plain": text(title) }))
  button($("copy-canonical"), () => ({ "text/plain": text(canonical) }))
  button($("copy-body"), () => ({
    "text/html": new Blob([$("body").innerHTML], { type: "text/html" }),
    "text/plain": text($("body").innerText),
  }))

  for (const [i, { src, alt }] of pictures.entries()) {
    const img = new Image()
    img.src = src
    await img.decode()
    const canvas = document.createElement("canvas")
    const [w, h] = [img.naturalWidth, img.naturalHeight]
    const tall = h > w * 1.2
    canvas.width = tall ? 1600 : w
    canvas.height = tall ? 1200 : h
    const context = canvas.getContext("2d")
    context.fillStyle = tall ? "#f3f1f7" : "#ffffff"
    context.fillRect(0, 0, canvas.width, canvas.height)
    const height = tall ? 1100 : h
    const width = (w * height) / h
    context.drawImage(img, (canvas.width - width) / 2, (canvas.height - height) / 2, width, height)
    const png = await new Promise(done => canvas.toBlob(done, "image/png"))
    const figure = document.createElement("figure")
    const copy = Object.assign(document.createElement("button"), { textContent: `Copy image ${i + 1}` })
    button(copy, () => ({ "image/png": png }))
    const caption = Object.assign(document.createElement("figcaption"), { textContent: `Alt text: ${alt}` })
    figure.append(copy, canvas, caption)
    $("pictures").append(figure)
  }
  document.documentElement.dataset.ready = "true"
}

const data = JSON.stringify({ article, canonical, images }).replace(/</g, "\\u003c")
const page = `<!doctype html><html lang="en"><meta charset="utf-8"><title>Copy for Medium</title>
<style>
body{font:17px/1.6 system-ui;max-width:720px;margin:2rem auto;padding:0 1rem;color:#222;background:#fff}
button{font:600 15px system-ui;padding:.5rem .9rem;cursor:pointer}
canvas{display:block;max-width:100%;margin:.5rem 0;border:1px solid #ddd}
figure{margin:1.5rem 0}figcaption{font-size:14px;color:#555}
pre{background:#f4f4f4;padding:1rem;overflow:auto}#body{border-top:1px solid #ccc;margin-top:2rem}
</style>
<ol>
<li><button id="copy-title">Copy title</button> and paste it as Medium's title.</li>
<li><button id="copy-body">Copy article</button> and paste it below the title.</li>
<li>In Medium, select each [IMAGE n] line and paste that picture over it.</li>
<li><button id="copy-canonical">Copy canonical link</button> and set it in the story's advanced settings: <span id="canonical"></span></li>
</ol>
<div id="pictures"></div><h1 id="title"></h1><div id="body"></div>
<script>(${convert})(${data})</script></html>`

const out = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "medium-")), `${slug}.html`)
fs.writeFileSync(out, page)
console.log(out)
if (!args.includes("--no-open")) {
  const [command, ...rest] = { darwin: ["open"], win32: ["cmd", "/c", "start", ""] }[process.platform] ?? ["xdg-open"]
  execFileSync(command, [...rest, out])
}
