import { emojiIn, type InstagramExport, type SeenKind, type Thinks } from "./instagram";
import { countSnitches, personOf, signatureOf, type Person, type Signature, type Snitches } from "./personal";

const SESSION_GAP_MS = 10 * 60 * 1000;
const SESSION_TAIL_MS = 2 * 60 * 1000;
const SECONDS_PER_ITEM = 20;
const DAY_MS = 86400000;

type EventKind = SeenKind | "like" | "comment" | "storyLike" | "save" | "message";
type Event = { at: number; kind: EventKind };
export type Mix = { stories: number; reels: number; ads: number; likes: number; messages: number; comments: number; links: number; other: number };
export type Session = { start: number; end: number; actions: number; ms: number; mix: Mix };
export type DaySession = { start: number; end: number };
export type MonthDetail = { minutes: number; likes: number; reelsSent: number; actions: number; topDay: number | null; topDayActions: number };
export type CountedTerm = { term: string; count: number };
export type Persona = { name: string; line: string };

export type WrappedStats = {
  username: string | null;
  year: number;
  coverageStart: number;
  coverageEnd: number;
  fullYear: boolean;
  minutes: number;
  minutesFrom: "logged" | "activity";
  window: { start: number; end: number; days: number; minutesPerDay: number; sessionsPerDay: number; averageSessionMinutes: number } | null;
  sessions: number;
  biggestDay: { day: number; ms: number; sessions: DaySession[] } | null;
  days: number;
  activeDays: number;
  actions: number;
  likes: number;
  likesPerDay: number;
  comments: number;
  storyLikes: number;
  saves: number;
  messagesSent: number;
  reelsSent: number;
  bestie: { name: string; reels: number } | null;
  longest: Session | null;
  byHour: number[];
  byWeekday: number[];
  byMonth: number[];
  months: MonthDetail[];
  peakHour: number;
  topWeekday: number;
  lateNights: number;
  latestNight: number | null;
  followed: number;
  searches: number;
  topSearches: CountedTerm[];
  persona: Persona;
  minutesPerDay: number;
  outscrolled: number;
  reels: number;
  thumbMetres: number;
  couldHave: { amount: string; what: string }[];
  snitches: Snitches | null;
  signature: Signature | null;
  person: Person | null;
  thinks: Thinks | null;
};

function startOfLocalDay(at: number): number {
  const date = new Date(at);
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
}

const inRange = <T extends { at: number }>(list: T[], from: number, to: number) => list.filter((item) => item.at >= from && item.at <= to);

const emptyMix = (): Mix => ({ stories: 0, reels: 0, ads: 0, likes: 0, messages: 0, comments: 0, links: 0, other: 0 });

function addToMix(mix: Mix, kind: EventKind) {
  if (kind === "story") mix.stories += 1;
  else if (kind === "reel" || kind === "post") mix.reels += 1;
  else if (kind === "ad") mix.ads += 1;
  else if (kind === "like" || kind === "storyLike") mix.likes += 1;
  else if (kind === "message") mix.messages += 1;
  else if (kind === "comment") mix.comments += 1;
  else if (kind === "link") mix.links += 1;
  else mix.other += 1;
}

function buildSessions(events: Event[]): Session[] {
  const sessions: Session[] = [];
  let current: Session | null = null;
  for (const event of events) {
    if (!current || event.at - current.end > SESSION_GAP_MS) {
      if (current) sessions.push(current);
      current = { start: event.at, end: event.at, actions: 0, ms: 0, mix: emptyMix() };
    }
    current.end = event.at;
    current.actions += 1;
    addToMix(current.mix, event.kind);
  }
  if (current) sessions.push(current);
  for (const session of sessions) session.ms = session.end - session.start + SESSION_TAIL_MS;
  return sessions;
}

function loggedWindow(events: Event[], end: number): { start: number; end: number } | null {
  for (const kinds of [["reel", "post", "ad"], ["story"]]) {
    const times = events.filter((event) => kinds.includes(event.kind)).map((event) => event.at);
    if (times.length < 20) continue;
    const last = times[times.length - 1];
    const first = times.find((at) => at >= last - (kinds[0] === "story" ? 35 : 14) * DAY_MS) ?? last;
    if (end - first >= 2 * DAY_MS) return { start: startOfLocalDay(first), end };
  }
  return null;
}

