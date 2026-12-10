
export type Like = { at: number; creator: string | null };
export type Message = { at: number; fromMe: boolean; isReel: boolean; thread: string; group: boolean; emoji: string[] };
export type Snitch = { at: number; source: string; event: string };
export type Thinks = { interests: string[]; places: string[]; labels: string[] };
export type Dated = { at: number; text?: string };
export type SeenKind = "story" | "reel" | "post" | "ad" | "link" | "tap";
export type Seen = { at: number; kind: SeenKind };

export type InstagramExport = {
  username: string | null;
  name: string | null;
  likes: Like[];
  comments: Dated[];
  storyLikes: Dated[];
  saves: Dated[];
  messages: Message[];
  following: Dated[];
  searches: Dated[];
  viewed: Dated[];
  seen: Seen[];
  snitches: Snitch[];
  thinks: Thinks;
  reactions: string[];
};

const EMOJI = new RegExp("\\p{Extended_Pictographic}(?:\\uFE0F|\\p{Emoji_Modifier})*(?:\\u200D\\p{Extended_Pictographic}(?:\\uFE0F|\\p{Emoji_Modifier})*)*", "gu");
export const emojiIn = (text: string | null): string[] => (text ? text.match(EMOJI) ?? [] : []);

type Json = null | boolean | number | string | Json[] | { [key: string]: Json };
type JsonObject = { [key: string]: Json };

const isObject = (value: Json | undefined): value is JsonObject => typeof value === "object" && value !== null && !Array.isArray(value);

const utf8 = typeof TextDecoder === "undefined" ? null : new TextDecoder("utf-8", { fatal: true });
function fixText(value: Json | undefined): string | null {
  if (typeof value !== "string" || value.length === 0) return null;
  if (!utf8 || !/[\u0080-ÿ]/.test(value) || /[^\u0000-ÿ]/.test(value)) return value;
  try {
    return utf8.decode(Uint8Array.from(value, (char) => char.charCodeAt(0)));
  } catch {
    return value;
  }
}

function toMs(value: Json | undefined): number | null {
  if (typeof value !== "number" || !Number.isFinite(value) || value <= 0) return null;
  return value > 1e11 ? value : value * 1000;
}

function parse(text: string): Json {
  const clean = text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;
  return JSON.parse(clean) as Json;
}

function entries(root: Json): JsonObject[] {
  if (Array.isArray(root)) return root.filter(isObject);
  if (!isObject(root)) return [];
  for (const value of Object.values(root)) if (Array.isArray(value)) return value.filter(isObject);
  return [];
}

function labels(item: JsonObject): JsonObject[] {
  const list = item.label_values;
  return Array.isArray(list) ? list.filter(isObject) : [];
}

function label(item: JsonObject, name: string): JsonObject | undefined {
  return labels(item).find((entry) => entry.label === name);
}

function mapValue(item: JsonObject, key: string): JsonObject | undefined {
  const map = item.string_map_data;
  if (!isObject(map)) return undefined;
  const found = Object.keys(map).find((name) => name.toLowerCase() === key.toLowerCase());
  const value = found ? map[found] : undefined;
  return isObject(value) ? value : undefined;
}

function firstListEntry(item: JsonObject): JsonObject | undefined {
  const list = item.string_list_data;
  return Array.isArray(list) ? list.find(isObject) : undefined;
}

function timeOf(item: JsonObject): number | null {
  return (
    toMs(item.timestamp) ??
    toMs(firstListEntry(item)?.timestamp) ??
    toMs(mapValue(item, "Time")?.timestamp) ??
    toMs(mapValue(item, "Saved on")?.timestamp) ??
    toMs(item.creation_timestamp) ??
    toMs(label(item, "Creation time")?.timestamp_value) ??
    null
  );
}

function creatorOf(item: JsonObject): string | null {
  for (const entry of labels(item)) {
    if (entry.title !== "Owner" || !Array.isArray(entry.dict)) continue;
    for (const group of entry.dict) {
      if (!isObject(group)) continue;
      const inner = Array.isArray(group.dict) ? group.dict.filter(isObject) : [group];
      const user = inner.find((value) => value.label === "Username");
      const name = fixText(user?.value);
      if (name) return name;
    }
  }
  return fixText(item.title) ?? fixText(mapValue(item, "Author")?.value);
}

type Files = Map<string, string>;

function filesLike(files: Files, pattern: RegExp): Json[] {
  const found: Json[] = [];
  for (const [name, text] of Array.from(files.entries())) {
    if (!pattern.test(name)) continue;
    try {
      found.push(parse(text));
    } catch {
    }
  }
  return found;
}

function dated(files: Files, pattern: RegExp, text?: (item: JsonObject) => string | null): Dated[] {
  const out: Dated[] = [];
  for (const root of filesLike(files, pattern)) {
    for (const item of entries(root)) {
      const at = timeOf(item);
      if (at !== null) out.push({ at, text: text?.(item) ?? undefined });
    }
  }
  return out.sort((a, b) => a.at - b.at);
}

