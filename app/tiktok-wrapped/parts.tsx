"use client";

import { createContext, useContext, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { startBackdrop, type Backdrop, type FieldKind, type Scene } from "./lib/backdrop";
import { startWarp, type WarpControl } from "./lib/field";

export type Theme = "cyan" | "red" | "violet";

export const GROUND = "#121214";

const RAMPS: Record<Theme, string[]> = {
  cyan: ["#101a46", "#2a30d8", "#7a3cf2", "#25f4ee", "#b5fffa", "#fe2c55", "#ffd166", "#fff6e0"],
  red: ["#2c0d1c", "#8a1238", "#fe2c55", "#ff7a59", "#ffd166", "#25f4ee", "#2a6df0", "#e6f0ff"],
  violet: ["#161042", "#4325d6", "#8b6cff", "#25f4ee", "#7dffb0", "#fe2c55", "#ffb0c0", "#ffffff"],
};

const WARP_COLOURS: Record<Theme, string[]> = {
  cyan: ["#25f4ee", "#7a3cf2", "#2a30d8", "#b5fffa"],
  red: ["#fe2c55", "#ff7a59", "#ffd166", "#25f4ee"],
  violet: ["#8b6cff", "#25f4ee", "#7dffb0", "#fe2c55"],
};

type BackdropApi = {
  show: (kind: FieldKind, theme: Theme, direction: 1 | -1, calm?: boolean) => void;
  drag: (offset: number) => void;
  boom: (kind: FieldKind, ramp: string[], calm?: boolean) => void;
  paint: (target: CanvasRenderingContext2D) => boolean;
};

const BackdropContext = createContext<BackdropApi>({ show: () => {}, drag: () => {}, boom: () => {}, paint: () => false });

export const useBackdrop = () => useContext(BackdropContext);

export function BackdropProvider({ children }: { children: ReactNode }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const backdrop = useRef<Backdrop | null>(null);
  const pending = useRef<Scene>({ kind: "ripples", ramp: RAMPS.cyan, ground: GROUND });
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!canvas.current) return;
    const started = startBackdrop(canvas.current, pending.current);
    if (!started) {
      setFailed(true);
      return;
    }
    backdrop.current = started;
    return () => {
      started.stop();
      backdrop.current = null;
    };
  }, []);
  const api = useMemo<BackdropApi>(
    () => ({
      show: (kind, theme, direction, calm) => {
        const scene = { kind, ramp: RAMPS[theme], ground: GROUND, calm };
        pending.current = scene;
        backdrop.current?.show(scene, direction);
      },
      drag: (offset) => backdrop.current?.drag(offset),
      boom: (kind, ramp, calm) => backdrop.current?.boom({ kind, ramp, ground: GROUND, calm }),
      paint: (target) => {
        if (!backdrop.current) return false;
        backdrop.current.paint(target);
        return true;
      },
    }),
    [],
  );
  return (
    <BackdropContext.Provider value={api}>
      <canvas ref={canvas} className="tw-backdrop" data-failed={failed} aria-hidden="true" />
      {children}
    </BackdropContext.Provider>
  );
}

export function useScene(kind: FieldKind, theme: Theme, active: boolean, direction: 1 | -1 = 1, calm = false) {
  const { show } = useBackdrop();
  useEffect(() => {
    if (active) show(kind, theme, direction, calm);
  }, [show, kind, theme, active, direction, calm]);
}

export function Warp({ theme, running, colours }: { theme: Theme; running: boolean; colours?: string[] }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const control = useRef<WarpControl | null>(null);
  const latest = useRef(colours);
  useEffect(() => {
    if (!canvas.current || !running) return;
    const started = startWarp(canvas.current, latest.current ?? WARP_COLOURS[theme]);
    control.current = started;
    return () => {
      started.stop();
      control.current = null;
    };
  }, [theme, running]);
  useEffect(() => {
    if (colours && colours !== latest.current) control.current?.recolour(colours);
    latest.current = colours;
  }, [colours]);
  return <canvas ref={canvas} className="tw-warp" aria-hidden="true" />;
}

export function BadgerLogo({ size = 64, word = true }: { size?: number; word?: boolean }) {
  return (
    <span className="tw-badger-logo" style={{ ["--size" as string]: `${size}px` }}>
      <img src="/brand/badger-logo.png" alt="" width={size} height={size} />
      {word && <b>badger</b>}
    </span>
  );
}

const easeCount = (t: number) => {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
};

export function useCountUp(target: number, active: boolean, duration = 1950, delay = 300): number {
  const [value, setValue] = useState(0);
  useEffect(() => {
    if (!active) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setValue(target);
      return;
    }
    let frame = 0;
    const start = performance.now() + delay;
    const tick = (now: number) => {
      const t = Math.min(1, Math.max(0, (now - start) / duration));
      setValue(Math.round(target * easeCount(t)));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target, active, duration, delay]);
  return value;
}

export function useAfterLeave(active: boolean, reset: () => void, wait = 650): void {
  const latest = useRef(reset);
  useEffect(() => {
    latest.current = reset;
  });
  useEffect(() => {
    if (active) return;
    const timer = window.setTimeout(() => latest.current(), wait);
    return () => window.clearTimeout(timer);
  }, [active, wait]);
}

export type TapStep = (dir: 1 | -1) => boolean;

export const TapStepsContext = createContext<{ current: TapStep | null }>({ current: null });

export function useTapSteps(active: boolean, step: TapStep): void {
  const slot = useContext(TapStepsContext);
  const latest = useRef(step);
  useEffect(() => {
    latest.current = step;
  });
  useEffect(() => {
    if (!active) return;
    const handler: TapStep = (dir) => latest.current(dir);
    slot.current = handler;
    return () => {
      if (slot.current === handler) slot.current = null;
    };
  }, [active, slot]);
}

export function useClock(active: boolean, until: number): number {
  const [elapsed, setElapsed] = useState(0);
  useEffect(() => {
    if (!active) return;
    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const value = now - start;
      setElapsed(Math.min(value, until));
      if (value < until) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [active, until]);
  return elapsed;
}

export function In({ d = 0, as = "div", kind = "in", className = "", children, style }: { d?: number; as?: "div" | "p" | "h2" | "span" | "li"; kind?: "in" | "fade" | "pop"; className?: string; children: ReactNode; style?: CSSProperties }) {
  const Tag = as;
  return (
    <Tag className={`tw-${kind} ${className}`} style={{ ...style, ["--d" as string]: d }}>
      {children}
    </Tag>
  );
}

export const nf = new Intl.NumberFormat("en-US");

export function hourLabel(hour: number): { time: string; meridiem: string } {
  const h = hour % 12 === 0 ? 12 : hour % 12;
  return { time: `${h}:00`, meridiem: hour < 12 ? "AM" : "PM" };
}

export const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
export const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export const MONTHS_LONG = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

export function formatDay(at: number): string {
  const date = new Date(at);
  return `${MONTHS_LONG[date.getMonth()]} ${date.getDate()}`;
}

export function formatDuration(ms: number): string {
  const minutes = Math.round(ms / 60000);
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours === 0) return `${rest} minutes`;
  if (rest === 0) return `${hours} hour${hours === 1 ? "" : "s"}`;
  return `${hours} hour${hours === 1 ? "" : "s"} ${rest} minute${rest === 1 ? "" : "s"}`;
}
