type Placement = "story" | "share" | "landing";
const BASE = "https://links.gobadger.app?adj_t=27x29nzw&adj_label=tiktok_wrapped&adj_fallback=https%3A%2F%2Fgobadger.app&adj_redirect_macos=https%3A%2F%2Fgobadger.app";

export function taggedLink(placement: Placement, audience: "demo" | "other" | "entry") {
  return BASE + "&adj_campaign=tw27_other&adj_adgroup=" + audience + "&adj_creative=" + placement;
}

export function invitation(demo: boolean, preview: string | null = null) {
  // B remains available only in its archived sample. Every real recap uses A.
  const variant = demo && preview === "b" ? "b" : "a";
  return {
    variant,
    link(placement: "story" | "share") {
      return taggedLink(placement, demo ? "demo" : "other");
    },
  } as const;
}
export type Invitation = ReturnType<typeof invitation>;
