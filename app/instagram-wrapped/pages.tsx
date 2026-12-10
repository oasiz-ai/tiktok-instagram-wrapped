"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { FieldKind } from "./lib/backdrop";
import type { Session, WrappedStats } from "./lib/stats";
import type { TrackId } from "./lib/songs";
import { BadgerLogo, GROUND, In, MONTHS, MONTHS_LONG, WEEKDAYS, Warp, formatDay, formatDuration, hourLabel, nf, useAfterLeave, useBackdrop, useClock, useCountUp, useTapSteps, type Theme } from "./parts";
import { Climb, LANDMARKS } from "./landmarks";
import InstagramLogo from "./InstagramLogo";

const BADGER_URL = "https://links.gobadger.app?adj_t=27jlhvwd&adj_label=instagram_wrapped&adj_fallback=https%3A%2F%2Fgobadger.app&adj_redirect_macos=https%3A%2F%2Fgobadger.app";

type PageProps = {
  stats: WrappedStats;
  active: boolean;
  live: boolean;
  next: () => void;
  onShare: () => void;
  sharing: boolean;
};

type PageDef = {
  id: string;
  theme: Theme;
  field: FieldKind;
  calm?: boolean;
  warp?: boolean;
  timer: number;
  track?: TrackId;
  share?: boolean;
  tag?: string;
  skip?: (stats: WrappedStats) => boolean;
  render: (props: PageProps) => ReactNode;
};

export function PageShell({ def, active, children }: { def: PageDef; active: boolean; children: ReactNode }) {
  return (
    <>
      {def.warp && <Warp theme={def.theme} running={active} />}
      {children}
    </>
  );
}

const hours = (stats: WrappedStats) => Math.round(stats.minutes / 60);

function sinceLine(stats: WrappedStats): string | null {
  if (stats.fullYear) return null;
  return `Instagram's file goes back to ${formatDay(stats.coverageStart)}, so that's where we start.`;
}

function Hello({ stats }: PageProps) {
  return (
    <div className="tw-center">
      <In as="p" className="tw-eyebrow">{stats.username ? `Hey @${stats.username}` : "Hey you"}</In>
      <In as="h2" className="tw-display tw-big" d={150}>
        Your {stats.year} on Instagram is in.
      </In>
      <In as="p" kind="fade" className="tw-body" d={900}>
        Let&apos;s start with the big one.
      </In>
    </div>
  );
}

function Videos({ stats, active }: PageProps) {
  const value = useCountUp(stats.reelsSent, active, 2200);
  return (
    <div className="tw-center">
      <In as="p" className="tw-eyebrow">This year you sent</In>
      <p className="tw-stat" style={{ fontSize: stats.reelsSent > 99999 ? 76 : 92 }}>{nf.format(value)}</p>
      <In as="p" className="tw-display" d={1500}>reels to friends</In>
      <In as="p" kind="fade" className="tw-body" d={1900}>
        {stats.bestie ? (
          <>
            <b>{nf.format(stats.bestie.reels)}</b> of them went to <b>{stats.bestie.name}</b>.
          </>
        ) : (
          <>Your friends know exactly what you&apos;ve been watching.</>
        )}
      </In>
    </div>
  );
}

function Minutes({ stats, active }: PageProps) {
  const elapsed = useClock(active, 6200);
  const target = stats.minutes;
  const stage = elapsed < 1000 ? 0 : elapsed < 2000 ? 1 : elapsed < 3000 ? 2 : 3;
  const stageTargets = [Math.min(500, target * 0.05), Math.min(2000, target * 0.18), Math.min(10000, target * 0.6), target];
  const stageStarts = [0, 2000, 3000, 4000];
  const stageLengths = [1690, 700, 680, 2000];
  let value = 0;
  for (let index = 0; index < 4; index += 1) {
    const local = (elapsed - stageStarts[index]) / stageLengths[index];
    if (local <= 0) break;
    const from = index === 0 ? 0 : stageTargets[index - 1];
    const t = Math.min(1, local);
    value = from + (stageTargets[index] - from) * (1 - Math.pow(1 - t, 2));
  }
  const labels = ["minutes", "that's a lot of minutes", "still going", "minutes on Instagram"];
  const colours = ["#7fe9e6", "#bff9f7", "#ffb547", "#ff2f8a"];
  const days = Math.round((target / 60 / 24) * 10) / 10;
  return (
    <div className="tw-center">
      <p className="tw-stat" style={{ ["--tw-count-colour" as string]: colours[stage], fontSize: 96 }}>{nf.format(Math.round(value))}</p>
      <p className="tw-eyebrow" style={{ marginTop: 14, color: colours[stage], transition: "color 360ms linear" }}>{labels[stage]}</p>
      {elapsed > 5200 && (
        <p className="tw-body" style={{ animation: "tw-appear 750ms linear both" }}>
          That&apos;s about <b>{days} full days</b> of Instagram. {sinceLine(stats)}
          <span className="tw-small" style={{ display: "block", marginTop: 10 }}>
            {stats.window
              ? `An estimate. Instagram keeps no screen time, but for your last ${stats.window.days} days it logged the stories, reels and ads it showed you. We rebuilt your sessions from those (${stats.window.minutesPerDay} minutes a day) and carried that pace across your year, busier months higher.`
              : "An estimate: Instagram keeps no screen time, so we rebuilt your sessions from your likes, comments and messages. Scrolling without tapping leaves no trace, so the real number is higher."}
          </span>
        </p>
      )}
    </div>
  );
}

