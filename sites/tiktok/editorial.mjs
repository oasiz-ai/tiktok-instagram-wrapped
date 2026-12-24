import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { faq, guides } from "./guides.mjs";

const hub = {
  path: "/articles/",
  title: "TikTok Wrapped guides",
  description: "Learn how to get your TikTok Wrapped, download the right data file and understand the numbers in your recap.",
  intro: "Start with the walkthrough if you’re new to Wrapped. If you already have a file, jump to the download guide or see how we calculate your stats.",
};

const escape = (value) => value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
const links = (pages) => pages.map(p => `<li><a href="${p.path}">${escape(p.title)}</a><p>${escape(p.description)}</p></li>`).join("");

export function publishEditorial(dist, origin) {
  const pages = [hub, ...guides, faq];
  for (const page of pages) {
    const article = guides.includes(page);
    const canonical = origin + page.path;
    const crumbs = [{ name: "TikTok Wrapped", item: origin + "/" }];
    if (article) crumbs.push({ name: "Guides", item: origin + hub.path });
    crumbs.push({ name: page.title, item: canonical });
    const structured = [{
      "@type": "BreadcrumbList",
      itemListElement: crumbs.map((crumb, i) => ({ "@type": "ListItem", position: i + 1, ...crumb })),
    }];
    if (article) structured.push({
      "@type": "BlogPosting", headline: page.title, description: page.description, mainEntityOfPage: canonical,
      datePublished: "2026-12-08", author: { "@type": "Organization", name: "Badger", url: "https://gobadger.app/" },
      publisher: { "@type": "Organization", name: "Badger" }, image: origin + "/og.png?v=2",
    });
    let body = page.body;
    if (page === hub) body = `<ul class="reading-list">${links([...guides, faq])}</ul>`;
    if (page === faq) body = faq.questions.map(([question, answer]) => `<section><h2>${escape(question)}</h2><p>${answer}</p></section>`).join("");
    const relatedGuides = article ? guides.filter(guide => guide !== page) : [];
    const related = relatedGuides.length ? `<aside><h2>Keep reading</h2><ul class="reading-list">${links(relatedGuides)}</ul></aside>` : "";
    const walkthrough = page.walkthrough ? `<figure class="walkthrough-video">
<video controls playsinline preload="metadata" width="1280" height="720" aria-label="TikTok data export walkthrough" poster="/wrapped/walkthrough-poster.jpg">
  <source src="/wrapped/walkthrough.mp4" type="video/mp4">
  <a href="/wrapped/walkthrough.mp4">Download the walkthrough video</a>
</video>
</figure>
<div class="walkthrough-actions"><a class="cta" href="/?step=download">I have my file</a><a href="/?sample=1">Play the demo</a></div>` : "";
    const title = escape(page.title);
    const description = escape(page.description);
    const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title} | Badger</title><meta name="description" content="${description}"><link rel="canonical" href="${canonical}">
<meta property="og:type" content="${article ? "article" : "website"}"><meta property="og:title" content="${title}"><meta property="og:description" content="${description}"><meta property="og:url" content="${canonical}"><meta property="og:image" content="${origin}/og.png?v=2">
<meta property="og:site_name" content="TikTok Wrapped">
<link rel="icon" href="/brand/tiktok-wrapped.png" type="image/png" sizes="192x192"><link rel="apple-touch-icon" href="/brand/tiktok-wrapped.png">
<link rel="stylesheet" href="/guides.css">
<script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@graph": structured }).replaceAll("<", "\\u003c")}</script></head>
<body><header><div class="bar"><a class="brand" href="/"><img src="/brand/badger-logo.png" width="30" height="30" alt="">TikTok Wrapped</a><nav aria-label="Main"><a href="/articles/">Guides</a><a href="/faq/">FAQ</a></nav></div></header>
<main><p class="crumb"><a href="/">TikTok Wrapped</a> / ${article ? '<a href="/articles/">Guides</a>' : page === faq ? "FAQ" : "Guides"}</p><h1>${title}</h1>
<p class="lead">${escape(page.intro)}</p>${article && !page.walkthrough ? '<p class="byline">By Badger · <time datetime="2026-12-08">December 8, 2026</time></p>' : ""}
${walkthrough}${body}${related}${page.walkthrough ? "" : '<a class="cta" href="/">Get your TikTok Wrapped</a>'}</main>
<footer><div class="bar"><span>Made by <a href="https://links.gobadger.app?adj_t=27x29nzw&amp;adj_label=tiktok_wrapped&amp;adj_campaign=tw27_other&amp;adj_adgroup=entry&amp;adj_creative=editorial&amp;adj_fallback=https%3A%2F%2Fgobadger.app&amp;adj_redirect_macos=https%3A%2F%2Fgobadger.app">Badger</a>. Independent of TikTok.</span><a href="/faq/">TikTok Wrapped FAQ</a></div></footer></body></html>`;
    const dir = path.join(dist, page.path);
    mkdirSync(dir, { recursive: true });
    writeFileSync(path.join(dir, "index.html"), html);
  }
  return pages.map(p => origin + p.path);
}
