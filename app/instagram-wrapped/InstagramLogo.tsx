import { useId } from "react";

export default function InstagramLogo({ size = 32, mono }: { size?: number; mono?: string }) {
  const id = `ig${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  if (mono) {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" role="img" aria-label="Instagram" fill="none" stroke={mono} strokeWidth="2">
        <rect x="2.5" y="2.5" width="19" height="19" rx="5.6" />
        <circle cx="12" cy="12" r="4.2" />
        <circle cx="17.4" cy="6.6" r="0.6" fill={mono} />
      </svg>
    );
  }
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" role="img" aria-label="Instagram">
      <defs>
        <radialGradient id={id} cx="0.28" cy="1.05" r="1.25">
          <stop offset="0" stopColor="#feda75" />
          <stop offset="0.22" stopColor="#fa7e1e" />
          <stop offset="0.48" stopColor="#d62976" />
          <stop offset="0.74" stopColor="#962fbf" />
          <stop offset="1" stopColor="#4f5bd5" />
        </radialGradient>
      </defs>
      <rect x="1" y="1" width="22" height="22" rx="6.4" fill={`url(#${id})`} />
      <g fill="none" stroke="#ffffff" strokeWidth="1.9">
        <rect x="5.2" y="5.2" width="13.6" height="13.6" rx="4.1" />
        <circle cx="12" cy="12" r="3.3" />
      </g>
      <circle cx="16.3" cy="7.7" r="1.05" fill="#ffffff" />
    </svg>
  );
}
