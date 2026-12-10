import { useState } from "react";

const home = "https://instagram-wrapped.com/";

export default function WrappedAbout() {
  const [shareStatus, setShareStatus] = useState("");

  async function share() {
    setShareStatus("");
    try {
      if (navigator.share) {
        await navigator.share({ title: "Instagram Wrapped 2026", url: home });
      } else {
        await navigator.clipboard.writeText(home);
        setShareStatus("Link copied");
      }
    } catch (error) {
      if (!(error instanceof Error && error.name === "AbortError")) {
        setShareStatus("Couldn’t share. Copy the address from your browser.");
      }
    }
  }

  return (
    <details className="tw-about">
      <summary>About</summary>
      <div className="tw-about-panel">
        <h2>About Instagram Wrapped</h2>
        <p>Your Instagram Wrapped 2026 turns your Instagram export into a recap of your year. See your likes, the friends who got your Reels, when you were most active, and what your double-taps say about your Instagram type.</p>
        <p>To get your free recap, open Accounts Center and create an Instagram export for your device. Choose JSON, leave out Media, and open the ZIP here when it’s ready. If your file is too big or won’t open, see the <a href="/articles/download-instagram-data/">download and file help</a>.</p>
        <p>Badger uses the activity included in your export. If your export covers only part of the year, your recap reflects the data available. Any time-spent figure is an estimate. Your browser reads the file on your device. See for yourself, <a href="https://github.com/oasiz-ai/tiktok-instagram-wrapped">the code is open</a>. You can preview the sample and choose which stats you want to share.</p>
        <p><a href="https://tiktok-wrapped.com/">Go to TikTok Wrapped</a></p>
        <button type="button" onClick={share}>Share the link</button>
        <span role="status">{shareStatus}</span>
      </div>
    </details>
  );
}
