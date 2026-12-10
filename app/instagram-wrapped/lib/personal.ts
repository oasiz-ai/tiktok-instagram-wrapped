import type { Snitch } from "./instagram";

export type CountedTerm = { term: string; count: number };
export type Snitches = { reports: number; sources: number; purchases: number; top: CountedTerm[] };
export type Signature = { emoji: string; count: number; total: number; runnersUp: CountedTerm[] };
export type Person = { name: string; messages: number; share: number; days: number; streak: number; runnerUp: string | null };

function startOfLocalDay(at: number): number {
  const date = new Date(at);
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
}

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

export function countSnitches(list: Snitch[]): Snitches | null {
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

export function signatureOf(emoji: string[]): Signature | null {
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

export function personOf(messages: { at: number; with: string; group?: boolean }[]): Person | null {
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

