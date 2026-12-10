import { emojiIn, type Dated, type DirectMessage, type Drama, type Snitch, type TikTokExport, type Watch } from "./tiktok";

const GAP_LIMIT_MS = 5 * 60 * 1000;
const LAST_VIDEO_MS = 15 * 1000;

export type Session = { start: number; end: number; videos: number; ms: number };
export type TopVideo = { videoId: string; link: string; views: number; liked: boolean; favorited: boolean; firstAt: number; lastAt: number };
export type MonthDetail = { minutes: number; videos: number; topDay: number | null; topDayMinutes: number };
export type CountedTerm = { term: string; count: number };

export type Persona = { name: string; line: string };
export type Snitches = { reports: number; sources: number; purchases: number; top: CountedTerm[] };
export type Signature = { emoji: string; count: number; total: number; runnersUp: CountedTerm[] };
export type Person = { name: string; messages: number; share: number; days: number; streak: number; runnerUp: string | null };

export type WrappedStats = {
  username: string | null;
  year: number;
  coverageStart: number;
  coverageEnd: number;
  fullYear: boolean;
  videos: number;
  minutes: number;
  days: number;
  activeDays: number;
  videosPerActiveDay: number;
  sessions: number;
  averageSessionMinutes: number;
  longest: Session | null;
  biggestDay: { day: number; minutes: number; videos: number } | null;
  byHour: number[];
  byWeekday: number[];
  byMonth: number[];
  months: MonthDetail[];
  peakHour: number;
  topWeekday: number;
  lateNights: number;
  likes: number;
  favorites: number;
  comments: number;
  shares: number;
  searches: number;
  topSearches: CountedTerm[];
  topVideos: TopVideo[];
  persona: Persona;
  minutesPerDay: number;
  outscrolled: number;
  thumbMetres: number;
  latestNight: number | null;
  couldHave: { amount: string; what: string }[];
  snitches: Snitches | null;
  dramas: Drama[];
  signature: Signature | null;
  person: Person | null;
};

const PRIVATE_SOURCE = /therap|health|clinic|medic|pharm|\brx\b|dental|rehab|fertil|pregnan|dating|tinder|hinge|bumble|grindr|bank|loan|credit|kikoff|debt|insur|\blaw\b|llp|attorney|legal|lawyer|bail|casino|\bbet\b|betting|gambl|vape|cannabis|dispensar/i;

function tidySource(raw: string): string | null {
  let name = raw.replace(/^www\./i, "").replace(/^(US|UK|CA)\s+/, "");
  name = name.split(/\s[-|–]\s/)[0];
  name = name.replace(/\b(ads?|ad account|paid media|performance|pixel|main bm|bm|marketing|media buying)\b.*$/i, "");
  name = name.replace(/[,.]?\s*\b(inc|llc|ltd|limited|pty|co|corp|gmbh|s\.?a)\b\.?/gi, "");
  name = name.replace(/\.(com|co|io|app|net|org)\b.*$/i, "").replace(/[\d_]+$/g, "").replace(/[\s,.]+$/g, "").trim();
  if (name.length < 2 || PRIVATE_SOURCE.test(raw)) return null;
  if (/^[a-z]/.test(name) && !/\s/.test(name)) name = name[0].toUpperCase() + name.slice(1);
  return name;
}

function countSnitches(list: Snitch[]): Snitches | null {
  if (list.length === 0) return null;
  const counts = new Map<string, { name: string; count: number }>();
  let purchases = 0;
  for (const item of list) {
    if (/purchase/i.test(item.event)) purchases += 1;
    const name = tidySource(item.source);
    if (!name) continue;
    const key = name.split(/\s+/)[0].toLowerCase();
    const entry = counts.get(key) ?? { name, count: 0 };
    entry.count += 1;
    counts.set(key, entry);
  }
  const top = Array.from(counts.values()).sort((a, b) => b.count - a.count).slice(0, 5).map(({ name, count }) => ({ term: name, count }));
  if (top.length === 0) return null;
  return { reports: list.length, sources: new Set(list.map((item) => item.source)).size, purchases, top };
}

const SKIN_TONE = new RegExp("\\p{Emoji_Modifier}", "gu");

