"use client";

import { useEffect, useRef, useState } from "react";
import { WRAPPED_URL } from "./share";

export default function SharePreview({ file, onClose, onAction }: { file: File; onClose: () => void; onAction?: (kind: "shared" | "save" | "copied") => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const link = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState("");
  const [feedback, setFeedback] = useState("");
  const payload = { files: [file], url: WRAPPED_URL };
  const canShare = typeof navigator.share === "function" && navigator.canShare?.(payload);

  useEffect(() => {
    const url = URL.createObjectURL(file);
    const panel = dialog.current;
    setPreview(url);
    panel?.showModal();
    return () => {
      panel?.close();
      URL.revokeObjectURL(url);
    };
  }, [file]);

  const share = async () => {
    try {
      await navigator.share(payload);
      onAction?.("shared");
    } catch (error) {
      if (!(error instanceof DOMException && error.name === "AbortError")) {
        setFeedback("Save the image or copy the link to share it.");
      }
    }
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(WRAPPED_URL);
      onAction?.("copied");
      setFeedback("Link copied");
    } catch {
      link.current?.focus();
      link.current?.select();
      setFeedback("Copy the selected link.");
    }
  };

  return (
    <dialog
      ref={dialog}
      className="tw-share-preview"
      aria-labelledby="tw-share-preview-title"
      onCancel={(event) => { event.preventDefault(); onClose(); }}
    >
      <header>
        <h2 id="tw-share-preview-title">Share your story</h2>
        <button className="tw-icon" type="button" aria-label="Close share preview" onClick={onClose}>
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
            <path d="m5 5 10 10m0-10L5 15" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </button>
      </header>
      {preview && <img className="tw-share-preview-image" src={preview} alt="Your slide as a story image" />}
      <div className="tw-share-preview-actions">
        {canShare && <button type="button" className="tw-pill" data-tone="white" onClick={share}>Share image and link</button>}
        {preview && <a className="tw-pill" data-tone={canShare ? "ghost" : "white"} href={preview} onClick={() => onAction?.("save")} download={file.name}>Save image</a>}
      </div>
      <div className="tw-share-preview-link">
        <input ref={link} aria-label="Story link" value={WRAPPED_URL} readOnly />
        <button type="button" onClick={copy}>Copy link</button>
      </div>
      <p className="tw-share-preview-status" role="status">{feedback}</p>
    </dialog>
  );
}