const WANTED = [
  /(^|\/)personal_information\/.*\.json$/,
  /(^|\/)likes\/liked_posts\.json$/,
  /(^|\/)comments\/(post_comments(_\d+)?|reels_comments)\.json$/,
  /(^|\/)story_(interactions|sticker_interactions)\/story_likes\.json$/,
  /(^|\/)saved\/saved_posts\.json$/,
  /(^|\/)messages\/inbox\/[^/]+\/message_\d+\.json$/,
  /(^|\/)followers_and_following\/following\.json$/,
  /(^|\/)recent_searches\/[^/]+\.json$/,
  /(^|\/)ads_and_topics\/(videos_watched|posts_viewed|ads_viewed)\.json$/,
  /(^|\/)story_interactions\/(stories_viewed|emoji_story_reactions|polls)\.json$/,
  /(^|\/)link_history\/link_history\.json$/,
  /(^|\/)likes\/liked_comments\.json$/,
  /(^|\/)apps_and_websites\/your_activity_off_meta_technologies\.json$/,
  /(^|\/)ai\/interest_categories\.json$/,
  /(^|\/)information_about_you\/locations_of_interest\.json$/,
  /(^|\/)other_categories_used_to_reach_you\.json$/,
];

export const wanted = (name: string) => WANTED.some((pattern) => pattern.test(name));

function readProfile(files: Files): { username: string | null; name: string | null } {
  for (const root of filesLike(files, /(^|\/)personal_information\/(personal_information\/)?(personal_information|instagram_profile_information|account_information)\.json$/)) {
    const users = isObject(root) && Array.isArray(root.profile_user) ? root.profile_user.filter(isObject) : [];
    const item = users[0] ?? (isObject(root) ? root : undefined);
    if (!item) continue;
    const username = fixText(mapValue(item, "Username")?.value);
    const name = fixText(mapValue(item, "Name")?.value);
    if (username || name) return { username, name };
  }
  return { username: null, name: null };
}