function Teaser({ line, light, body }: { line: string; light?: string; body?: string }) {
  return (
    <div className="tw-center">
      <In as="h2" className="tw-display tw-big">
        {line}
        {light && (
          <>
            <br />
            <span className="tw-light">{light}</span>
          </>
        )}
      </In>
      {body && (
        <In as="p" kind="fade" className="tw-body" d={900}>
          {body}
        </In>
      )}
    </div>
  );
}

function PeakHour({ stats, active }: PageProps) {
  const { time, meridiem } = hourLabel(stats.peakHour);
  const max = Math.max(1, ...stats.byHour);
  const [grown, setGrown] = useState(false);
  useEffect(() => {
    if (!active) return;
    const timer = window.setTimeout(() => setGrown(true), 900);
    return () => window.clearTimeout(timer);
  }, [active]);
  useAfterLeave(active, () => setGrown(false));
  return (
    <div className="tw-center">
      <In as="p" className="tw-eyebrow">Your peak hour</In>
      <In className="tw-clock" d={100}>
        {time}
        <small>{meridiem}</small>
      </In>
      <div className="tw-bars" aria-hidden="true">
        {stats.byHour.map((minutes, hour) => (
          <i key={hour} data-peak={hour === stats.peakHour} style={{ height: grown ? `${Math.max(3, (minutes / max) * 100)}%` : 0, transitionDelay: `${hour * 18}ms` }} />
        ))}
      </div>
      <div className="tw-bars-labels" aria-hidden="true">
        <span>12a</span>
        <span>6a</span>
        <span>12p</span>
        <span>6p</span>
        <span>12a</span>
      </div>
      <In as="p" kind="fade" className="tw-body" d={1600}>
        And <b>{WEEKDAYS[stats.topWeekday]}s</b> were your biggest day of the week.
      </In>
    </div>
  );
}

function mixLine(session: Session): string {
  const { mix } = session;
  const parts: [number, string, string][] = [
    [mix.stories, "story", "stories"],
    [mix.reels, "reel and post", "reels and posts"],
    [mix.ads, "ad", "ads"],
    [mix.likes, "like", "likes"],
    [mix.messages, "message", "messages"],
    [mix.comments, "comment", "comments"],
    [mix.links, "link opened", "links opened"],
  ];
  const shown = parts.filter(([count]) => count > 0).map(([count, one, many]) => `${nf.format(count)} ${count === 1 ? one : many}`);
  if (shown.length === 0) return "";
  return shown.length === 1 ? shown[0] : `${shown.slice(0, -1).join(", ")} and ${shown[shown.length - 1]}`;
}

const clockTime = (at: number) => new Date(at).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });

function Longest({ stats }: PageProps) {
  const session = stats.longest;
  if (!session) return null;
  const mix = mixLine(session);
  return (
    <div className="tw-center">
      <In as="p" className="tw-eyebrow">Your longest Instagram session</In>
      <In as="h2" className="tw-display tw-big" d={100}>
        {formatDuration(session.ms)}
      </In>
      <In as="p" kind="fade" className="tw-body" d={900}>
        On <b>{formatDay(session.start)}</b> you opened it at {clockTime(session.start)} and didn&apos;t put it down until {clockTime(session.start + session.ms)}.
        {mix && (
          <>
            {" "}
            In one go: <b>{mix}</b>.
          </>
        )}
      </In>
      <In as="p" kind="fade" className="tw-small" d={1500} style={{ marginTop: 14 }}>
        Rebuilt from the times in your file. Instagram doesn&apos;t log every view, so it could have been longer.
      </In>
    </div>
  );
}

function BiggestDay({ stats, active }: PageProps) {
  const big = stats.biggestDay;
  const [grown, setGrown] = useState(false);
  useEffect(() => {
    if (!active) return;
    const timer = window.setTimeout(() => setGrown(true), 700);
    return () => window.clearTimeout(timer);
  }, [active]);
  useAfterLeave(active, () => setGrown(false));
  if (!big) return null;
  const dayLength = 24 * 3600000;
  const at = (time: number) => Math.min(100, Math.max(0, ((time - big.day) / dayLength) * 100));
  const typical = stats.window;
  return (
    <div className="tw-center">
      <In as="p" className="tw-eyebrow">Your biggest day</In>
      <In as="h2" className="tw-display tw-big" d={100}>
        {formatDuration(big.ms)}
      </In>
      <In as="p" kind="fade" className="tw-body" d={500}>
        <b>{formatDay(big.day)}</b>, across <b>{big.sessions.length}</b> session{big.sessions.length === 1 ? "" : "s"}.
      </In>
      <div className="tw-dayline" aria-hidden="true">
        {big.sessions.map((session, index) => (
          <i
            key={session.start}
            style={{ left: `${at(session.start)}%`, width: grown ? `max(3px, ${at(session.end) - at(session.start)}%)` : 0, transitionDelay: `${index * 90}ms` }}
          />
        ))}
      </div>
      <div className="tw-bars-labels" aria-hidden="true">
        <span>12a</span>
        <span>6a</span>
        <span>12p</span>
        <span>6p</span>
        <span>12a</span>
      </div>
      {typical && typical.sessionsPerDay >= 1 && (
        <In as="p" kind="fade" className="tw-body" d={1500}>
          On a normal day lately you opened it about <b>{nf.format(Math.round(typical.sessionsPerDay))} times</b>, for <b>{typical.averageSessionMinutes} minutes</b> each.
        </In>
      )}
    </div>
  );
}

