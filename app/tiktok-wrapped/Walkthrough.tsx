"use client";

import { useEffect, useRef, useState } from "react";
import styles from "./Walkthrough.module.css";

const PIP = "picture-in-picture";
type SafariVideo = HTMLVideoElement & {
  webkitPresentationMode?: string;
  webkitSupportsPresentationMode?: (mode: string) => boolean;
  webkitSetPresentationMode?: (mode: string) => void;
};

export default function Walkthrough({ active }: { active: boolean }) {
  const videoRef = useRef<SafariVideo>(null);
  const [floating, setFloating] = useState(false);
  const [pipUnavailable, setPipUnavailable] = useState(false);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const enter = () => setFloating(true);
    const leave = () => setFloating(false);
    const safariChange = () => setFloating(video.webkitPresentationMode === PIP);
    video.addEventListener("enterpictureinpicture", enter);
    video.addEventListener("leavepictureinpicture", leave);
    video.addEventListener("webkitpresentationmodechanged", safariChange);
    return () => {
      video.removeEventListener("enterpictureinpicture", enter);
      video.removeEventListener("leavepictureinpicture", leave);
      video.removeEventListener("webkitpresentationmodechanged", safariChange);
    };
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    if (active) {
      // Keep the walkthrough off the network until the guide is opened.
      if (!video.hasAttribute("src")) video.src = "/wrapped/walkthrough.mp4";
      void video.play().catch(() => {});
    } else {
      video.pause();
      if (video.webkitPresentationMode === PIP) video.webkitSetPresentationMode?.("inline");
      else if (document.pictureInPictureElement === video) void document.exitPictureInPicture().catch(() => {});
    }
  }, [active]);

  function floatVideo() {
    const video = videoRef.current;
    if (!video) return;
    void video.play().catch(() => {});
    try {
      if (video.webkitSupportsPresentationMode?.(PIP) && video.webkitSetPresentationMode) {
        video.webkitSetPresentationMode(PIP);
      } else if (document.pictureInPictureEnabled && video.requestPictureInPicture && video.readyState > 0) {
        void video.requestPictureInPicture().catch(() => setPipUnavailable(true));
      } else if (video.readyState > 0) {
        setPipUnavailable(true);
      }
    } catch {
      setPipUnavailable(true);
    }
  }

  return (
    <div className={styles.walkthrough}>
      <button
        className={styles.player}
        type="button"
        aria-label="Float the walkthrough video"
        onClick={floatVideo}
        disabled={floating}
        data-floating={floating}
      >
        <video
          ref={videoRef}
          poster={active ? "/wrapped/walkthrough-poster.jpg" : undefined}
          playsInline
          muted
          autoPlay={active}
          preload="none"
          loop
          aria-hidden="true"
        />
        {floating && <span>Playing in Picture in Picture</span>}
        {!floating && (
          <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <rect x="3" y="5" width="18" height="14" rx="2" stroke="currentColor" strokeWidth="1.7" />
            <rect x="11" y="10.5" width="7.5" height="5.5" rx="1" fill="currentColor" />
          </svg>
        )}
      </button>
      <p className={styles.hint} aria-live="polite">
        {floating || pipUnavailable ? "Open TikTok and follow the steps." : "Tap this video to float it, then open TikTok."}
      </p>
    </div>
  );
}
