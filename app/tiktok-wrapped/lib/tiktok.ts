
export type Watch = { at: number; videoId: string | null; link: string };
export type Dated = { at: number; link?: string; text?: string };

export type Snitch = { at: number; source: string; event: string };
export type Drama = { title: string; episodes: number; at: number | null };
export type DirectMessage = { at: number; with: string; fromMe: boolean; emoji: string[] };

export type TikTokExport = {
  username: string | null;
  snitches: Snitch[];
  dramas: Drama[];
  messages: DirectMessage[];
  watches: Watch[];
  likes: Dated[];
  favorites: Dated[];
  searches: Dated[];
  comments: Dated[];
  shares: Dated[];
};

type Json = null | boolean | number | string | Json[] | { [key: string]: Json };
type JsonObject = { [key: string]: Json };

function isObject(value: Json | undefined): value is JsonObject {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function field(object: JsonObject, ...names: string[]): Json | undefined {
  for (const name of names) {
    if (name in object) return object[name];
    const match = Object.keys(object).find((key) => key.toLowerCase() === name.toLowerCase());
    if (match) return object[match];
  }
  return undefined;
}

function parseTikTokDate(value: Json | undefined): number | null {
  if (typeof value !== "string") return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2}):(\d{2})/.exec(value.trim());
  if (!match) return null;
  const [, y, mo, d, h, mi, s] = match;
  const at = Date.UTC(Number(y), Number(mo) - 1, Number(d), Number(h), Number(mi), Number(s));
  return Number.isFinite(at) ? at : null;
}

function videoIdFromLink(link: string): string | null {
  const match = /(?:video|v)\/(\d{8,25})/.exec(link) ?? /(\d{15,25})/.exec(link);
  return match ? match[1] : null;
}

function collectLists(root: Json, path: string[] = [], out: { path: string[]; list: Json[] }[] = []) {
  if (Array.isArray(root)) {
    out.push({ path, list: root });
    return out;
  }
  if (isObject(root)) {
    for (const [key, value] of Object.entries(root)) collectLists(value, [...path, key], out);
  }
  return out;
}

function pick(lists: { path: string[]; list: Json[] }[], patterns: RegExp[]): Json[] {
  for (const pattern of patterns) {
    const found = lists.filter(({ path }) => pattern.test(path.join(" / ")));
    const best = found.sort((a, b) => b.list.length - a.list.length)[0];
    if (best) return best.list;
  }
  return [];
}

function toDated(list: Json[], textKeys: string[]): Dated[] {
  const out: Dated[] = [];
  for (const item of list) {
    if (!isObject(item)) continue;
    const at = parseTikTokDate(field(item, "Date", "date"));
    if (at === null) continue;
    const link = field(item, "Link", "link", "VideoLink", "Video Link", "SharedContent");
    const text = textKeys.map((key) => field(item, key)).find((value) => typeof value === "string");
    out.push({ at, link: typeof link === "string" ? link : undefined, text: typeof text === "string" ? text : undefined });
  }
  return out;
}

const EMOJI = new RegExp("\\p{Extended_Pictographic}(?:\\uFE0F|\\p{Emoji_Modifier})*(?:\\u200D\\p{Extended_Pictographic}(?:\\uFE0F|\\p{Emoji_Modifier})*)*", "gu");

export function emojiIn(text: string): string[] {
  const found = text.match(EMOJI);
  return found ?? [];
}

function readSnitches(lists: { path: string[]; list: Json[] }[]): Snitch[] {
  const out: Snitch[] = [];
  for (const item of pick(lists, [/off tiktok activity.*list/i, /off tiktok activity/i])) {
    if (!isObject(item)) continue;
    const at = parseTikTokDate(field(item, "TimeStamp", "Timestamp", "Date"));
    const source = field(item, "Source");
    const event = field(item, "Event");
    if (at === null || typeof source !== "string" || !source.trim()) continue;
    out.push({ at, source: source.trim(), event: typeof event === "string" ? event : "" });
  }
  return out;
}