function LateNights({ stats, active }: PageProps) {
  const value = useCountUp(stats.lateNights, active, 1950);
  return (
    <div className="tw-center">
      <p className="tw-hero">{value}</p>
      <In as="p" className="tw-display" d={1400}>nights</In>
      <In as="p" kind="fade" className="tw-body" d={1700}>
        you were still on Instagram after midnight.
      </In>
    </div>
  );
}

function formatDistance(metres: number): { value: string; unit: string } {
  if (metres >= 1000) return { value: (metres / 1000).toFixed(metres >= 100000 ? 0 : 1), unit: "km" };
  return { value: nf.format(metres), unit: "metres" };
}

const climbCount = (times: number) => (times >= 1 ? `${times >= 10 ? Math.floor(times) : Math.floor(times * 10) / 10}×` : `${Math.round(times * 100)}%`);

function Thumb({ stats, active }: PageProps) {
  const metres = stats.thumbMetres;
  const climbs = useMemo(() => {
    const whole = LANDMARKS.filter((landmark) => metres >= landmark.metres);
    const next = LANDMARKS.find((landmark) => metres < landmark.metres);
    return next ? [...whole, next] : whole;
  }, [metres]);
  const [at, setAt] = useState(-1);
  useAfterLeave(active, () => setAt(-1));
  useTapSteps(active, (dir) => {
    const next = at + dir;
    if (next < -1 || next > climbs.length - 1) return false;
    setAt(next);
    return true;
  });
  const distance = formatDistance(metres);
  const landmark = at >= 0 ? climbs[at] : undefined;
  const times = landmark ? metres / landmark.metres : 0;
  return (
    <div className="tw-thumb">
      {!landmark ? (
        <div className="tw-center">
          <In as="p" className="tw-eyebrow">Your thumb swiped</In>
          <In className="tw-clock" d={120}>
            {distance.value}
            <small>{distance.unit}</small>
          </In>
          <In as="p" kind="fade" className="tw-body" d={900}>
            One swipe for every reel, at your pace. How high is that?
          </In>
          <In as="p" kind="fade" className="tw-tap" d={1400}>
            Tap to climb
          </In>
        </div>
      ) : (
        <div className="tw-climb" key={landmark.name}>
          <div className="tw-climb-head">
            <p className="tw-eyebrow">{times >= 1 ? "Your thumb climbed" : "And it got"}</p>
            <p className="tw-climb-count">{climbCount(times)}</p>
            <p className="tw-display">{times >= 1 ? (Math.floor(times) === 1 && times < 1.1 ? landmark.name : landmark.plural) : `of the way up ${landmark.name}`}</p>
            <p className="tw-small" style={{ marginTop: 8 }}>
              {landmark.name}: {nf.format(landmark.metres)} m
            </p>
          </div>
          <div className="tw-climb-scene">
            <Climb landmark={landmark} reach={Math.min(1, times)} />
          </div>
          <p className="tw-tap tw-climb-tap">{at < climbs.length - 1 ? "Tap for the next one" : "Tap to keep going"}</p>
        </div>
      )}
    </div>
  );
}

function Outscrolled({ stats, active }: PageProps) {
  const value = useCountUp(stats.outscrolled, active, 1800);
  const top = Math.max(1, 100 - stats.outscrolled);
  return (
    <div className="tw-center">
      <In as="p" className="tw-eyebrow">You outscrolled</In>
      <p className="tw-hero">
        {value}
        <span className="tw-hero-unit">%</span>
      </p>
      <In as="p" className="tw-display" d={1400}>of Instagrammers</In>
      <In as="p" kind="fade" className="tw-body" d={1800}>
        {stats.outscrolled >= 50 ? (
          <>
            That makes you a <b>top {top}% scroller</b>.
          </>
        ) : (
          <>Most people scroll more than you. Nice.</>
        )}
      </In>
    </div>
  );
}

function LatestNight({ stats }: PageProps) {
  if (stats.latestNight === null) return null;
  const date = new Date(stats.latestNight);
  const time = date.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
  const [clock, meridiem] = time.split(" ");
  return (
    <div className="tw-center">
      <In as="p" className="tw-eyebrow">Your latest night</In>
      <In className="tw-clock" d={100}>
        {clock}
        <small>{meridiem}</small>
      </In>
      <In as="p" kind="fade" className="tw-body" d={900}>
        On <b>{formatDay(stats.latestNight)}</b> you were still on Instagram at {time}.
      </In>
    </div>
  );
}

type Stuck = { image: string; x: number; y: number; width: number; lean: number };

const sticker = (name: string) => `/wrapped/stickers/${name}.webp`;
const HEART_STICKERS: Stuck[] = [
  { image: sticker("heart"), x: 250, y: 82, width: 116, lean: 14 },
  { image: sticker("heart-holo"), x: 22, y: 108, width: 90, lean: -16 },
  { image: sticker("hearts"), x: 226, y: -112, width: 132, lean: -8 },
  { image: sticker("heart"), x: 38, y: -130, width: 68, lean: 20 },
];
const COMMENT_STICKERS: Stuck[] = [
  { image: sticker("bubble"), x: 24, y: 76, width: 112, lean: -12 },
  { image: sticker("laugh"), x: 268, y: 98, width: 92, lean: 14 },
  { image: sticker("fire"), x: 36, y: -124, width: 78, lean: -10 },
  { image: sticker("skull"), x: 268, y: -114, width: 86, lean: 10 },
];