function signatureOf(emoji: string[]): Signature | null {
  if (emoji.length < 5) return null;
  const counts = new Map<string, number>();
  for (const item of emoji) {
    const base = item.replace(SKIN_TONE, "").replace(/\uFE0F/g, "");
    counts.set(base, (counts.get(base) ?? 0) + 1);
  }
  const shown = (base: string) => (Array.from(base).length === 1 ? `${base}\uFE0F` : base);
  const ranked = Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([base, n]): [string, number] => [shown(base), n]);
  const [emojiTop, count] = ranked[0];
  if (count < 3) return null;
  return { emoji: emojiTop, count, total: emoji.length, runnersUp: ranked.slice(1, 4).map(([term, n]) => ({ term, count: n })) };
}

function personOf(messages: { at: number; with: string; group?: boolean }[]): Person | null {
  const byPerson = new Map<string, { count: number; days: Set<number> }>();
  for (const message of messages) {
    if (message.group) continue;
    const entry = byPerson.get(message.with) ?? { count: 0, days: new Set<number>() };
    entry.count += 1;
    entry.days.add(startOfLocalDay(message.at));
    byPerson.set(message.with, entry);
  }
  const ranked = Array.from(byPerson.entries()).sort((a, b) => b[1].count - a[1].count);
  if (ranked.length === 0 || ranked[0][1].count < 10) return null;
  const [name, top] = ranked[0];
  const days = Array.from(top.days).sort((a, b) => a - b);
  let streak = 1;
  let run = 1;
  for (let index = 1; index < days.length; index += 1) {
    run = Math.round((days[index] - days[index - 1]) / 86400000) === 1 ? run + 1 : 1;
    streak = Math.max(streak, run);
  }
  const total = ranked.reduce((sum, [, entry]) => sum + entry.count, 0);
  return { name: firstName(name), messages: top.count, share: Math.round((top.count / total) * 100), days: days.length, streak, runnerUp: ranked[1] ? firstName(ranked[1][0]) : null };
}

function firstName(name: string): string {
  return (name.trim().split(/\s+/)[0] ?? name).replace(/^@/, "");
}

function startOfLocalDay(at: number): number {
  const date = new Date(at);
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
}

function inRange(list: Dated[], from: number, to: number): Dated[] {
  return list.filter((item) => item.at >= from && item.at <= to);
}

function buildSessions(watches: Watch[]): Session[] {
  const sessions: Session[] = [];
  let current: Session | null = null;
  for (let index = 0; index < watches.length; index += 1) {
    const at = watches[index].at;
    const next = watches[index + 1]?.at;
    const gap = next === undefined ? Infinity : next - at;
    const counted = gap <= GAP_LIMIT_MS ? gap : LAST_VIDEO_MS;
    if (!current) current = { start: at, end: at, videos: 0, ms: 0 };
    current.videos += 1;
    current.ms += counted;
    current.end = at + counted;
    if (gap > GAP_LIMIT_MS) {
      sessions.push(current);
      current = null;
    }
  }
  if (current) sessions.push(current);
  return sessions;
}

function choosePersona(stats: { lateShare: number; averageSessionMinutes: number; sessionsPerDay: number; peakHour: number; minutesPerDay: number }): Persona {
  if (stats.minutesPerDay >= 180) return { name: "The Ultimate Doomscroller", line: "Three hours a day. The algorithm should be paying you." };
  if (stats.minutesPerDay >= 120 && stats.sessionsPerDay >= 8) return { name: "The Chronically Online", line: "If it happened on TikTok, you saw it first." };
  if (stats.lateShare >= 0.25) return { name: "The Night Owl", line: "Your best scrolling happened when everyone else was asleep." };
  if (stats.averageSessionMinutes >= 35) return { name: "The Deep Diver", line: "You don't dip in. You go all the way down." };
  if (stats.sessionsPerDay >= 12) return { name: "The Quick Checker", line: "Just a quick look. Again. And again." };
  if (stats.minutesPerDay < 20) return { name: "The Casual Dabbler", line: "In, out, back to your life. Respect." };
  if (stats.peakHour >= 6 && stats.peakHour <= 10) return { name: "The Early Scroller", line: "TikTok before coffee. Sometimes before your eyes opened." };
  if (stats.peakHour >= 11 && stats.peakHour <= 14) return { name: "The Lunch Break Lurker", line: "Your midday break had a For You page." };
  if (stats.minutesPerDay >= 90) return { name: "The Regular", line: "TikTok wasn't a break. It was part of the day." };
  return { name: "The Wind-Down Scroller", line: "Evenings were for the algorithm." };
}

const MEDIAN_MINUTES_A_DAY = 55;
const SPREAD = 0.85;

