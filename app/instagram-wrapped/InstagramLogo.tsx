import { useId } from "react";

// Our own Wrapped mark: a sparkle on a gold-to-pink tile. Deliberately not Instagram's logo;
// this site is unofficial and must not look like Instagram or Meta.
const SPARKLE = "M12 4.2c.5 3.9 2.2 5.6 6.1 6.1v1.4c-3.9.5-5.6 2.2-6.1 6.1h-1.4c-.5-3.9-2.2-5.6-6.1-6.1v-1.4c3.9-.5 5.6-2.2 6.1-6.1Z";

export default function WrappedMark({ size = 32, mono }: { size?: number; mono?: string }) {
  const id = `wm${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  if (mono) {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" role="img" aria-label="Wrapped" fill={mono}>
        <path d={SPARKLE} transform="translate(0.7 0.7)" />
      </svg>
    );
  }
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" role="img" aria-label="Wrapped">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffb547" />
          <stop offset="1" stopColor="#ff3d7f" />
        </linearGradient>
      </defs>
      <circle cx="12" cy="12" r="11" fill={`url(#${id})`} />
      <path d={SPARKLE} transform="translate(0.7 0.7)" fill="#ffffff" />
    </svg>
  );
}