const PERSON_STICKERS: Stuck[] = [
  { image: sticker("hearts"), x: 276, y: 60, width: 96, lean: 12 },
  { image: sticker("bubble"), x: 20, y: -120, width: 96, lean: -10 },
];
const SNITCH_STICKERS: Stuck[] = [
  { image: sticker("snitch-rat"), x: 298, y: 46, width: 84, lean: 10 },
  { image: sticker("snitch-eye"), x: 8, y: 58, width: 78, lean: -14 },
];
function Stickers({ set }: { set: Stuck[] }) {
  return (
    <div className="tw-stickers" aria-hidden="true">
      {set.map((item, index) => (
        <In key={`${item.image}-${index}`} kind="pop" d={500 + index * 160} className="tw-stuck" style={{ left: item.x, width: item.width, rotate: `${item.lean}deg`, ...(item.y >= 0 ? { top: item.y } : { bottom: -item.y }) }}>
          <img src={item.image} alt="" style={{ animationDelay: `${index * -900}ms` }} />
        </In>
      ))}
    </div>
  );
}

function Counted({ stats, active, kind }: PageProps & { kind: "comments" | "likes" }) {
  const target = kind === "comments" ? stats.comments : stats.likes;
  const value = useCountUp(target, active, 1900);
  return (
    <>
    <Stickers set={kind === "comments" ? COMMENT_STICKERS : HEART_STICKERS} />
    <div className="tw-center">
      <In as="h2" className="tw-display tw-big">
        {kind === "comments" ? `In ${stats.year}, you had things to say.` : `In ${stats.year}, you double-tapped`}
      </In>
      <p className="tw-stat" style={{ marginTop: 22, fontSize: 96 }}>{nf.format(value)}</p>
      <In as="p" className="tw-display" d={1500}>{kind === "comments" ? "comments and replies" : "times"}</In>
      {kind === "likes" && (
        <In as="p" kind="fade" className="tw-body" d={1900}>
          About <b>{nf.format(stats.likesPerDay)}</b> hearts a day.
        </In>
      )}
    </div>
    </>
  );
}

function Searches({ stats }: PageProps) {
  return (
    <div className="tw-center">
      <In as="h2" className="tw-display">
        <span className="tw-light">You searched </span>
        {nf.format(stats.searches)}
        <span className="tw-light"> times. Mostly for</span>
      </In>
      <ol className="tw-list">
        {stats.topSearches.map((search, index) => (
          <In as="li" key={search.term} d={200 + index * 100}>
            <span className="tw-rank">{index + 1}</span>
            <span className="tw-name">{search.term}</span>
            <span className="tw-count">{search.count}×</span>
          </In>
        ))}
      </ol>
    </div>
  );
}

function YourPerson({ stats, active }: PageProps) {
  const person = stats.person;
  const count = useCountUp(person?.messages ?? 0, active, 1700);
  if (!person) return null;
  return (
    <>
      <Stickers set={PERSON_STICKERS} />
      <div className="tw-center">
        <In as="p" kind="fade" className="tw-kicker">Your person</In>
        <In as="h2" className="tw-display tw-huge tw-person" d={300} style={{ fontSize: `${Math.max(30, Math.min(56, 400 / Math.max(...person.name.split(" ").map((word) => word.length))))}px` }}>{person.name}</In>
        <p className="tw-stat" style={{ marginTop: 14, fontSize: 72 }}>{nf.format(count)}</p>
        <In as="p" className="tw-display" d={1400}>messages back and forth</In>
        <In as="p" kind="fade" className="tw-body" d={1900}>
          You talked on <b>{nf.format(person.days)}</b> different days{person.streak >= 3 ? <>, <b>{person.streak} in a row</b> at your best</> : null}.
          {person.runnerUp ? <> {person.runnerUp} wasn&apos;t even close.</> : null}
        </In>
      </div>
    </>
  );
}

function SignatureEmoji({ stats, active }: PageProps) {
  const signature = stats.signature;
  const count = useCountUp(signature?.count ?? 0, active, 1500);
  if (!signature) return null;
  return (
    <div className="tw-center">
      <In as="p" kind="fade" className="tw-kicker">Your signature</In>
      <In kind="pop" className="tw-emoji-big" d={250}>
        <span>{signature.emoji}</span>
      </In>
      <In as="h2" className="tw-display" d={900}>
        <span className="tw-light">You sent it </span>
        {nf.format(count)}
        <span className="tw-light"> times.</span>
      </In>
      {signature.runnersUp.length > 0 && (
        <In as="p" kind="fade" className="tw-emoji-row" d={1600}>
          {signature.runnersUp.map((item) => (
            <span key={item.term}>
              {item.term}
              <small>{item.count}</small>
            </span>
          ))}
        </In>
      )}
    </div>
  );
}

function Snitched({ stats, platform = "Instagram" }: PageProps & { platform?: string }) {
  const snitches = stats.snitches;
  if (!snitches) return null;
  return (
    <>
      <Stickers set={SNITCH_STICKERS} />
      <div className="tw-center">
        <In as="h2" className="tw-display tw-big">Who snitched on you?</In>
        <In as="p" kind="fade" className="tw-body" d={500}>
          <b>{nf.format(snitches.sources)}</b> apps and sites told {platform} what you did{snitches.purchases > 0 ? <>, including <b>{nf.format(snitches.purchases)}</b> things you bought</> : null}.
        </In>
        <ol className="tw-list tw-list-tight">
          {snitches.top.map((source, index) => (
            <In as="li" key={source.term} d={900 + index * 140}>
              <span className="tw-rank">{index + 1}</span>
              <span className="tw-name">{source.term}</span>
              <span className="tw-count">{nf.format(source.count)}×</span>
            </In>
          ))}
        </ol>
      </div>
    </>
  );
}

