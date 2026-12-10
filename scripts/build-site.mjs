import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { execSync } from "node:child_process";
import path from "node:path";

const SITES = {
  tiktok: { page: "tiktok-wrapped.html", origin: "https://tiktok-wrapped.com", frames: [] },
  instagram: { page: "instagram-wrapped.html", origin: "https://instagram-wrapped.com", frames: [] },
};

const name = process.argv[2];
const site = SITES[name];
if (!site) {
  console.error(`Usage: node scripts/build-site.mjs <${Object.keys(SITES).join("|")}>`);
  process.exit(1);
}

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const out = path.join(root, "out");
const own = path.join(root, "sites", name);
const dist = path.join(own, "dist");
const { publishEditorial } = await import(path.join(own, "editorial.mjs"));

if (!existsSync(path.join(out, site.page))) {
  console.error(`out/${site.page} is missing. Run \`npm run build\` first.`);
  process.exit(1);
}

rmSync(dist, { recursive: true, force: true });
mkdirSync(path.join(dist, "wrapped"), { recursive: true });
const page = readFileSync(path.join(out, site.page));
writeFileSync(path.join(dist, "index.html"), page);
writeFileSync(path.join(dist, "404.html"), page);
cpSync(path.join(out, "_next"), path.join(dist, "_next"), { recursive: true });
cpSync(path.join(out, "wrapped", "stickers"), path.join(dist, "wrapped", "stickers"), { recursive: true });
cpSync(path.join(out, "brand"), path.join(dist, "brand"), { recursive: true });
for (const file of ["badger-mark.svg", "apple-icon.png"]) cpSync(path.join(out, file), path.join(dist, file));
cpSync(path.join(own, "og.png"), path.join(dist, "og.png"));
cpSync(path.join(own, "guides.css"), path.join(dist, "guides.css"));
cpSync(path.join(own, "walkthrough.mp4"), path.join(dist, "wrapped", "walkthrough.mp4"));
cpSync(path.join(own, "walkthrough-poster.jpg"), path.join(dist, "wrapped", "walkthrough-poster.jpg"));

if (process.env.EXTRA_ASSETS) {
  const extra = path.resolve(process.env.EXTRA_ASSETS, name);
  if (existsSync(extra)) cpSync(extra, dist, { recursive: true });
}

const addresses = [`${site.origin}/`, ...publishEditorial(dist, site.origin)];
writeFileSync(path.join(dist, "robots.txt"), `User-agent: *\nAllow: /\n\nSitemap: ${site.origin}/sitemap.xml\n`);
writeFileSync(
  path.join(dist, "sitemap.xml"),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${addresses.map((url) => `  <url><loc>${url}</loc></url>`).join("\n")}\n</urlset>\n`,
);

let commit = process.env.GIT_COMMIT ?? "local";
try {
  commit = process.env.GIT_COMMIT ?? execSync("git rev-parse HEAD", { cwd: root }).toString().trim();
} catch {}
writeFileSync(path.join(dist, "version.txt"), `${commit}\n`);

const csp = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' https://static.cloudflareinsights.com",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  "connect-src 'self' https://cloudflareinsights.com",
  "media-src 'self' blob:",
  ...(site.frames.length ? [`frame-src ${site.frames.join(" ")}`] : []),
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  "upgrade-insecure-requests",
].join("; ");
const htmlHeaders = addresses.map((url) => `${new URL(url).pathname}\n  Content-Type: text/html; charset=utf-8\n`).join("\n");
writeFileSync(
  path.join(dist, "_headers"),
  `/*\n  Content-Security-Policy: ${csp}\n  Referrer-Policy: no-referrer\n  X-Content-Type-Options: nosniff\n  Permissions-Policy: camera=(), microphone=(), geolocation=()\n  Strict-Transport-Security: max-age=31536000; includeSubDomains\n\n/media-kit/*\n  X-Robots-Tag: noindex, nofollow, noarchive\n\n/_next/static/*\n  Cache-Control: public, max-age=31536000, immutable\n\n${htmlHeaders}`,
);
console.log(`sites/${name}/dist is ready for ${site.origin} (${commit}).`);