function normalCdf(z: number): number {
  const t = 1 / (1 + 0.3275911 * Math.abs(z) / Math.SQRT2);
  const erf = 1 - (((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t) * Math.exp(-(z * z) / 2);
  return z >= 0 ? (1 + erf) / 2 : (1 - erf) / 2;
}

function outscrolledPercent(minutesPerDay: number): number {
  if (minutesPerDay <= 0) return 1;
  const share = normalCdf(Math.log(minutesPerDay / MEDIAN_MINUTES_A_DAY) / SPREAD) * 100;
  return Math.max(1, Math.min(99, Math.round(share)));
}

const SWIPE_METRES = 0.09;

function couldHave(minutes: number): { amount: string; what: string }[] {
  const hours = minutes / 60;
  const round = (value: number) => Math.max(1, Math.round(value)).toLocaleString("en-US");
  return [
    { amount: `${round(hours / 6)}`, what: "books read, at about six hours a book" },
    { amount: `${round((hours * 3) / 26.2)}`, what: "marathons walked, at a steady walking pace" },
    { amount: `${round(hours / 2)}`, what: "films watched with friends" },
    { amount: `${round((minutes / 15) * 3)}`, what: "new Spanish words, at three every 15 minutes" },
    { amount: `${round(hours / 1.5)}`, what: "gym sessions" },
  ];
}

export function computeStats(data: TikTokExport, now = Date.now()): WrappedStats {
  const year = new Date(now).getFullYear();
  const yearStart = new Date(year, 0, 1).getTime();
  let from = yearStart;
  let watches = data.watches.filter((watch) => watch.at >= from && watch.at <= now);
  if (watches.length < 50) {
    from = now - 365 * 24 * 60 * 60 * 1000;
    watches = data.watches.filter((watch) => watch.at >= from && watch.at <= now);
  }
  if (watches.length === 0) watches = data.watches;

  const coverageStart = watches[0]?.at ?? from;
  const coverageEnd = watches[watches.length - 1]?.at ?? now;
  const fullYear = coverageStart - yearStart < 21 * 24 * 60 * 60 * 1000;

  const sessions = buildSessions(watches);
  const totalMs = sessions.reduce((sum, session) => sum + session.ms, 0);
  const minutes = Math.round(totalMs / 60000);

  const byHour = new Array<number>(24).fill(0);
  const byWeekday = new Array<number>(7).fill(0);
  const byMonth = new Array<number>(12).fill(0);
  const dayMinutes = new Map<number, { ms: number; videos: number }>();
  const lateNightDays = new Set<number>();

  for (let index = 0; index < watches.length; index += 1) {
    const at = watches[index].at;
    const next = watches[index + 1]?.at;
    const gap = next === undefined ? LAST_VIDEO_MS : next - at;
    const ms = gap <= GAP_LIMIT_MS ? gap : LAST_VIDEO_MS;
    const date = new Date(at);
    byHour[date.getHours()] += ms;
    byWeekday[date.getDay()] += ms;
    byMonth[date.getMonth()] += ms;
    const day = startOfLocalDay(at);
    const entry = dayMinutes.get(day) ?? { ms: 0, videos: 0 };
    entry.ms += ms;
    entry.videos += 1;
    dayMinutes.set(day, entry);
    if (date.getHours() < 4) lateNightDays.add(day);
  }

  let latestNight: number | null = null;
  let latestMinute = -1;
  for (const watch of watches) {
    const date = new Date(watch.at);
    const minute = date.getHours() * 60 + date.getMinutes();
    if (date.getHours() < 5 && minute > latestMinute) {
      latestMinute = minute;
      latestNight = watch.at;
    }
  }

  const peakHour = byHour.indexOf(Math.max(...byHour));
  const topWeekday = byWeekday.indexOf(Math.max(...byWeekday));
  const longest = sessions.reduce<Session | null>((best, session) => (!best || session.ms > best.ms ? session : best), null);
  let biggestDay: WrappedStats["biggestDay"] = null;
  for (const [day, entry] of Array.from(dayMinutes.entries())) {
    if (!biggestDay || entry.ms / 60000 > biggestDay.minutes) biggestDay = { day, minutes: Math.round(entry.ms / 60000), videos: entry.videos };
  }

  const months: MonthDetail[] = Array.from({ length: 12 }, () => ({ minutes: 0, videos: 0, topDay: null, topDayMinutes: 0 }));
  for (const [day, entry] of Array.from(dayMinutes.entries())) {
    const month = months[new Date(day).getMonth()];
    const dayMinutesRounded = Math.round(entry.ms / 60000);
    month.videos += entry.videos;
    if (dayMinutesRounded > month.topDayMinutes) {
      month.topDay = day;
      month.topDayMinutes = dayMinutesRounded;
    }
  }
  byMonth.forEach((ms, index) => {
    months[index].minutes = Math.round(ms / 60000);
  });

  const days = Math.max(1, Math.round((now - Math.max(from, coverageStart)) / 86400000));
  const activeDays = dayMinutes.size;
  const lateMs = byHour.slice(0, 4).reduce((sum, value) => sum + value, 0);

  const likes = inRange(data.likes, from, now);
  const favorites = inRange(data.favorites, from, now);
  const searches = inRange(data.searches, from, now);

  const searchCounts = new Map<string, number>();
  for (const search of searches) {
    const term = search.text?.trim().toLowerCase();
    if (term) searchCounts.set(term, (searchCounts.get(term) ?? 0) + 1);
  }
  const topSearches = Array.from(searchCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([term, count]) => ({ term, count }));

  const likedIds = new Set(likes.map((like) => (like.link ? /(\d{15,25})/.exec(like.link)?.[1] : undefined)).filter(Boolean));
  const favoriteIds = new Set(favorites.map((item) => (item.link ? /(\d{15,25})/.exec(item.link)?.[1] : undefined)).filter(Boolean));
  const views = new Map<string, TopVideo>();
  for (const watch of watches) {
    if (!watch.videoId) continue;
    const entry = views.get(watch.videoId) ?? { videoId: watch.videoId, link: watch.link, views: 0, liked: likedIds.has(watch.videoId), favorited: favoriteIds.has(watch.videoId), firstAt: watch.at, lastAt: watch.at };
    entry.views += 1;
    entry.firstAt = Math.min(entry.firstAt, watch.at);
    entry.lastAt = Math.max(entry.lastAt, watch.at);
    views.set(watch.videoId, entry);
  }
  const score = (video: TopVideo) => video.views * 10 + (video.favorited ? 6 : 0) + (video.liked ? 3 : 0);
  const topVideos = Array.from(views.values()).sort((a, b) => score(b) - score(a)).slice(0, 25);

  const averageSessionMinutes = sessions.length ? totalMs / sessions.length / 60000 : 0;
  const persona = choosePersona({
    lateShare: totalMs ? lateMs / totalMs : 0,
    averageSessionMinutes,
    sessionsPerDay: sessions.length / Math.max(1, activeDays),
    peakHour,
    minutesPerDay: minutes / days,
  });

  return {
    username: data.username,
    year,
    coverageStart,
    coverageEnd,
    fullYear,
    videos: watches.length,
    minutes,
    days,
    activeDays,
    videosPerActiveDay: Math.round(watches.length / Math.max(1, activeDays)),
    sessions: sessions.length,
    averageSessionMinutes: Math.round(averageSessionMinutes),
    longest,
    biggestDay,
    byHour: byHour.map((ms) => Math.round(ms / 60000)),
    byWeekday: byWeekday.map((ms) => Math.round(ms / 60000)),
    byMonth: byMonth.map((ms) => Math.round(ms / 60000)),
    months,
    peakHour,
    topWeekday,
    lateNights: lateNightDays.size,
    likes: likes.length,
    favorites: favorites.length,
    comments: inRange(data.comments, from, now).length,
    shares: inRange(data.shares, from, now).length,
    searches: searches.length,
    topSearches,
    topVideos,
    persona,
    minutesPerDay: Math.round(minutes / days),
    outscrolled: outscrolledPercent(minutes / days),
    thumbMetres: Math.round(watches.length * SWIPE_METRES),
    latestNight,
    couldHave: couldHave(minutes),
    snitches: countSnitches(data.snitches.filter((item) => item.at >= from && item.at <= now)),
    dramas: data.dramas.filter((drama) => drama.at === null || (drama.at >= from && drama.at <= now)),
    signature: signatureOf([
      ...inRange(data.comments, from, now).flatMap((comment) => emojiIn(comment.text ?? "")),
      ...data.messages.filter((message: DirectMessage) => message.fromMe && message.at >= from && message.at <= now).flatMap((message) => message.emoji),
    ]),
    person: personOf(data.messages.filter((message) => message.at >= from && message.at <= now)),
  };
}