const capital = (text: string) => (text ? text[0].toUpperCase() + text.slice(1) : text);

function InstagramThinks({ stats }: PageProps) {
  const thinks = stats.thinks;
  if (!thinks) return null;
  const place = thinks.places[0];
  const labels = thinks.labels
    .map((label) => label.toLowerCase())
    .filter((label, index, all) => !all.slice(0, index).some((earlier) => label.includes(earlier.split(" ").pop() ?? earlier)))
    .slice(0, 2);
  return (
    <>
      <Stickers set={SNITCH_STICKERS.slice(1)} />
      <div className="tw-center">
        <In as="h2" className="tw-display tw-big">Instagram thinks you&apos;re into</In>
        <ul className="tw-dramas tw-thinks">
          {thinks.interests.slice(0, 3).map((line, index) => (
            <In as="li" kind="pop" key={line} d={600 + index * 260} style={{ rotate: `${index % 2 ? 2 : -2}deg` }}>
              {capital(line)}
            </In>
          ))}
        </ul>
        {(place || labels.length > 0) && (
          <In as="p" kind="fade" className="tw-body" d={1600}>
            {place ? <>It thinks you hang around <b>{place}</b>. </> : null}
            {labels.length > 0 ? <>Advertisers know you as <b>{labels.join(" and ")}</b>.</> : null}
          </In>
        )}
      </div>
    </>
  );
}

