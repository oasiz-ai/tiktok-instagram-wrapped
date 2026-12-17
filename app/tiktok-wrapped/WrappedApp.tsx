"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import "./wrapped.css";
import { computeStats, type WrappedStats } from "./lib/stats";
import { readTikTokExport } from "./lib/tiktok";
import { looksLikeZip, readJsonFromZip } from "./lib/unzip";
import { sampleExportJson } from "./lib/sample";
import { wakeMusic } from "./lib/music";
import { BackdropProvider, useScene } from "./parts";
import Story from "./Story";
import TikTokLogo from "./TikTokLogo";
import FileGuide, { shouldOpenFileGuide } from "./FileGuide";
import WrappedAbout from "./WrappedAbout";

type Phase = { kind: "landing"; error?: string } | { kind: "reading"; note: string } | { kind: "story"; stats: WrappedStats; sample: boolean };

const DESIGN_WIDTH = 402;

function useFrame() {
  const [frame, setFrame] = useState<{ scale: number; height: number; phone: boolean }>();
  useEffect(() => {
    const update = () => {
      const width = window.visualViewport?.width ?? window.innerWidth;
      const height = window.visualViewport?.height ?? window.innerHeight;
      if (width < 640) {
        const scale = Math.min(width / DESIGN_WIDTH, height / 540);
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

async function readFile(file: File): Promise<string> {
  const buffer = await file.arrayBuffer();
  if (looksLikeZip(buffer)) return readJsonFromZip(buffer);
  return new TextDecoder().decode(buffer);
}

function Landing({ error, onOpen, onDemo }: { error?: string; onOpen: (file: File) => void; onDemo: () => void }) {
  const [showGuide, setShowGuide] = useState(Boolean(error));
  useEffect(() => {
    if (shouldOpenFileGuide()) setShowGuide(true);
  }, []);
  const touch = useRef<{ y: number } | null>(null);
  useScene("ripples", "cyan", !showGuide, -1);
  useScene("swirls", "red", showGuide, 1, true);

  return (
    <>
      <section
        className="tw-page tw-landing"
        data-theme="cyan"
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
            <TikTokLogo size={84} />
          </div>
          <div className="tw-intro-title">
            <h1>Your 2026 <span>TikTok Wrapped</span> is here</h1>
            <p>Buckle up</p>
          </div>
          <button type="button" className="tw-intro-cta" onClick={() => setShowGuide(true)}>
            Get your TikTok Wrapped
          </button>
          <button type="button" className="tw-intro-demo" onClick={onDemo}>
            <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true">
              <path d="M3 2.6a1 1 0 0 1 1.5-.86l9 5.4a1 1 0 0 1 0 1.72l-9 5.4A1 1 0 0 1 3 13.4z" fill="currentColor" />
            </svg>
            Play the demo
          </button>
          <p className="tw-intro-privacy">Free. Your file stays on your device.</p>
        </div>
        <nav className="tw-reading-links" aria-label="TikTok Wrapped help">
          <a href="/articles/how-to-get-tiktok-wrapped/">How to get it</a>
          <a href="https://tiktok-wrapped.com/faq/">FAQ</a>
          <a href="https://tiktok-wrapped.com/articles/">All guides</a>
          <WrappedAbout />
        </nav>
        <p className="tw-legal">Made by <a href="https://links.gobadger.app?adj_t=27x29nzw&amp;adj_label=tiktok_wrapped&amp;adj_fallback=https%3A%2F%2Fgobadger.app&amp;adj_redirect_macos=https%3A%2F%2Fgobadger.app">Badger</a>. <a href="https://github.com/oasiz-ai/tiktok-instagram-wrapped">Open source on GitHub</a>.<br />Not affiliated with TikTok.</p>
      </section>

      <section className="tw-page" data-theme="red" data-state={showGuide ? "active" : "enter"} inert={!showGuide}>
        <FileGuide active={showGuide} error={error} onBack={() => setShowGuide(false)} onOpen={onOpen} onDemo={onDemo} />
      </section>
    </>
  );
}

function Reading({ note }: { note: string }) {
  useScene("tunnel", "cyan", true);
  return (
    <section className="tw-page" data-theme="cyan" data-state="active">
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
      const text = await readFile(file);
      setPhase({ kind: "reading", note: "Counting your year" });
      await new Promise((resolve) => setTimeout(resolve, 30));
      const stats = computeStats(readTikTokExport(text));
      setPhase({ kind: "story", stats, sample: false });
    } catch (error) {
      setPhase({ kind: "landing", error: error instanceof Error ? error.message : "We couldn't read that file." });
    }
  }, []);

  const sample = useCallback((withSound: boolean) => {
    setSoundOn(withSound);
    setPhase({ kind: "story", stats: computeStats(readTikTokExport(sampleExportJson())), sample: true });
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const page = params.get("page");
    setStartAt(page === "top" ? "videos" : page ?? undefined);
    if (params.has("sample")) sample(false);
  }, [sample]);

  return (
    <div className={`tw-root ${fontClass}`} data-theme="cyan" data-phone={frame?.phone} onClickCapture={wakeMusic}>
      <div className="tw-frame" style={frame && { ["--tw-scale" as string]: frame.scale, height: `${frame.height}px` }}>
        <BackdropProvider>
        {phase.kind === "story" ? (
          <Story stats={phase.stats} startAt={phase.sample ? startAt : undefined} soundOn={soundOn} onExit={() => setPhase({ kind: "landing" })} />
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