function choosePersona(s: { minutesPerDay: number; likesPerDay: number; reelsPerDay: number; lateShare: number; commentsPerDay: number; activeShare: number; peakHour: number }): Persona {
  if (s.minutesPerDay >= 180) return { name: "The Ultimate Doomscroller", line: "Three hours a day. Instagram should be paying you." };
  if (s.reelsPerDay >= 4) return { name: "The Reel Dealer", line: "Your group chat isn't a chat. It's a reel distribution network." };
  if (s.minutesPerDay >= 120) return { name: "The Chronically Online", line: "If it happened on Instagram, you saw it first." };
  if (s.lateShare >= 0.22) return { name: "The Night Owl", line: "Your best scrolling happened when everyone else was asleep." };
  if (s.likesPerDay >= 25) return { name: "The Serial Double-Tapper", line: "If it moved, you liked it." };
  if (s.commentsPerDay >= 2) return { name: "The Commentator", line: "You don't just watch. You have notes." };
  if (s.likesPerDay < 1 && s.activeShare > 0.5) return { name: "The Silent Lurker", line: "Seen everything. Liked nothing. Respect." };
  if (s.minutesPerDay < 20) return { name: "The Casual Dabbler", line: "In, out, back to your life. Respect." };
  if (s.peakHour >= 6 && s.peakHour <= 10) return { name: "The Early Scroller", line: "Instagram before coffee. Sometimes before your eyes opened." };
  if (s.peakHour >= 11 && s.peakHour <= 14) return { name: "The Lunch Break Lurker", line: "Your midday break had an Explore page." };
  if (s.minutesPerDay >= 90) return { name: "The Regular", line: "Instagram wasn't a break. It was part of the day." };
  return { name: "The Wind-Down Scroller", line: "Evenings were for the algorithm." };
}

const MEDIAN_MINUTES_A_DAY = 33;
const SPREAD = 0.85;

function normalCdf(z: number): number {
  const t = 1 / (1 + (0.3275911 * Math.abs(z)) / Math.SQRT2);
  const erf = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-(z * z) / 2);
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