function readDramas(lists: { path: string[]; list: Json[] }[]): Drama[] {
  const out: Drama[] = [];
  for (const item of pick(lists, [/mini drama watch history/i, /mini ?drama/i])) {
    if (!isObject(item)) continue;
    const title = field(item, "CollectionName", "Title", "Name");
    if (typeof title !== "string" || !title.trim()) continue;
    const history = field(item, "WatchHistory");
    const episodes = Array.isArray(history) ? Math.max(1, history.length) : 1;
    let at: number | null = null;
    if (Array.isArray(history)) {
      for (const entry of history) {
        const when = isObject(entry) ? parseTikTokDate(field(entry, "LastWatchedTime", "Date")) : null;
        if (when !== null && (at === null || when > at)) at = when;
      }
    }
    out.push({ title: title.trim(), episodes, at });
  }
  return out;
}

function readMessages(root: Json, username: string | null): DirectMessage[] {
  const out: DirectMessage[] = [];
  const visit = (node: Json, path: string[]): void => {
    if (!isObject(node)) return;
    for (const [key, value] of Object.entries(node)) {
      const chat = /^chat history with (.+?):?$/i.exec(key.trim());
      if (chat && Array.isArray(value)) {
        const other = chat[1].trim();
        for (const message of value) {
          if (!isObject(message)) continue;
          const at = parseTikTokDate(field(message, "Date", "date"));
          if (at === null) continue;
          const from = field(message, "From", "from");
          const content = field(message, "Content", "content");
          const fromMe = typeof from === "string" ? (username ? from === username : from !== other) : false;
          out.push({ at, with: other, fromMe, emoji: fromMe && typeof content === "string" ? emojiIn(content) : [] });
        }
      } else if (/message|chat/i.test(key) || path.some((name) => /message|chat/i.test(name))) {
        visit(value, [...path, key]);
      }
    }
  };
  visit(root, []);
  return out.sort((a, b) => a.at - b.at);
}

export function readTikTokExport(text: string): TikTokExport {
  let root: Json;
  try {
    root = JSON.parse(text) as Json;
  } catch {
    throw new Error("That file isn't valid JSON. Ask TikTok for the JSON format, not TXT.");
  }
  const lists = collectLists(root);

  const watchList = pick(lists, [/watch history.*videolist/i, /browsing history.*videolist/i, /watch history/i, /browsing history/i]);
  const watches: Watch[] = [];
  for (const item of watchList) {
    if (!isObject(item)) continue;
    const at = parseTikTokDate(field(item, "Date", "date"));
    const link = field(item, "Link", "link", "VideoLink");
    if (at === null || typeof link !== "string") continue;
    watches.push({ at, link, videoId: videoIdFromLink(link) });
  }
  if (watches.length === 0) {
    throw new Error("We couldn't find your watch history in this file. Request \"All data\" in JSON from TikTok.");
  }
  watches.sort((a, b) => a.at - b.at);

  const found: { username: string | null } = { username: null };
  const findName = (node: Json): void => {
    if (found.username || !isObject(node)) return;
    const value = field(node, "userName", "username", "Username");
    if (typeof value === "string" && value.length > 0) {
      found.username = value;
      return;
    }
    for (const child of Object.values(node)) findName(child);
  };
  findName(root);

  return {
    username: found.username,
    snitches: readSnitches(lists),
    dramas: readDramas(lists),
    messages: readMessages(root, found.username),
    watches,
    likes: toDated(pick(lists, [/like list.*itemfavoritelist/i, /like list/i, /liked videos/i]), []),
    favorites: toDated(pick(lists, [/favorite videos/i, /favoritevideolist/i]), []),
    searches: toDated(pick(lists, [/search.*searchlist/i, /search history/i, /searches/i]), ["SearchTerm", "Search Term", "searchTerm"]),
    comments: toDated(pick(lists, [/comments.*commentslist/i, /comment/i]), ["Comment", "comment"]),
    shares: toDated(pick(lists, [/share history.*shareHistoryList/i, /share history/i]), ["SharedContent"]),
  };
}
