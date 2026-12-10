"use client";

import { useEffect, useRef } from "react";

type Landmark = { name: string; plural: string; metres: number; image: string; width: number; height: number; edge: number[] };

export const LANDMARKS: Landmark[] = [
  { name: "Eiffel Tower", plural: "Eiffel Towers", metres: 330, image: "/wrapped/stickers/eiffel.webp", width: 506, height: 760, edge: [0.047, 0.047, 0.132, 0.176, 0.269, 0.322, 0.358, 0.383, 0.403, 0.417, 0.429, 0.425, 0.498] },
  { name: "Empire State Building", plural: "Empire State Buildings", metres: 443, image: "/wrapped/stickers/empire.webp", width: 327, height: 760, edge: [0.012, 0.012, 0.128, 0.138, 0.217, 0.269, 0.275, 0.281, 0.287, 0.315, 0.425, 0.456, 0.5] },
  { name: "Burj Khalifa", plural: "Burj Khalifas", metres: 828, image: "/wrapped/stickers/burj.webp", width: 410, height: 760, edge: [0.017, 0.017, 0.241, 0.254, 0.278, 0.312, 0.351, 0.359, 0.393, 0.4, 0.432, 0.454, 0.491] },
  { name: "Mount Fuji", plural: "Mount Fujis", metres: 3776, image: "/wrapped/stickers/fuji.webp", width: 760, height: 511, edge: [0.001, 0.001, 0.001, 0.001, 0.001, 0.001, 0.001, 0.028, 0.117, 0.196, 0.274, 0.346, 0.524] },
  { name: "Mount Everest", plural: "Mount Everests", metres: 8849, image: "/wrapped/stickers/everest.webp", width: 760, height: 437, edge: [0.039, 0.039, 0.0, 0.001, 0.003, 0.004, 0.005, 0.005, 0.009, 0.254, 0.314, 0.414, 0.494] },
];

const THUMB = { image: "/wrapped/stickers/thumb.webp", width: 158, height: 220 };

function edgeAt(edge: number[], height: number): number {
  const at = Math.max(0, Math.min(1, height)) * (edge.length - 1);
  const low = Math.floor(at);
  const high = Math.min(edge.length - 1, low + 1);
  return edge[low] + (edge[high] - edge[low]) * (at - low);
}

export function Climb({ landmark, reach }: { landmark: Landmark; reach: number }) {
  const art = useRef<HTMLDivElement>(null);
  const thumb = useRef<HTMLImageElement>(null);

  useEffect(() => {
    const box = art.current;
    const hand = thumb.current;
    if (!box || !hand) return;
    const width = box.offsetWidth;
    const height = box.offsetHeight;
    const handWidth = hand.offsetWidth;
    const handHeight = hand.offsetHeight;
    const place = (level: number, lift = 0, lean = 0, squash = 1) => {
      const x = edgeAt(landmark.edge, level) * width - handWidth * 0.84;
      const y = (1 - level) * height - handHeight * 0.24 - lift;
      return `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) rotate(${lean}deg) scale(${(2 - squash).toFixed(2)}, ${squash.toFixed(2)})`;
    };
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      hand.style.transform = place(reach);
      hand.style.opacity = "1";
      return;
    }
    const hops = Math.max(3, Math.round(reach * 7));
    const frames: Keyframe[] = [{ transform: place(0, 0, -10, 1), opacity: 0, offset: 0 }, { transform: place(0, 0, 4, 0.96), opacity: 1, offset: 0.04 }];
    const span = 0.9 / hops;
    for (let hop = 1; hop <= hops; hop += 1) {
      const from = (reach * (hop - 1)) / hops;
      const to = (reach * hop) / hops;
      const start = 0.04 + span * (hop - 1);
      frames.push({ transform: place(from, 0, 9, 0.92), offset: start + span * 0.2, easing: "cubic-bezier(0.3, 0, 0.2, 1)" });
      frames.push({ transform: place(from + (to - from) * 0.7, 8, -16, 1.06), offset: start + span * 0.56, easing: "cubic-bezier(0.4, 0, 0.7, 1)" });
      frames.push({ transform: place(to, 0, 10, 0.93), offset: start + span * 0.84 });
      frames.push({ transform: place(to, 0, 2, 1), offset: start + span });
    }
    frames.push({ transform: place(reach, 12, -14, 1.06), offset: 0.97, easing: "cubic-bezier(0.3, 0, 0.2, 1)" });
    frames.push({ transform: place(reach, 0, 0, 1), opacity: 1, offset: 1 });
    const climb = hand.animate(frames, { duration: 520 + hops * 430, delay: 650, fill: "both" });
    let idle: Animation | undefined;
    climb.onfinish = () => {
      idle = hand.animate([{ transform: place(reach, 0, 4, 0.98) }, { transform: place(reach, 4, -8, 1.02) }], { duration: 900, direction: "alternate", iterations: Infinity, easing: "ease-in-out" });
    };
    return () => {
      climb.cancel();
      idle?.cancel();
    };
  }, [landmark, reach]);

  return (
    <div className="tw-climb-art" ref={art} style={{ ["--w" as string]: landmark.width, ["--h" as string]: landmark.height }}>
      <div className="tw-climb-float">
        <div className="tw-climb-slap">
          <span className="tw-sticker-foil" style={{ maskImage: `url(${landmark.image})`, WebkitMaskImage: `url(${landmark.image})` }}>
            <img className="tw-sticker" src={landmark.image} alt="" width={landmark.width} height={landmark.height} draggable={false} />
            <i className="tw-foil-colour" data-no-share="" />
            <i className="tw-foil-grain" data-no-share="" />
            <i className="tw-foil-sheen" data-no-share="" />
          </span>
        </div>
        <img className="tw-climb-thumb" ref={thumb} src={THUMB.image} alt="" width={THUMB.width} height={THUMB.height} draggable={false} />
        <i className="tw-climb-spark" data-n="1"><Sparkle colour="#ffd166" /></i>
        <i className="tw-climb-spark" data-n="2"><Sparkle colour="#ffb547" /></i>
        <i className="tw-climb-spark" data-n="3"><Sparkle colour="#ff2f8a" /></i>
      </div>
    </div>
  );
}

function Sparkle({ colour }: { colour: string }) {
  return (
    <svg viewBox="-4 -4 28 28" aria-hidden="true">
      <path d="M10 0 Q11 9 20 10 Q11 11 10 20 Q9 11 0 10 Q9 9 10 0 Z" fill={colour} stroke="#ffffff" strokeWidth="3" strokeLinejoin="round" paintOrder="stroke" />
    </svg>
  );
}