function readMessages(files: Files, myName: string | null, reactions: string[] = []): Message[] {
  const threads = new Map<string, { participants: string[]; title: string | null; raw: JsonObject[] }>();
  for (const [path, text] of Array.from(files.entries())) {
    const match = /(^|\/)messages\/inbox\/([^/]+)\/message_\d+\.json$/.exec(path);
    if (!match) continue;
    let root: Json;
    try {
      root = parse(text);
    } catch {
      continue;
    }
    if (!isObject(root)) continue;
    const key = match[2];
    const thread = threads.get(key) ?? { participants: [], title: fixText(root.title), raw: [] };
    if (Array.isArray(root.participants)) {
      for (const person of root.participants) {
        const name = isObject(person) ? fixText(person.name) : null;
        if (name && !thread.participants.includes(name)) thread.participants.push(name);
      }
    }
    if (Array.isArray(root.messages)) thread.raw.push(...root.messages.filter(isObject));
    threads.set(key, thread);
  }
  let me = myName;
  if (!me || !Array.from(threads.values()).some((thread) => thread.participants.includes(me as string))) {
    const counts = new Map<string, number>();
    for (const thread of Array.from(threads.values())) for (const person of thread.participants) counts.set(person, (counts.get(person) ?? 0) + 1);
    let best = 0;
    for (const [person, count] of Array.from(counts.entries())) {
      if (count > best && threads.size > 1) {
        best = count;
        me = person;
      }
    }
  }
  const out: Message[] = [];
  for (const thread of Array.from(threads.values())) {
    const others = thread.participants.filter((person) => person !== me);
    const group = thread.participants.length > 2;
    const with_ = (group ? thread.title ?? others.join(", ") : others[0] ?? thread.title ?? "a friend").slice(0, 40);
    for (const message of thread.raw) {
      const at = toMs(message.timestamp_ms) ?? toMs(message.timestamp);
      if (at === null) continue;
      const link = isObject(message.share) ? fixText(message.share.link) : null;
      const fromMe = !!me && fixText(message.sender_name) === me;
      if (Array.isArray(message.reactions)) {
        for (const reaction of message.reactions) {
          if (isObject(reaction) && me && fixText(reaction.actor) === me) reactions.push(...emojiIn(fixText(reaction.reaction)));
        }
      }
      out.push({ at, fromMe, isReel: !!link && /instagram\.com\/reels?\//i.test(link), thread: with_, group, emoji: fromMe ? emojiIn(fixText(message.content)) : [] });
    }
  }
  return out.sort((a, b) => a.at - b.at);
}

function readSnitches(files: Files): Snitch[] {
  const out: Snitch[] = [];
  for (const root of filesLike(files, /(^|\/)your_activity_off_meta_technologies\.json$/)) {
    for (const item of entries(root)) {
      const source = fixText(item.title);
      if (!source) continue;
      const events = labels(item).find((entry) => entry.label === "Events");
      const list = events && Array.isArray(events.vec) ? events.vec.filter(isObject) : [];
      for (const event of list) {
        const fields = Array.isArray(event.dict) ? event.dict.filter(isObject) : [];
        const at = toMs(fields.find((entry) => entry.label === "Received on")?.timestamp_value);
        const kind = fixText(fields.find((entry) => entry.label === "Event")?.value) ?? "";
        if (at !== null) out.push({ at, source, event: kind });
      }
      if (list.length === 0) {
        const at = timeOf(item);
        if (at !== null) out.push({ at, source, event: "" });
      }
    }
  }
  return out.sort((a, b) => a.at - b.at);
}

function vecValues(root: Json, name: string): string[] {
  const out: string[] = [];
  const items = Array.isArray(root) ? root.filter(isObject) : isObject(root) ? [root] : [];
  for (const item of items) {
    for (const entry of labels(item)) {
      if (entry.label === name && typeof entry.value === "string") out.push(fixText(entry.value) ?? "");
      if (entry.label === name && Array.isArray(entry.vec)) for (const value of entry.vec) if (isObject(value)) out.push(fixText(value.value) ?? "");
    }
  }
  return out.filter(Boolean);
}

const SAFE_LABEL = /\b(travel\w*|shoppers?|early adopters?|gamers?|foodies?|music|sports?|fitness|outdoors?|movies?|films?|fashion|beauty|pets?|books?|readers?|art|photograph\w*|coffee|commuters?|night owls?)\b/i;
const PRIVATE_LABEL = /income|relationship|single|married|engaged|education|degree|college|religio|politic|ethnic|health|pregnan|lgbt|zip/i;

function readThinks(files: Files): Thinks {
  const interests = filesLike(files, /(^|\/)ai\/interest_categories\.json$/)
    .flatMap((root) => vecValues(root, "Interest"))
    .map((line) => line.replace(/^the user might be interested in\s*/i, "").replace(/\.$/, "").trim())
    .filter(Boolean);
  const places = filesLike(files, /(^|\/)locations_of_interest\.json$/)
    .flatMap((root) => vecValues(root, "Locations of interest"))
    .filter((place) => place.includes(","));
  const labelsFound = filesLike(files, /(^|\/)other_categories_used_to_reach_you\.json$/)
    .flatMap((root) => vecValues(root, "Name"))
    .filter((name) => SAFE_LABEL.test(name) && !PRIVATE_LABEL.test(name));
  return { interests: Array.from(new Set(interests)), places: Array.from(new Set(places)), labels: Array.from(new Set(labelsFound)) };
}

const SEEN_FILES: [RegExp, SeenKind][] = [
  [/(^|\/)story_interactions\/stories_viewed\.json$/, "story"],
  [/(^|\/)ads_and_topics\/videos_watched\.json$/, "reel"],
  [/(^|\/)ads_and_topics\/posts_viewed\.json$/, "post"],
  [/(^|\/)ads_and_topics\/ads_viewed\.json$/, "ad"],
  [/(^|\/)link_history\/link_history\.json$/, "link"],
  [/(^|\/)likes\/liked_comments\.json$/, "tap"],
  [/(^|\/)story_interactions\/(emoji_story_reactions|polls)\.json$/, "tap"],
];

function readSeen(files: Files): Seen[] {
  const out: Seen[] = [];
  for (const [pattern, kind] of SEEN_FILES) for (const item of dated(files, pattern)) out.push({ at: item.at, kind });
  return out.sort((a, b) => a.at - b.at);
}

export function readInstagramExport(files: Files): InstagramExport {
  if (files.size === 0) {
    throw new Error("We couldn't find Instagram's JSON files in this ZIP. Export again with Format set to JSON.");
  }
  const profile = readProfile(files);
  const likes: Like[] = [];
  for (const root of filesLike(files, /(^|\/)likes\/liked_posts\.json$/)) {
    for (const item of entries(root)) {
      const at = timeOf(item);
      if (at !== null) likes.push({ at, creator: creatorOf(item) });
    }
  }
  likes.sort((a, b) => a.at - b.at);
  const reactions: string[] = [];
  const data: InstagramExport = {
    username: profile.username,
    name: profile.name,
    likes,
    comments: dated(files, /(^|\/)comments\/(post_comments(_\d+)?|reels_comments)\.json$/, (item) => fixText(mapValue(item, "Comment")?.value)),
    storyLikes: dated(files, /(^|\/)story_(interactions|sticker_interactions)\/story_likes\.json$/),
    saves: dated(files, /(^|\/)saved\/saved_posts\.json$/),
    messages: readMessages(files, profile.name, reactions),
    following: dated(files, /(^|\/)followers_and_following\/following\.json$/),
    searches: dated(files, /(^|\/)recent_searches\/[^/]+\.json$/, (item) => fixText(mapValue(item, "Search")?.value) ?? fixText(firstListEntry(item)?.value) ?? fixText(label(item, "Search")?.value)),
    viewed: dated(files, /(^|\/)ads_and_topics\/(videos_watched|posts_viewed)\.json$/),
    seen: readSeen(files),
    snitches: readSnitches(files),
    thinks: readThinks(files),
    reactions,
  };
  const anything = data.likes.length + data.comments.length + data.messages.length + data.storyLikes.length + data.saves.length;
  if (anything === 0) {
    throw new Error("This file has no likes, comments or messages we can read. Export again with All available information, Format JSON.");
  }
  return data;
}
