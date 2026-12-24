// No export data, identifiers or URLs are accepted by the counters.
type Arm = "a" | "c";
type Phase = "ac";
type Placement = "story" | "share" | "landing";
type EventName = "seen" | "card" | "story_tap" | "card_tap" | "any_tap" | "preview" | "shared" | "save" | "copied" | "action" | "failed";
type Assignment = { phase: Phase; arm: Arm; slot: number; counted: EventName[] };
type Config = { phase: Phase; slot: number };

const KEY = "tw-invite-27-ac";
const LEGACY_KEY = "tw-invite-27";
const BASE = "https://links.gobadger.app?adj_t=27x29nzw&adj_label=tiktok_wrapped&adj_fallback=https%3A%2F%2Fgobadger.app&adj_redirect_macos=https%3A%2F%2Fgobadger.app";
const noReferrer = { mode: "same-origin", credentials: "omit", referrerPolicy: "no-referrer", cache: "no-store" } as const;

export function eligible(ua: string) {
  const match = /iPhone; CPU iPhone OS (\d+)[_.]/.exec(ua);
  return !!match && Number(match[1]) >= 18;
}

export function taggedLink(placement: Placement, audience: "demo" | "other" | "entry", test?: Assignment) {
  const campaign = test ? "tw27_" + test.phase : "tw27_other";
  const group = test ? "copy_" + test.arm : audience;
  return BASE + "&adj_campaign=" + campaign + "&adj_adgroup=" + group + "&adj_creative=" + placement;
}

export async function invitationConfig(): Promise<Config | null> {
  const privacy = navigator as Navigator & { globalPrivacyControl?: boolean };
  if (!eligible(navigator.userAgent) || navigator.webdriver || privacy.globalPrivacyControl || navigator.doNotTrack === "1") return null;
  // A tab that already saw A or B in the first round stays out of the new trial.
  try {
    const previous = JSON.parse(sessionStorage.getItem(LEGACY_KEY) || "null");
    if (previous?.phase === "live" && previous.counted?.includes("seen")) return null;
  } catch { /* The trial still works in memory when storage is unavailable. */ }
  try {
    const response = await fetch("/_tw/invite", noReferrer);
    if (!response.ok) return null;
    const info = await response.json();
    if (info.phase === "ac" && Number.isSafeInteger(info.slot)) {
      return { phase: info.phase, slot: info.slot };
    }
  } catch { /* A missing counter never blocks the recap. */ }
  return null;
}

function save(test: Assignment) {
  try { sessionStorage.setItem(KEY, JSON.stringify(test)); } catch { /* Memory still works in a restricted browser. */ }
}

export function assign(config: Config): Assignment {
  try {
    const cached = JSON.parse(sessionStorage.getItem(KEY) || "null");
    if (cached?.phase === config.phase && (cached.arm === "a" || cached.arm === "c") &&
        Number.isSafeInteger(cached.slot) && cached.slot <= config.slot && config.slot - cached.slot < 288 &&
        Array.isArray(cached.counted)) return cached;
  } catch { /* Private browsing or invalid old state. */ }
  const arm = crypto.getRandomValues(new Uint8Array(1))[0] < 128 ? "a" : "c";
  const test: Assignment = { ...config, arm, counted: [] };
  save(test);
  return test;
}

export function invitation(test: Assignment | null, demo: boolean, preview: string | null = null) {
  const variant = demo ? (preview === "c" || preview === "b" ? preview : "a") : test?.arm ?? "a";
  function count(event: EventName) {
    if (!test || demo || test.counted.includes(event)) return;
    test.counted.push(event);
    save(test);
    // Only four fixed fields. No cookies, referrer, arbitrary properties or redirect.
    void fetch("/_tw/count", {
      ...noReferrer, method: "POST", keepalive: true, headers: { "X-Wrapped": "invite-27" },
      body: [test.phase, test.arm, test.slot, event].join("."),
    }).catch(() => {});
  }
  return {
    variant: variant as Arm | "b",
    link(placement: "story" | "share") {
      return taggedLink(placement, demo ? "demo" : "other", demo ? undefined : test ?? undefined);
    },
    tap(placement: "story" | "share") {
      count(placement === "story" ? "story_tap" : "card_tap");
      count("any_tap");
    },
    action(kind: "shared" | "save" | "copied") {
      count(kind);
      count("action");
    },
    count,
  };
}
export type Invitation = ReturnType<typeof invitation>;
