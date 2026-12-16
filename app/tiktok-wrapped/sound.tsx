"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { pauseMusic, playMusic, stopMusic } from "./lib/music";
import { SONGS, type Song, type TrackId } from "./lib/songs";
import { WRAPPED_DOMAIN } from "./share";
import TikTokLogo from "./TikTokLogo";

type Sound = {
  on: boolean;
  blocked: boolean;
  toggle: () => void;
};

const SoundContext = createContext<Sound>({ on: false, blocked: false, toggle: () => {} });

const useSound = () => useContext(SoundContext);

export function SoundProvider({ chapter, startOn, children }: { chapter: TrackId | null; startOn: boolean; children: ReactNode }) {
  const [on, setOn] = useState(startOn);
  const song = chapter === null ? null : SONGS[chapter];
  const [blocked, setBlocked] = useState(false);
  const state = useRef({ on, blocked, song });
  useEffect(() => {
    state.current = { on, blocked, song };
  });

  useEffect(() => {
    if (!on || !song) return pauseMusic();
    let stale = false;
    void playMusic(song).then((played) => {
      if (!stale) setBlocked(!played);
    });
    return () => {
      stale = true;
    };
  }, [on, song]);
  useEffect(() => stopMusic, []);

  const toggle = useCallback(() => {
    const now = state.current;
    const wantOn = !now.on || now.blocked;
    setBlocked(false);
    setOn(wantOn);
    if (!wantOn) {
      pauseMusic();
      return;
    }
    if (now.song) {
      void playMusic(now.song).then((played) => setBlocked(!played));
    }
  }, []);

  const playing = on && !blocked ? song : null;
  return (
    <SoundContext.Provider value={{ on, blocked, toggle }}>
      {children}
      <div className="tw-topbar-centre">
        <TrackBadge key={playing?.src} song={playing} />
      </div>
    </SoundContext.Provider>
  );
}

// Keyed by song so advancing through a run of slides won't restart the title.
function TrackBadge({ song }: { song: Song | null }) {
  const [showTitle, setShowTitle] = useState(!!song);
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    if (!showTitle || focused) return;
    const timer = window.setTimeout(() => setShowTitle(false), 1800);
    return () => window.clearTimeout(timer);
  }, [showTitle, focused]);

  return (
    <div className="tw-nowplaying">
      {song ? (
        <button
          type="button"
          className="tw-np-toggle"
          aria-label={showTitle ? "Hide song" : "Show current song"}
          aria-expanded={showTitle}
          onClick={() => setShowTitle((visible) => !visible)}
        >
          <span className="tw-np-bars" aria-hidden="true"><i /><i /><i /></span>
        </button>
      ) : (
        <TikTokLogo size={20} />
      )}
      {song && showTitle ? (
        <a
          className="tw-np-label"
          href={song.link}
          target="_blank"
          rel="noreferrer"
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
        >
          {song.label}
        </a>
      ) : (
        <strong className="tw-np-domain">{WRAPPED_DOMAIN}</strong>
      )}
    </div>
  );
}

export function SoundButton() {
  const { on, blocked, toggle } = useSound();
  const audible = on && !blocked;
  return (
    <button type="button" className="tw-icon" aria-label={audible ? "Sound off" : "Sound on"} aria-pressed={audible} onClick={toggle} data-hint={blocked || undefined}>
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M4 9.5h3.2L12 5.5v13l-4.8-4H4z" fill="currentColor" />
        {audible ? (
          <>
            <path d="M15.5 9a4 4 0 0 1 0 6" />
            <path d="M18 6.5a7.5 7.5 0 0 1 0 11" />
          </>
        ) : (
          <path d="M16 9.5l5 5M21 9.5l-5 5" />
        )}
      </svg>
      {blocked && <span className="tw-sound-hint">Tap for sound</span>}
    </button>
  );
}
