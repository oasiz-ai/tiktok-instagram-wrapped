
type Streak = { angle: number; z: number; speed: number; colour: string; width: number };

export type WarpControl = {
  stop: () => void;
  recolour: (colours: string[]) => void;
};

export function startWarp(canvas: HTMLCanvasElement, first: string[]): WarpControl {
  const context = canvas.getContext("2d");
  if (!context) return { stop: () => {}, recolour: () => {} };
  let colours = first;
  let kick = 1;
  const ratio = Math.min(2, window.devicePixelRatio || 1);
  const box = canvas.getBoundingClientRect();
  canvas.width = Math.round(box.width * ratio);
  canvas.height = Math.round(box.height * ratio);
  const w = canvas.width;
  const h = canvas.height;
  const cx = w / 2;
  const cy = h * 0.46;
  const reach = Math.hypot(w, h) * 0.62;
  const make = (fresh: boolean): Streak => ({
    angle: Math.random() * Math.PI * 2,
    z: fresh ? Math.random() : Math.random() * 0.08,
    speed: 0.18 + Math.random() * 0.34,
    colour: colours[Math.floor(Math.random() * colours.length)],
    width: (2 + Math.random() * 4) * ratio,
  });
  const streaks = Array.from({ length: 110 }, () => make(true));
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let frame = 0;
  let last = performance.now();
  let stopped = false;
  const draw = (now: number) => {
    if (stopped) return;
    const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
    last = now;
    kick += (1 - kick) * Math.min(1, dt * 4);
    context.clearRect(0, 0, w, h);
    context.lineCap = "round";
    for (let i = 0; i < streaks.length; i += 1) {
      const s = streaks[i];
      s.z += s.speed * dt * (0.4 + s.z * 2.2) * kick;
      if (s.z > 1.1) streaks[i] = make(false);
      const r0 = Math.pow(s.z, 1.6) * reach;
      const r1 = r0 + 30 * ratio + s.z * s.z * reach * 0.45;
      const dx = Math.cos(s.angle);
      const dy = Math.sin(s.angle);
      const gradient = context.createLinearGradient(cx + dx * r0, cy + dy * r0, cx + dx * r1, cy + dy * r1);
      gradient.addColorStop(0, "rgba(0,0,0,0)");
      gradient.addColorStop(0.7, s.colour);
      gradient.addColorStop(1, "#ffffff");
      context.strokeStyle = gradient;
      context.globalAlpha = Math.min(1, s.z * 2.4);
      context.lineWidth = s.width * (0.4 + s.z * 2.4);
      context.beginPath();
      context.moveTo(cx + dx * r0, cy + dy * r0);
      context.lineTo(cx + dx * r1, cy + dy * r1);
      context.stroke();
    }
    context.globalAlpha = 1;
    if (!reduce) frame = requestAnimationFrame(draw);
  };
  frame = requestAnimationFrame(draw);
  return {
    stop() {
      stopped = true;
      cancelAnimationFrame(frame);
    },
    recolour(next) {
      colours = next;
      for (const streak of streaks) streak.colour = next[Math.floor(Math.random() * next.length)];
      kick = 3.4;
    },
  };
}
