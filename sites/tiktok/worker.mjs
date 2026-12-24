import { handleInvite, review } from "./invite.mjs";

function getRange(header, size) {
  const match = /^bytes=(\d*)-(\d*)$/i.exec(header.trim());
  if (!match || (match[1] === "" && match[2] === "")) return null;

  if (match[1] === "") {
    const suffix = Number(match[2]);
    return suffix > 0 && size > 0 ? [Math.max(0, size - suffix), size - 1] : null;
  }

  const start = Number(match[1]);
  const end = match[2] === "" ? size - 1 : Math.min(Number(match[2]), size - 1);
  return start < size && end >= start ? [start, end] : null;
}

export default {
  async scheduled(_event, env) {
    await review(env.INVITE_DB);
  },

  async fetch(request, env) {
    if (new URL(request.url).pathname.startsWith("/_tw/")) {
      return handleInvite(request, env.INVITE_DB).catch(() =>
        new Response(null, { status: 503, headers: { "Cache-Control": "no-store" } }));
    }
    const range = request.headers.get("Range");
    const pathname = new URL(request.url).pathname;
    const video = pathname === "/wrapped/walkthrough.mp4" ||
      pathname === "/media-kit/recap.mp4";
    if (request.method !== "GET" || !range || !video) {
      return env.ASSETS.fetch(request);
    }

    const headers = new Headers(request.headers);
    headers.delete("Range");
    headers.delete("If-Range");
    headers.delete("If-None-Match");
    headers.delete("If-Modified-Since");
    const asset = await env.ASSETS.fetch(new Request(request, { headers }));
    if (asset.status !== 200) return asset;

    const validator = request.headers.get("If-Range");
    if (validator && (validator.startsWith("W/") || (
      validator !== asset.headers.get("ETag") && validator !== asset.headers.get("Last-Modified")
    ))) {
      return asset;
    }

    const full = await asset.arrayBuffer();
    const interval = getRange(range, full.byteLength);
    const responseHeaders = new Headers(asset.headers);
    responseHeaders.set("Accept-Ranges", "bytes");
    if (!interval) {
      responseHeaders.set("Content-Range", `bytes */${full.byteLength}`);
      responseHeaders.set("Content-Length", "0");
      return new Response(null, { status: 416, headers: responseHeaders });
    }

    const [start, end] = interval;
    responseHeaders.set("Content-Range", `bytes ${start}-${end}/${full.byteLength}`);
    responseHeaders.set("Content-Length", String(end - start + 1));
    return new Response(full.slice(start, end + 1), { status: 206, headers: responseHeaders });
  },
};
