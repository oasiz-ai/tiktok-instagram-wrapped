"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { WrappedStats } from "./lib/stats";
import { PAGES, PageShell } from "./pages";
import { assign, invitation, invitationConfig } from "./lib/invitation";
import { GROUND, TapStepsContext, useBackdrop, type TapStep } from "./parts";
import { SoundButton, SoundProvider } from "./sound";
import { storyFile } from "./share";
import SharePreview from "./SharePreview";
import { snapCard, snapPage } from "./snapshot";

type Props = { demo: boolean; stats: WrappedStats; onExit: () => void; startAt?: string; soundOn: boolean };

const SWIPE = 56;
const LEAVE_MS = 700;

export default function Story({ demo, stats, onExit, startAt, soundOn }: Props) {
  const pages = useMemo(() => PAGES.filter((page) => !page.skip?.(stats)), [stats]);
  const first = Math.max(0, pages.findIndex((page) => page.id === startAt));
  const [index, setIndex] = useState(first);
  const [direction, setDirection] = useState<1 | -1>(1);
  const [ready, setReady] = useState(false);
  const [held, setHeld] = useState<number | null>(null);
  const current = useRef(first);
  const steps = useRef<TapStep | null>(null);
  const tap = useCallback((dir: 1 | -1) => steps.current?.(dir) ?? false, []);
  const [sharing, setSharing] = useState(false);
  const [shareFile, setShareFile] = useState<File | null>(null);
  const [shareError, setShareError] = useState(false);
  const touch = useRef<{ x: number; y: number; id: number; bounds: DOMRect; scale: number } | null>(null);
  const activeSection = useRef<HTMLElement | null>(null);
  const backdrop = useBackdrop();

  // Fetch off the critical path. Adjacent slides are pre-rendered, never counted.
  const config = useRef<{ phase: "live" | "check"; slot: number; at: number } | null>(null);
  const entered = useRef(false);
  const [invite, setInvite] = useState(() => invitation(null, demo,
    demo && new URLSearchParams(window.location.search).get("copy") === "b"));
  useEffect(() => {
    if (demo) return;
    let cancelled = false;
    void invitationConfig().then(value => {
      if (!cancelled && value) config.current = { ...value, at: Date.now() };
    });
    return () => { cancelled = true; };
  }, [demo]);

  const page = pages[index];
  useEffect(() => {
    if (page.id === "badger") invite.count("seen");
    if (page.id === "share") invite.count("card");
  }, [page.id, invite]);
  useEffect(() => {
    setReady(false);
    const timer = window.setTimeout(() => setReady(true), page.timer * 1000 + 220);
    return () => window.clearTimeout(timer);
  }, [index, page.timer]);

  useEffect(() => {
    backdrop.show(page.field, page.theme, direction, page.calm);
  }, [backdrop, page.field, page.theme, page.calm, direction]);

  const go = useCallback(
    (step: 1 | -1) => {
      if (sharing) return;
      const next = Math.min(pages.length - 1, Math.max(0, current.current + step));
      if (next === current.current) return;
      if (pages[next].id === "badger" && !entered.current && !demo) {
        entered.current = true;
        const ready = config.current;
        if (ready && Date.now() - ready.at < 300000) {
          const test = assign({ phase: ready.phase, slot: ready.slot });
          setInvite(invitation(test, false));
        }
      }
      setShareError(false);
      setHeld(current.current);
      current.current = next;
      setDirection(step);
      setIndex(next);
    },
    [pages, sharing, demo],
  );

  useEffect(() => {
    if (held === null) return;
    const timer = window.setTimeout(() => setHeld(null), LEAVE_MS);
    return () => window.clearTimeout(timer);
  }, [held, index]);

  useEffect(() => {
    if (sharing || shareFile) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === " " && event.target instanceof HTMLButtonElement) return;
      if (event.key === "ArrowRight" || event.key === " ") tap(1) || go(1);
      if (event.key === "ArrowLeft") tap(-1) || go(-1);
      if (event.key === "ArrowDown") go(1);
      if (event.key === "ArrowUp") go(-1);
      if (event.key === "Escape") onExit();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go, tap, onExit, shareFile, sharing]);

  const setDrag = (section: HTMLElement, dy: number, height: number) => {
    const edge = (index === 0 && dy > 0) || (index === pages.length - 1 && dy < 0);
    const offset = edge ? dy * 0.25 : dy;
    section.style.setProperty("--drag", `${offset}`);
    section.dataset.dragging = dy === 0 ? "false" : "true";
    backdrop.drag(offset / Math.max(1, height));
  };
  const onPointerDown = (event: React.PointerEvent<HTMLElement>) => {
    if (sharing) return;
    if ((event.target as HTMLElement).closest("button, a, iframe, input, [data-tw-own]")) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    const scale = bounds.height / Math.max(1, event.currentTarget.offsetHeight);
    touch.current = { x: event.clientX, y: event.clientY, id: event.pointerId, bounds, scale };
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  const onPointerMove = (event: React.PointerEvent<HTMLElement>) => {
    const start = touch.current;
    if (!start || start.id !== event.pointerId) return;
    const dy = event.clientY - start.y;
    if (Math.abs(dy) > 6) setDrag(event.currentTarget, dy, start.bounds.height);
  };
  const endDrag = (event: React.PointerEvent<HTMLElement>, cancelled: boolean) => {
    const start = touch.current;
    if (!start || start.id !== event.pointerId) return;
    touch.current = null;
    const { scale, bounds } = start;
    const dx = (event.clientX - start.x) / scale;
    const dy = (event.clientY - start.y) / scale;
    setDrag(event.currentTarget, 0, bounds.height);
    if (cancelled) return;
    if (Math.abs(dy) > SWIPE && Math.abs(dy) > Math.abs(dx)) return go(dy < 0 ? 1 : -1);
    if (Math.abs(dx) > SWIPE) return go(dx < 0 ? 1 : -1);
    if (Math.abs(dx) > 10 || Math.abs(dy) > 10) return;
    const dir = event.clientX - bounds.left < bounds.width / 3 ? -1 : 1;
    if (!tap(dir)) go(dir);
  };

  const sharePage = async () => {
    const section = activeSection.current;
    if (!section || sharing) return;
    setSharing(true);
    setShareError(false);
    try {
      const card = section.querySelector<HTMLElement>(".tw-share-card");
      const canvas = card
        ? await snapCard(card)
        : await snapPage(section, { background: backdrop.paint, ground: GROUND });
      setShareFile(await storyFile(canvas, stats.year));
      if (card) invite.count("preview");
    } catch {
      if (page.id === "share") invite.count("failed");
      setShareError(true);
    } finally {
      setSharing(false);
    }
  };

  return (
    <SoundProvider chapter={page.track ?? null} startOn={soundOn}>
      <TapStepsContext.Provider value={steps}>
      {pages.map((def, at) => {
        if (Math.abs(at - index) > 1) return null;
        const active = at === index;
        const live = active || at === held;
        const state = active ? "active" : at < index ? (direction === 1 ? "leave" : "back-enter") : direction === 1 ? "enter" : "back-leave";
        return (
          <section
            key={def.id}
            ref={active ? activeSection : undefined}
            className={`tw-page${active && ready ? " tw-ready" : ""}`}
            data-theme={def.theme}
            data-state={state}
            data-live={live}
            aria-hidden={!active}
            inert={!active && (def.id === "badger" || def.id === "share")}
            onPointerDown={active ? onPointerDown : undefined}
            onPointerMove={active ? onPointerMove : undefined}
            onPointerUp={active ? (event) => endDrag(event, false) : undefined}
            onPointerCancel={active ? (event) => endDrag(event, true) : undefined}
          >
            <PageShell def={def} active={live}>
              {def.render({ stats, invite, active, live, next: () => go(1), onShare: sharePage, sharing })}
            </PageShell>
          </section>
        );
      })}
      </TapStepsContext.Provider>

      <div className="tw-topbar">
        <button type="button" className="tw-icon" aria-label={index === 0 ? "Close" : "Back"} onClick={() => (index === 0 ? onExit() : go(-1))}>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M15 5l-7 7 7 7" />
          </svg>
        </button>
        <SoundButton />
      </div>

      <div className={`tw-bottom${ready ? " tw-ready" : ""}`} data-theme={page.theme} key={`bottom-${page.id}`}>
        {index < pages.length - 1 ? (
          <button type="button" className="tw-next" onClick={() => go(1)}>
            <span>Next</span>
            <span className="tw-round">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
                <path d="M12 5v14M6 13l6 6 6-6" />
              </svg>
            </span>
          </button>
        ) : (
          <button type="button" className="tw-next" onClick={onExit}>
            <span>Again</span>
            <span className="tw-round">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
                <path d="M4 12a8 8 0 1 0 3-6.2M4 4v4h4" />
              </svg>
            </span>
          </button>
        )}
        {page.share && (
          <button
            type="button"
            className="tw-share-pill"
            disabled={sharing}
            onClick={sharePage}
          >
            {sharing ? "Making it..." : "Share this story"}
          </button>
        )}
        <span className="tw-bottom-tag">{page.tag ?? ""}</span>
      </div>

      {shareError && <p className="tw-share-error" role="status">Couldn’t make the image. Try sharing again.</p>}
      {shareFile && <SharePreview onAction={page.id === "share" ? invite.action : undefined} file={shareFile} onClose={() => setShareFile(null)} />}

      <div className="tw-progress" aria-hidden="true">
        {pages.map((def, at) => (
          <span key={def.id} data-done={at < index} data-now={at === index} style={{ ["--tw-timer" as string]: `${page.timer}s` }}>
            <i key={at === index ? `now-${index}` : def.id} />
          </span>
        ))}
      </div>
    </SoundProvider>
  );
}
