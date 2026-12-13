"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import "./wrapped.css";
import { computeStats, type WrappedStats } from "./lib/stats";
import { readInstagramExport, wanted } from "./lib/instagram";
import { holdsOnlyHtml, looksLikeZip, readJsonFiles } from "./lib/unzip";
import { sampleExportFiles } from "./lib/sample";
import { wakeMusic } from "./lib/music";
import { BackdropProvider, useScene } from "./parts";
import Story from "./Story";
import InstagramLogo from "./InstagramLogo";
import FileGuide, { shouldOpenFileGuide } from "./FileGuide";
import WrappedAbout from "./WrappedAbout";

type Phase = { kind: "landing"; error?: string } | { kind: "reading"; note: string } | { kind: "story"; stats: WrappedStats; sample: boolean };

const DESIGN_WIDTH = 402;

function useFrame() {
  const [frame, setFrame] = useState({ scale: 1, height: 874, phone: true });
  useEffect(() => {
    const update = () => {
      const width = window.visualViewport?.width ?? window.innerWidth;
      const height = window.visualViewport?.height ?? window.innerHeight;
      if (width < 640) {
        const scale = width / DESIGN_WIDTH;
        setFrame({ scale, height: height / scale, phone: true });
      } else {
        const scale = Math.min(1, (height * 0.94) / 874);
        setFrame({ scale, height: 874, phone: false });
      }
    };
    update();
    window.addEventListener("resize", update);
    window.visualViewport?.addEventListener("resize", update);
    return () => {
      window.removeEventListener("resize", update);
      window.visualViewport?.removeEventListener("resize", update);
    };
  }, []);
  return frame;
}

async function readFile(file: File): Promise<Map<string, string>> {
  const buffer = await file.arrayBuffer();
  if (!looksLikeZip(buffer)) throw new Error("Pick the ZIP Instagram sent you. No need to unzip it.");
  if (holdsOnlyHtml(buffer)) throw new Error("This export is in HTML. Export again with Format set to JSON.");
  return readJsonFiles(buffer, wanted);
}

function Landing({ error, onOpen, onDemo }: { error?: string; onOpen: (file: File) => void; onDemo: () => void }) {
  const [showGuide, setShowGuide] = useState(Boolean(error));
  useEffect(() => {
    if (shouldOpenFileGuide()) setShowGuide(true);
  }, []);
  const touch = useRef<{ y: number } | null>(null);
  useScene("ripples", "gold", !showGuide, -1);
  useScene("swirls", "pink", showGuide, 1, true);

  return (
    <>
      <section
        className="tw-page tw-landing"
        data-theme="gold"
        data-state={showGuide ? "leave" : "active"}
        inert={showGuide}
        onPointerDown={(event) => {
          if (event.target instanceof Element && event.target.closest("a, button, details")) return;
          touch.current = { y: event.clientY };
        }}
        onPointerCancel={() => { touch.current = null; }}
        onPointerUp={(event) => {
          const start = touch.current;
          touch.current = null;
          if (!start) return;
          const dy = event.clientY - start.y;
          if (dy < -40 || Math.abs(dy) < 10) setShowGuide(true);
        }}
      >
        <div className="tw-intro">
          <div className="tw-intro-logo">
            <InstagramLogo size={112} />
          </div>
          <div className="tw-intro-title">
            <h1>Your Instagram Wrapped 2026</h1>
            Buckle up
          </div>
          <button type="button" className="tw-intro-cta" onClick={() => setShowGuide(true)}>
            Get your Instagram Wrapped
          </button>
        </div>
        <nav className="tw-reading-links" aria-label="Instagram Wrapped help">
          <a href="/articles/how-to-get-instagram-wrapped/">How to get it</a>
          <a href="https://instagram-wrapped.com/faq/">FAQ</a>
          <a href="https://instagram-wrapped.com/articles/">All guides</a>
          <WrappedAbout />
        </nav>
        <p className="tw-legal">Made by <a href="https://links.gobadger.app?adj_t=27jlhvwd&amp;adj_label=instagram_wrapped&amp;adj_fallback=https%3A%2F%2Fgobadger.app&amp;adj_redirect_macos=https%3A%2F%2Fgobadger.app">Badger</a>. <a href="https://github.com/oasiz-ai/tiktok-instagram-wrapped">Open source on GitHub</a>.<br />Unofficial. Not affiliated with Instagram or Meta.</p>
      </section>

      <section className="tw-page" data-theme="pink" data-state={showGuide ? "active" : "enter"} inert={!showGuide}>
        <FileGuide active={showGuide} error={error} onBack={() => setShowGuide(false)} onOpen={onOpen} onDemo={onDemo} />
      </section>
    </>
  );
}

function Reading({ note }: { note: string }) {
  useScene("tunnel", "gold", true);
  return (
    <section className="tw-page" data-theme="gold" data-state="active">
      <div className="tw-loading">
        <div>
          <div className="tw-spinner" />
          <p className="tw-display" style={{ fontSize: 22 }}>{note}</p>
          <p className="tw-small" style={{ marginTop: 10 }}>It stays on your phone.</p>
        </div>
      </div>
    </section>
  );
}

export default function WrappedApp({ fontClass }: { fontClass: string }) {
  const frame = useFrame();
  const [phase, setPhase] = useState<Phase>({ kind: "landing" });
  const [startAt, setStartAt] = useState<string | undefined>();
  const [soundOn, setSoundOn] = useState(false);

  const open = useCallback(async (file: File) => {
    setSoundOn(true);
    setPhase({ kind: "reading", note: "Opening your file" });
    try {
      const files = await readFile(file);
      setPhase({ kind: "reading", note: "Counting your year" });
      await new Promise((resolve) => setTimeout(resolve, 30));
      const stats = computeStats(readInstagramExport(files));
      setPhase({ kind: "story", stats, sample: false });
    } catch (error) {
      setPhase({ kind: "landing", error: error instanceof Error ? error.message : "We couldn't read that file." });
    }
  }, []);

  const sample = useCallback((withSound: boolean) => {
    setSoundOn(withSound);
    setPhase({ kind: "story", stats: computeStats(readInstagramExport(sampleExportFiles())), sample: true });
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const page = params.get("page");
    setStartAt(page === "top" ? "pack" : page ?? undefined);
    if (params.has("sample")) sample(false);
  }, [sample]);

  return (
    <div className={`tw-root ${fontClass}`} data-theme="gold" data-phone={frame.phone} onClickCapture={wakeMusic}>
      <div className="tw-frame" style={{ ["--tw-scale" as string]: frame.scale, height: `${frame.height}px` }}>
        <BackdropProvider>
        {phase.kind === "story" ? (
          <Story stats={phase.stats} startAt={startAt} soundOn={soundOn} onExit={() => setPhase({ kind: "landing" })} />
        ) : phase.kind === "reading" ? (
          <Reading note={phase.note} />
        ) : (
          <Landing error={phase.error} onOpen={(file) => void open(file)} onDemo={() => sample(true)} />
        )}
        </BackdropProvider>
      </div>
    </div>
  );
}
