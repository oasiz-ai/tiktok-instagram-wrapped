"use client";

import { useRef } from "react";
import Walkthrough from "./Walkthrough";

const previousSteps = ["open", "request", "download", "pending", "waiting"];

export function shouldOpenFileGuide() {
  const step = new URLSearchParams(window.location.search).get("step");
  if (step && previousSteps.includes(step)) return true;
  const saved = window.localStorage.getItem("ig-step");
  return saved !== null && previousSteps.includes(saved);
}

type Props = {
  active: boolean;
  error?: string;
  onBack: () => void;
  onOpen: (file: File) => void;
  onDemo: () => void;
};

export default function FileGuide({ active, error, onBack, onOpen, onDemo }: Props) {
  const input = useRef<HTMLInputElement>(null);

  return (
    <>
      <i className="tw-guide-shade" aria-hidden="true" />
      <button type="button" className="tw-guide-back tw-icon" aria-label="Back to homepage" onClick={onBack}>
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M15 5l-7 7 7 7" />
        </svg>
      </button>
      <div
        className="tw-guide"
        onDragOver={(event) => event.preventDefault()}
        onDrop={(event) => {
          event.preventDefault();
          const file = event.dataTransfer.files[0];
          if (file) onOpen(file);
        }}
      >
        <header className="tw-guide-intro">
          <h2>Open your Instagram export to see your Wrapped.</h2>
          <p>Your file is read right here on your phone. It&apos;s never uploaded or sent to a server, and we never see it. We never ask for your password. See for yourself, <a href="https://github.com/oasiz-ai/tiktok-instagram-wrapped">the code is open</a>.</p>
        </header>

        <Walkthrough active={active} />

        <input
          ref={input}
          type="file"
          accept=".zip,application/zip"
          hidden
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) onOpen(file);
            event.target.value = "";
          }}
        />
        <a className="tw-pill tw-pill-wide tw-guide-site" data-tone="ghost" href="https://accountscenter.instagram.com/info_and_permissions/dyi/" target="_blank" rel="noreferrer">
          Open Instagram&apos;s data download page
        </a>
        <button type="button" className="tw-pill tw-pill-wide tw-guide-upload" data-tone="white" onClick={() => input.current?.click()}>
          Open my file
        </button>
        {error && <p className="tw-error" role="alert">{error}</p>}

        <footer className="tw-guide-footer">
          <button type="button" className="tw-pill tw-pill-wide" data-tone="ghost" onClick={onDemo}>
            <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
              <path d="M5 2.9v10.2a.6.6 0 0 0 .9.52l8.1-5.1a.6.6 0 0 0 0-1.04L5.9 2.38A.6.6 0 0 0 5 2.9Z" />
            </svg>
            Play the demo
          </button>
          <p className="tw-legal">Unofficial. Not affiliated with Instagram or Meta.</p>
        </footer>
      </div>
    </>
  );
}
