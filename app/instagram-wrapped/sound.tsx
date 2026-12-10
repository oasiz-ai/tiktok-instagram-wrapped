"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { pauseMusic, playMusic, stopMusic } from "./lib/music";
import { SONGS, type TrackId } from "./lib/songs";
import InstagramLogo from "./InstagramLogo";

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

  const label = song?.label;
  return (
    <SoundContext.Provider value={{ on, blocked, toggle }}>
      {children}
      <div className="tw-topbar-centre">
        {on && song && label ? (
          <div className="tw-nowplaying" key={label}>
            <span className="tw-np-bars" aria-hidden="true" data-still={blocked}>
              <i />
              <i />
              <i />
            </span>
            <a className="tw-np-label" href={song.link} target="_blank" rel="noreferrer">
              {label}
            </a>
          </div>
        ) : (
          <InstagramLogo size={30} />
        )}
      </div>
    </SoundContext.Provider>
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