function PersonaGlyph({ name }: { name: string }) {
  const common = { fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  if (/Reel Dealer/.test(name))
    return (
      <svg viewBox="0 0 24 24" {...common}>
        <path d="M21.5 3L10 14.5M21.5 3l-7 18-4.5-6.5L3.5 10z" fill="currentColor" fillOpacity="0.35" />
      </svg>
    );
  if (/Double-Tapper/.test(name))
    return (
      <svg viewBox="0 0 24 24" {...common}>
        <path d="M12 20.5s-8-4.7-8-10.6A4.4 4.4 0 0 1 12 7.2a4.4 4.4 0 0 1 8 2.7c0 5.9-8 10.6-8 10.6z" fill="currentColor" stroke="none" />
      </svg>
    );
  if (/Commentator/.test(name))
    return (
      <svg viewBox="0 0 24 24" {...common}>
        <path d="M4 5.5h16v10H10l-4.5 4v-4H4z" fill="currentColor" stroke="none" />
      </svg>
    );
  if (/Lurker/.test(name) && !/Lunch/.test(name))
    return (
      <svg viewBox="0 0 24 24" {...common}>
        <path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z" />
        <circle cx="12" cy="12" r="3" fill="currentColor" stroke="none" />
      </svg>
    );
  if (/Night Owl/.test(name))
    return (
      <svg viewBox="0 0 24 24" {...common}>
        <path d="M19 14.5A7.5 7.5 0 1 1 9.5 5a6 6 0 0 0 9.5 9.5z" fill="currentColor" stroke="none" />
        <path d="M17 3.5v3M15.5 5h3M21 8.5v2M20 9.5h2" />
      </svg>
    );
  if (/Deep Diver/.test(name))
    return (
      <svg viewBox="0 0 24 24" {...common}>
        <path d="M2 6c2.5 0 2.5-1.6 5-1.6S9.5 6 12 6s2.5-1.6 5-1.6S19.5 6 22 6" />
        <path d="M5 11c2.3 0 2.3-1.4 4.6-1.4S12 11 14.3 11s2.3-1.4 4.7-1.4" opacity="0.7" />
        <path d="M12 13v8M8.5 17.5L12 21l3.5-3.5" />
      </svg>
    );
  if (/Quick Checker/.test(name))
    return (
      <svg viewBox="0 0 24 24" {...common}>
        <path d="M13.5 2L5 13.5h6.5L10.5 22 19 10.5h-6.5z" fill="currentColor" stroke="none" />
      </svg>
    );
  if (/Early Scroller/.test(name))
    return (
      <svg viewBox="0 0 24 24" {...common}>
        <path d="M6 17a6 6 0 0 1 12 0" fill="currentColor" stroke="none" />
        <path d="M2 17h20M12 5v3M4.6 9.6l2 2M19.4 9.6l-2 2M5 21h14" />
      </svg>
    );
  if (/Lunch Break/.test(name))
    return (
      <svg viewBox="0 0 24 24" {...common}>
        <circle cx="12" cy="12" r="4.5" fill="currentColor" stroke="none" />
        <path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8" />
      </svg>
    );
  if (/Regular/.test(name))
    return (
      <svg viewBox="0 0 24 24" {...common}>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 6.5V12l3.8 2.4" />
      </svg>
    );
  return (
    <svg viewBox="0 0 24 24" {...common}>
      <path d="M6 13a6 6 0 0 1 12 0" fill="currentColor" stroke="none" />
      <path d="M2 13h20M7 17h10M10 21h4M12 2v4M9.5 4.5L12 7l2.5-2.5" />
    </svg>
  );
}

function ScrollerCard({ stats, active }: PageProps) {
  const [open, setOpen] = useState(false);
  const pointer = useRef<{ x: number; y: number } | null>(null);
  const tilt = useRef<HTMLDivElement>(null);
  useAfterLeave(active, () => setOpen(false));
  useTapSteps(active, (dir) => {
    if (dir !== 1 || open) return false;
    setOpen(true);
    return true;
  });
  useEffect(() => {
    const card = tilt.current;
    if (!open || !active || !card) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0;
    let x = 0;
    let y = 0;
    const began = performance.now();
    const tick = (now: number) => {
      const t = (now - began) / 1000;
      const settle = Math.min(1, t / 1.2);
      const wantX = pointer.current ? pointer.current.x : 0.24 * Math.sin(t * 0.9) * settle;
      const wantY = pointer.current ? pointer.current.y : 0.18 * Math.cos(t * 0.7) * settle;
      x += (wantX - x) * 0.12;
      y += (wantY - y) * 0.12;
      card.style.setProperty("--tx", x.toFixed(4));
      card.style.setProperty("--ty", y.toFixed(4));
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [open, active]);
  const { time, meridiem } = hourLabel(stats.peakHour);
  const short = stats.persona.name.replace(/^The /, "");
  const clamp = (value: number) => Math.max(-0.5, Math.min(0.5, value));
  return (
    <>
      <div
        className="tw-cardstage"
        onPointerMove={(event) => {
          if (!open || event.pointerType !== "mouse") return;
          const box = event.currentTarget.getBoundingClientRect();
          pointer.current = { x: clamp((event.clientX - box.left) / box.width - 0.5), y: clamp((event.clientY - box.top) / box.height - 0.5) };
        }}
        onPointerLeave={() => (pointer.current = null)}
      >
        <div className="tw-pcard" data-in={open} aria-hidden={!open}>
          <div className="tw-pcard-tilt" ref={tilt}>
          <div className="tw-pcard-inner">
            <div className="tw-pcard-top">
              <span>YOUR INSTAGRAM TYPE</span>
              <span>{stats.year}</span>
            </div>
            <div className="tw-pcard-art">
              <i className="tw-pcard-halo" />
              <span className="tw-pcard-glyph">
                <PersonaGlyph name={stats.persona.name} />
              </span>
            </div>
            <div className="tw-pcard-name">
              <small>THE</small>
              {short}
            </div>
            <p className="tw-pcard-line">{stats.persona.line}</p>
            <div className="tw-pcard-stats">
              <div>
                <span>LIKES</span>
                <b>{nf.format(stats.likes)}</b>
              </div>
              <div>
                <span>PEAK</span>
                <b>
                  {time.replace(":00", "")}
                  {meridiem.toLowerCase()}
                </b>
              </div>
              <div>
                <span>LATE NIGHTS</span>
                <b>{stats.lateNights}</b>
              </div>
            </div>
            <i className="tw-pcard-shine" />
          </div>
          </div>
        </div>
        <div className="tw-pack tw-pack-small" data-open={open}>
          <i className="tw-pack-strip" />
          <h3>
            Your
            <br />
            Instagram
            <br />
            type
          </h3>
          <span className="tw-pack-vertical">
            <InstagramLogo size={24} mono="#111" /> {stats.year} WRAPPED
          </span>
          <span className="tw-pack-foot">
            <span>CARD PACK</span>
            <span>#6</span>
          </span>
        </div>
      </div>
      <div className="tw-pack-hint">{!open && <p className="tw-small" style={{ color: "#fff" }}>Tap to open</p>}</div>
    </>
  );
}

function OneMore() {
  return (
    <div className="tw-center">
      <In as="h2" className="tw-display tw-big">Oh, and one more thing</In>
      <In as="p" kind="fade" className="tw-body" d={1200}>
        We built you a time machine. Back to January.
      </In>
    </div>
  );
}

const MONTH_KEYS = ["#b45cf0", "#ffb547", "#ffd56b", "#ffd166", "#ff7a59", "#ff2f8a", "#ff6fd8", "#d9a6ff", "#ffb547", "#ffb0c0", "#ffd56b", "#ff2f8a"];
const MONTH_SECONDS = ["#ffb547", "#ff2f8a", "#5b5fe8", "#ff2f8a", "#b45cf0", "#ffd166", "#ffb547", "#ff7a59", "#ffd166", "#b45cf0", "#ff2f8a", "#ffb547"];

function blend(a: string, b: string, amount: number): string {
  const channel = (hex: string, at: number) => Number.parseInt(hex.slice(1 + at * 2, 3 + at * 2), 16);
  return `#${[0, 1, 2].map((at) => Math.round(channel(a, at) + (channel(b, at) - channel(a, at)) * amount).toString(16).padStart(2, "0")).join("")}`;
}

const MONTH_RAMPS = MONTH_KEYS.map((key, month) => {
  const second = MONTH_SECONDS[month];
  return [blend(GROUND, key, 0.3), blend(GROUND, key, 0.65), key, blend(key, second, 0.5), second, blend(second, "#ffffff", 0.45), blend(key, "#ffffff", 0.6), "#ffffff"];
});
const MONTH_STREAKS = MONTH_KEYS.map((key, month) => [key, MONTH_SECONDS[month], blend(key, "#ffffff", 0.55), "#ffffff"]);

function TimeMachine({ stats, active, live }: PageProps) {
  const last = new Date(stats.coverageEnd).getMonth();
  const first = stats.fullYear ? 0 : new Date(stats.coverageStart).getMonth();
  const months = useMemo(() => Array.from({ length: last - first + 1 }, (_, index) => first + index), [first, last]);
  const biggest = months.reduce((best, month) => (stats.byMonth[month] > stats.byMonth[best] ? month : best), months[0] ?? 0);
  const [month, setMonth] = useState(months[0] ?? 0);
  const [manual, setManual] = useState(false);
  const { boom } = useBackdrop();
  useAfterLeave(active, () => {
    setManual(false);
    setMonth(months[0] ?? 0);
  });
  useEffect(() => {
    if (!active || manual) return;
    let index = 0;
    const timer = window.setInterval(() => {
      index += 1;
      if (index >= months.length) {
        window.clearInterval(timer);
        setMonth(biggest);
        return;
      }
      setMonth(months[index]);
    }, 640);
    return () => window.clearInterval(timer);
  }, [active, manual, months, biggest]);
  const shown = useRef<number | null>(null);
  useEffect(() => {
    if (!active) {
      shown.current = null;
      return;
    }
    if (shown.current !== null && shown.current !== month) boom("tunnel", MONTH_RAMPS[month], true);
    shown.current = month;
  }, [active, month, boom]);
  const position = months.indexOf(month);
  const detail = stats.months[month];
  const monthLikes = detail.likes;
  const monthHours = detail.minutes >= 600 ? nf.format(Math.round(detail.minutes / 60)) : (Math.round(detail.minutes / 6) / 10).toLocaleString("en-US");
  return (
    <>
      <Warp theme="purple" running={live} colours={MONTH_STREAKS[month]} />
      <div className="tw-tm" style={{ ["--accent" as string]: MONTH_KEYS[month], ["--key2" as string]: MONTH_SECONDS[month] }}>
        <div className="tw-tm-head">
          <p className="tw-eyebrow">{month === biggest ? "Your biggest month" : "Back in"}</p>
          <p className="tw-tm-month" key={month}>{MONTHS_LONG[month]}</p>
        </div>
        <i className="tw-tm-boom" key={`b-${month}`} />
        <div className="tw-tm-portal" key={`p-${month}`}>
          <i className="tw-tm-flash" />
          <b>{monthHours}</b>
          <span>hours</span>
        </div>
        <p className="tw-body tw-tm-line" key={`l-${month}`}>
          {nf.format(monthLikes)} {monthLikes === 1 ? "like" : "likes"}, {nf.format(detail.reelsSent)} {detail.reelsSent === 1 ? "reel" : "reels"} sent.{" "}
          {detail.topDay !== null && (
            <>
              Busiest day: <b>{formatDay(detail.topDay)}</b>.
            </>
          )}
        </p>
        <div className="tw-chips" style={{ transform: `translateX(${-position * 68}px)` }} data-tw-own="">
          {months.map((value) => (
            <button
              key={value}
              type="button"
              className="tw-chip"
              data-on={value === month}
              onClick={() => {
                setManual(true);
                setMonth(value);
              }}
            >
              {MONTHS[value]}
            </button>
          ))}
        </div>
      </div>
    </>
  );
}

function CouldHave({ stats }: PageProps) {
  return (
    <div className="tw-center">
      <In as="h2" className="tw-display">
        <span className="tw-light">With {nf.format(hours(stats))} hours, you could have</span>
      </In>
      <ol className="tw-list">
        {stats.couldHave.map((item, index) => (
          <In as="li" key={item.what} d={300 + index * 120}>
            <span className="tw-rank">{index + 1}</span>
            <span className="tw-name">
              {item.amount} {item.what.split(",")[0]}
              {item.what.includes(",") && <small>{item.what.split(",").slice(1).join(",").trim()}</small>}
            </span>
            <span />
          </In>
        ))}
      </ol>
    </div>
  );
}

function Badger() {
  return (
    <div className="tw-center">
      <In kind="pop" className="tw-badger-bloom">
        <BadgerLogo size={84} />
      </In>
      <In as="h2" className="tw-display tw-big" d={350}>
        Spend 2027 on something you love.
      </In>
      <In as="p" kind="fade" className="tw-body" d={1000}>
        Badger is a personal agent for iPhone that gets you off the apps that eat your time and into something you actually want to do.
      </In>
      <In d={1400} style={{ marginTop: 26 }}>
        <a className="tw-pill" data-tone="key" href={BADGER_URL} target="_blank" rel="noreferrer">
          Get Badger, free
        </a>
      </In>
    </div>
  );
}

function Share({ stats, onShare, sharing }: PageProps) {
  const rows = [
    ["Minutes on Instagram", nf.format(stats.minutes)],
    ["Posts liked", nf.format(stats.likes)],
    ["Reels sent", nf.format(stats.reelsSent)],
    ["Outscrolled", `${stats.outscrolled}%`],
    ["Peak hour", hourText(stats.peakHour)],
    ["Late nights", String(stats.lateNights)],
  ];
  return (
    <div className="tw-center tw-share-page">
      <In kind="pop">
        <div className="tw-share-card">
          <div className="tw-share-art" aria-hidden="true" />
          <div className="tw-share-head">
            <b>instagram-wrapped.com</b>
            <span>
              {stats.username ? `@${stats.username}` : "My year"} · {stats.year}
            </span>
          </div>
          <p className="tw-share-type">
            <small>THE</small>
            {stats.persona.name.replace(/^The /, "")}
          </p>
          <div className="tw-share-body">
            {rows.map(([label, value]) => (
              <div key={label}>
                <span>{label}</span>
                <b>{value}</b>
              </div>
            ))}
          </div>
          <div className="tw-share-foot">
            <img src="/brand/badger-logo.png" alt="" width={20} height={20} />
            gobadger.app
          </div>
        </div>
      </In>
      <In d={500} className="tw-share-actions">
        <button
          type="button"
          className="tw-pill"
          data-tone="white"
          disabled={sharing}
          onClick={onShare}
        >
          {sharing ? "Making it..." : "Share"}
        </button>
        <a className="tw-pill" data-tone="key" href={BADGER_URL} target="_blank" rel="noreferrer">
          <img src="/brand/badger-logo.png" alt="" width={22} height={22} style={{ borderRadius: 6 }} />
          Get Badger
        </a>
      </In>
    </div>
  );
}

const hourText = (hour: number) => {
  const { time, meridiem } = hourLabel(hour);
  return `${time.replace(":00", "")} ${meridiem}`;
};

export const PAGES: PageDef[] = [
  { id: "hello", theme: "gold", field: "ripples", timer: 2.6, track: "ariana", render: (p) => <Hello {...p} /> },
  {
    id: "videos",
    theme: "gold",
    skip: (s) => s.reelsSent < 1,
    field: "waves",
    timer: 3.2,
    track: "ariana",
    share: true,
    render: (p) => <Videos {...p} />,
  },
  {
    id: "minutes",
    theme: "gold",
    field: "swirls",
    timer: 6.4,
    track: "ariana",
    share: true,
    render: (p) => <Minutes {...p} />,
  },
  {
    id: "thumb",
    theme: "purple",
    field: "ribbons",
    calm: true,
    timer: 3,
    track: "stateside",
    share: true,
    render: (p) => <Thumb {...p} />,
  },
  {
    id: "outscrolled",
    theme: "pink",
    field: "ripples",
    timer: 3.6,
    track: "saxophone",
    share: true,
    render: (p) => <Outscrolled {...p} />,
  },
  {
    id: "longest",
    theme: "pink",
    field: "waves",
    timer: 4.2,
    track: "saxophone",
    skip: (s) => !s.longest,
    share: true,
    render: (p) => <Longest {...p} />,
  },
  {
    id: "day",
    theme: "gold",
    field: "ribbons",
    calm: true,
    timer: 4.6,
    track: "saxophone",
    skip: (s) => !s.biggestDay,
    share: true,
    render: (p) => <BiggestDay {...p} />,
  },
  {
    id: "latest",
    theme: "purple",
    field: "swirls",
    timer: 3.6,
    track: "raindance",
    skip: (s) => s.latestNight === null,
    share: true,
    render: (p) => <LatestNight {...p} />,
  },
  {
    id: "late",
    theme: "pink",
    field: "ribbons",
    timer: 3.6,
    track: "raindance",
    skip: (s) => s.lateNights < 3,
    share: true,
    render: (p) => <LateNights {...p} />,
  },
  {
    id: "hour",
    theme: "gold",
    field: "waves",
    calm: true,
    timer: 4,
    track: "raindance",
    share: true,
    render: (p) => <PeakHour {...p} />,
  },
  {
    id: "comments",
    theme: "purple",
    field: "ripples",
    timer: 3.4,
    track: "purpleRain",
    skip: (s) => s.comments < 1,
    share: true,
    render: (p) => <Counted {...p} kind="comments" />,
  },
  {
    id: "likes",
    theme: "pink",
    field: "swirls",
    timer: 3.4,
    track: "purpleRain",
    skip: (s) => s.likes < 1,
    share: true,
    render: (p) => <Counted {...p} kind="likes" />,
  },
  {
    id: "search",
    theme: "gold",
    field: "ribbons",
    calm: true,
    timer: 4,
    track: "dancin",
    skip: (s) => s.topSearches.length < 3,
    share: true,
    render: (p) => <Searches {...p} />,
  },
  {
    id: "person",
    theme: "pink",
    field: "swirls",
    timer: 4.2,
    track: "dancin",
    skip: (s) => !s.person,
    share: true,
    render: (p) => <YourPerson {...p} />,
  },
  {
    id: "emoji",
    theme: "purple",
    field: "ripples",
    timer: 3.6,
    track: "dancin",
    skip: (s) => !s.signature,
    share: true,
    render: (p) => <SignatureEmoji {...p} />,
  },
  {
    id: "thinks",
    theme: "gold",
    field: "waves",
    calm: true,
    timer: 4.6,
    track: "dancin",
    skip: (s) => !s.thinks || s.thinks.interests.length === 0,
    share: true,
    render: (p) => <InstagramThinks {...p} />,
  },
  {
    id: "snitch",
    theme: "pink",
    field: "ribbons",
    calm: true,
    timer: 4.6,
    track: "dancin",
    skip: (s) => !s.snitches,
    share: true,
    render: (p) => <Snitched {...p} />,
  },
  {
    id: "card",
    theme: "pink",
    field: "waves",
    calm: true,
    timer: 2,
    track: "dancin",
    share: true,
    render: (p) => <ScrollerCard {...p} />,
  },
  { id: "onemore", theme: "purple", field: "tunnel", calm: true, warp: true, timer: 2.6, track: "outro", render: () => <OneMore /> },
  {
    id: "months",
    theme: "purple",
    field: "tunnel",
    calm: true,
    timer: 7,
    track: "outro",
    share: true,
    render: (p) => <TimeMachine {...p} />,
  },
  { id: "turn", theme: "gold", field: "ripples", timer: 3.2, track: "outro", render: ({ stats }) => <Teaser line={`${nf.format(hours(stats))} hours.`} light="What else could they have been?" /> },
  {
    id: "could",
    theme: "gold",
    field: "waves",
    calm: true,
    timer: 4.4,
    track: "outro",
    share: true,
    render: (p) => <CouldHave {...p} />,
  },
  { id: "badger", theme: "gold", field: "ripples", timer: 3, track: "outro", render: () => <Badger /> },
  { id: "share", theme: "pink", field: "swirls", calm: true, timer: 1, track: "outro", render: (p) => <Share {...p} /> },
];