export function computeStats(data: InstagramExport, now = Date.now()): WrappedStats {
  const year = new Date(now).getFullYear();
  const yearStart = new Date(year, 0, 1).getTime();
  const mine = (from: number) => {
    const likes = inRange(data.likes, from, now);
    const comments = inRange(data.comments, from, now);
    const storyLikes = inRange(data.storyLikes, from, now);
    const saves = inRange(data.saves, from, now);
    const sent = inRange(data.messages, from, now).filter((message) => message.fromMe);
    return { likes, comments, storyLikes, saves, sent };
  };
  let from = yearStart;
  let picked = mine(from);
  const count = (p: typeof picked) => p.likes.length + p.comments.length + p.storyLikes.length + p.saves.length + p.sent.length;
  if (count(picked) < 50) {
    from = now - 365 * 86400000;
    picked = mine(from);
  }
  const { likes, comments, storyLikes, saves, sent } = picked;
  const actionEvents: Event[] = [
    ...likes.map((item) => ({ at: item.at, kind: "like" as const })),
    ...comments.map((item) => ({ at: item.at, kind: "comment" as const })),
    ...storyLikes.map((item) => ({ at: item.at, kind: "storyLike" as const })),
    ...saves.map((item) => ({ at: item.at, kind: "save" as const })),
    ...sent.map((item) => ({ at: item.at, kind: "message" as const })),
  ];
  const times = actionEvents.map((event) => event.at).sort((a, b) => a - b);
  const seenKeys = new Set<string>();
  const events: Event[] = [];
  for (const event of [...actionEvents, ...inRange(data.seen, from, now)]) {
    const key = `${event.kind}${Math.floor(event.at / 1000)}`;
    if (seenKeys.has(key)) continue;
    seenKeys.add(key);
    events.push(event);
  }
  events.sort((a, b) => a.at - b.at);

  const coverageStart = times[0] ?? events[0]?.at ?? from;
  const coverageEnd = Math.max(times[times.length - 1] ?? 0, events[events.length - 1]?.at ?? 0) || now;
  const fullYear = coverageStart - yearStart < 21 * DAY_MS;
  const days = Math.max(1, Math.round((now - Math.max(from, coverageStart)) / DAY_MS));

  const sessions = buildSessions(events);
  const measuredByDay = new Map<number, number>();
  const sessionsByDay = new Map<number, DaySession[]>();
  for (const session of sessions) {
    const day = startOfLocalDay(session.start);
    measuredByDay.set(day, (measuredByDay.get(day) ?? 0) + session.ms);
    sessionsByDay.set(day, [...(sessionsByDay.get(day) ?? []), { start: session.start, end: session.end + SESSION_TAIL_MS }]);
  }

  const actionsByMonth = new Array<number>(12).fill(0);
  for (const at of times) actionsByMonth[new Date(at).getMonth()] += 1;

  const loggedSpan = loggedWindow(events, coverageEnd);
  let window: WrappedStats["window"] = null;
  const minutesByDay = new Map<number, number>();
  const firstDay = startOfLocalDay(Math.max(from, coverageStart));
  const lastDay = startOfLocalDay(coverageEnd);
  if (loggedSpan) {
    const windowDays = Math.max(1, (loggedSpan.end - loggedSpan.start) / DAY_MS);
    const inWindow = sessions.filter((session) => session.start >= loggedSpan.start && session.start <= loggedSpan.end);
    const windowMs = inWindow.reduce((sum, session) => sum + session.ms, 0);
    const windowActions = times.filter((at) => at >= loggedSpan.start).length / windowDays;
    window = {
      start: loggedSpan.start,
      end: loggedSpan.end,
      days: Math.round(windowDays),
      minutesPerDay: Math.round(windowMs / 60000 / windowDays),
      sessionsPerDay: Math.round((inWindow.length / windowDays) * 10) / 10,
      averageSessionMinutes: inWindow.length ? Math.round(windowMs / 60000 / inWindow.length) : 0,
    };
    const daysInMonth = (day: number) => {
      const date = new Date(day);
      const monthStart = Math.max(firstDay, new Date(date.getFullYear(), date.getMonth(), 1).getTime());
      const monthEnd = Math.min(loggedSpan.start, new Date(date.getFullYear(), date.getMonth() + 1, 1).getTime());
      return Math.max(1, (monthEnd - monthStart) / DAY_MS);
    };
    for (let day = firstDay; day <= lastDay; day = startOfLocalDay(day + DAY_MS * 1.5)) {
      const measured = (measuredByDay.get(day) ?? 0) / 60000;
      if (day >= loggedSpan.start) {
        minutesByDay.set(day, measured);
        continue;
      }
      const monthRate = actionsByMonth[new Date(day).getMonth()] / daysInMonth(day);
      const nudge = windowActions > 0 ? Math.min(1.8, Math.max(0.5, Math.sqrt(monthRate / windowActions))) : 1;
      minutesByDay.set(day, Math.max(measured, (windowMs / 60000 / windowDays) * nudge));
    }
  } else {
    for (const [day, ms] of Array.from(measuredByDay.entries())) if (day >= firstDay) minutesByDay.set(day, ms / 60000);
  }
  const minutesFrom = window ? "logged" : "activity";
  const minutes = Math.round(Array.from(minutesByDay.values()).reduce((sum, value) => sum + value, 0));
  const estimateDays = Math.max(1, Math.round((lastDay - firstDay) / DAY_MS) + 1);
  const minutesPerDay = minutes / estimateDays;

  const byHour = new Array<number>(24).fill(0);
  const byWeekday = new Array<number>(7).fill(0);
  const byMonth = new Array<number>(12).fill(0);
  const perDay = new Map<number, number>();
  const hoursOn = new Set<number>();
  const lateNightDays = new Set<number>();
  let latestNight: number | null = null;
  let latestMinute = -1;
  for (const { at } of events) {
    const date = new Date(at);
    const day = startOfLocalDay(at);
    const hourKey = day + date.getHours();
    if (!hoursOn.has(hourKey)) {
      hoursOn.add(hourKey);
      byHour[date.getHours()] += 1;
      byWeekday[date.getDay()] += 1;
    }
    if (date.getHours() < 4) lateNightDays.add(day);
    const minute = date.getHours() * 60 + date.getMinutes();
    if (date.getHours() < 5 && minute > latestMinute) {
      latestMinute = minute;
      latestNight = at;
    }
  }
  for (const at of times) {
    const day = startOfLocalDay(at);
    perDay.set(day, (perDay.get(day) ?? 0) + 1);
  }

  const months: MonthDetail[] = Array.from({ length: 12 }, () => ({ minutes: 0, likes: 0, reelsSent: 0, actions: 0, topDay: null, topDayActions: 0 }));
  for (const [day, value] of Array.from(minutesByDay.entries())) months[new Date(day).getMonth()].minutes += value;
  for (const like of likes) months[new Date(like.at).getMonth()].likes += 1;
  for (const message of sent) if (message.isReel) months[new Date(message.at).getMonth()].reelsSent += 1;
  for (const [day, actions] of Array.from(perDay.entries())) {
    const month = months[new Date(day).getMonth()];
    month.actions += actions;
    if (actions > month.topDayActions) {
      month.topDay = day;
      month.topDayActions = actions;
    }
  }
  months.forEach((month, index) => {
    month.minutes = Math.round(month.minutes);
    byMonth[index] = month.minutes;
  });

  let biggestDay: WrappedStats["biggestDay"] = null;
  for (const [day, ms] of Array.from(measuredByDay.entries())) {
    if (day >= firstDay && (!biggestDay || ms > biggestDay.ms)) biggestDay = { day, ms, sessions: sessionsByDay.get(day) ?? [] };
  }
  if (biggestDay && biggestDay.ms < 20 * 60000) biggestDay = null;

  const reelsSentList = sent.filter((message) => message.isReel);
  const perFriend = new Map<string, number>();
  for (const message of reelsSentList) if (!message.group) perFriend.set(message.thread, (perFriend.get(message.thread) ?? 0) + 1);
  let bestie: WrappedStats["bestie"] = null;
  for (const [name, reels] of Array.from(perFriend.entries())) if (!bestie || reels > bestie.reels) bestie = { name, reels };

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

  const peakHour = byHour.indexOf(Math.max(...byHour));
  const topWeekday = byWeekday.indexOf(Math.max(...byWeekday));
  const longest = sessions.reduce<Session | null>((best, session) => (!best || session.ms > best.ms ? session : best), null);
  const activeDays = new Set(events.map((event) => startOfLocalDay(event.at))).size;
  const lateHours = byHour.slice(0, 4).reduce((sum, value) => sum + value, 0);
  const reels = Math.round((minutes * 60) / SECONDS_PER_ITEM);

  const persona = choosePersona({
    minutesPerDay,
    likesPerDay: likes.length / days,
    reelsPerDay: reelsSentList.length / days,
    lateShare: hoursOn.size ? lateHours / hoursOn.size : 0,
    commentsPerDay: comments.length / days,
    activeShare: activeDays / days,
    peakHour,
  });

  return {
    username: data.username,
    year,
    coverageStart,
    coverageEnd,
    fullYear,
    minutes,
    minutesFrom,
    window,
    sessions: sessions.length,
    biggestDay,
    days,
    activeDays,
    actions: times.length,
    likes: likes.length,
    likesPerDay: Math.round(likes.length / Math.max(1, activeDays)),
    comments: comments.length,
    storyLikes: storyLikes.length,
    saves: saves.length,
    messagesSent: sent.length,
    reelsSent: reelsSentList.length,
    bestie,
    longest: longest && longest.actions >= 3 ? longest : null,
    byHour,
    byWeekday,
    byMonth,
    months,
    peakHour,
    topWeekday,
    lateNights: lateNightDays.size,
    latestNight,
    followed: inRange(data.following, from, now).length,
    searches: searches.length,
    topSearches,
    persona,
    minutesPerDay: Math.round(minutesPerDay),
    outscrolled: outscrolledPercent(minutesPerDay),
    reels,
    thumbMetres: Math.round(reels * SWIPE_METRES),
    couldHave: couldHave(minutes),
    snitches: countSnitches(data.snitches.filter((item) => item.at >= from && item.at <= now)),
    signature: signatureOf([
      ...data.messages.filter((message) => message.fromMe && message.at >= from && message.at <= now).flatMap((message) => message.emoji),
      ...data.reactions,
      ...inRange(data.comments, from, now).flatMap((comment) => emojiIn(comment.text ?? null)),
    ]),
    person: personOf(data.messages.filter((message) => message.at >= from && message.at <= now).map((message) => ({ at: message.at, with: message.thread, group: message.group }))),
    thinks: data.thinks.interests.length + data.thinks.places.length + data.thinks.labels.length > 0 ? data.thinks : null,
  };
}
