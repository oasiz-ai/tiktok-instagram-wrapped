# TikTok Wrapped and Instagram Wrapped

The source code of [tiktok-wrapped.com](https://tiktok-wrapped.com) and [instagram-wrapped.com](https://instagram-wrapped.com): a year-in-review story built from the data export TikTok or Instagram gives you.

## Your data stays on your device

You pick your export file (the ZIP or the JSON inside it). Your browser reads it, unzips it and counts everything on your phone or computer. Nothing from the file is sent anywhere: there is no upload, no account and no server that sees your data.

You can check this yourself:

- **The code.** The file is opened in `app/*/WrappedApp.tsx` and unzipped in `app/*/lib/unzip.ts` with the browser's own `DecompressionStream`. It is parsed in `app/tiktok-wrapped/lib/tiktok.ts` and `app/instagram-wrapped/lib/instagram.ts`, and the numbers are worked out in `app/*/lib/stats.ts`. None of these make a network request.
- **The browser's own rules.** Each site sends a Content Security Policy (`scripts/build-site.mjs`) that only lets the page connect to its own domain and to Cloudflare Web Analytics, which counts page views without cookies. The browser blocks any other connection.
- **Your network tab.** Open your browser's developer tools, load your file and watch the requests. You will see the page's own files and nothing carrying your data.

The share image is drawn in the browser too, and only leaves your device if you choose to share or save it. The export guide can remember your step. On TikTok Wrapped we also compare two versions of the optional Badger slide for iPhone. Session storage remembers a group, a five-minute time bucket and which actions this tab already counted. The site counts slide views, button taps, final-card views, share actions and image-generation failures in aggregate on its own domain. The counters never receive your file, watch time, username, personal results or any visitor ID. The Badger link tells Adjust which version and button you tapped. The demo is separate and sends no experiment events.

## What is in this repository

```
app/tiktok-wrapped/       the TikTok story (Next.js page)
app/instagram-wrapped/    the Instagram story (Next.js page)
public/                   stickers and icons
sites/tiktok/             tiktok-wrapped.com: guide pages, Cloudflare Worker, walkthrough video
sites/instagram/          instagram-wrapped.com: the same for Instagram
scripts/build-site.mjs    turns the static build into one site, with its security headers
```

Not included: the music clips that play during the story, and the press kit. Without the music the story plays silently.

## Run it

Needs Node.js 20 or newer.

```sh
npm ci
npm run dev
```

Then open http://localhost:3000/tiktok-wrapped or http://localhost:3000/instagram-wrapped. Add `?sample` to the address to see the story with made-up data.

To build a whole site as it is served:

```sh
npm run build:tiktok        # or build:instagram
npm run preview:tiktok      # serves sites/tiktok/dist with Wrangler
```

## Preview the TikTok invitation

Use `?sample&page=badger` for the original, `?sample&page=badger&copy=c` for the new invitation, or `?sample&page=badger&copy=b` for the archived question. No preview enters the test. Run `node --test scripts/invitation.test.mjs` on Node 24 to check assignment, link tags, counters and the automatic stop.

For your own Worker, replace the database binding in `sites/tiktok/wrangler.jsonc` with your own D1 database and initialize it with `sites/tiktok/invite.sql`. With the switch off or unavailable the story uses the original. The `experiments` row for `ac` controls the 50/50 A/C round. The original `control` row belongs to the previous round. Old and new clients ignore each other’s phase. Tabs that recorded an earlier A/B exposure skip this test. A scheduled review checks for large regressions every five minutes, allowing at least ten minutes for visitors to finish. In the private `score` view, `ac` compares A and C, `live` holds the previous A/B comparison, and `check` holds the original preflight. Late events from the previous round have a 15-minute grace period in their original counters. The Adjust campaigns are `tw27_ac`, `tw27_live` and `tw27_check` respectively. Save counts mean taps, and share counts mean the system share dialog reported success.

## Checking the live site against this code

Every build is stamped with the commit it came from. `https://tiktok-wrapped.com/version.txt` (and the same on instagram-wrapped.com) shows that commit. Check it out, run `npm ci && npm run build`, and compare the files in `out/_next/static` with the ones the live page loads.

## Licence

The code is under the MIT licence (see `LICENSE`). The Badger name and logo, the stickers, the walkthrough videos and the share images are not covered by it. TikTok and Instagram are trademarks of their owners. These sites are independent and not affiliated with, sponsored or endorsed by TikTok, ByteDance, Instagram or Meta.
