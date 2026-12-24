import { useState } from "react";

const home = "https://tiktok-wrapped.com/";

export default function WrappedAbout() {
  const [shareStatus, setShareStatus] = useState("");

  async function share() {
    setShareStatus("");
    try {
      if (navigator.share) {
        await navigator.share({ title: "TikTok Wrapped 2026", url: home });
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
        <h2>About TikTok Wrapped</h2>
        <p>Your TikTok Wrapped 2026 turns your data export into a recap of your year. See how many videos you watched, your estimated watch time, your longest scroll and the hour your feed had you in a chokehold.</p>
        <p>To get your free recap, request your TikTok data in JSON format, then open the ZIP here when TikTok makes it available. The <a href="/articles/how-to-get-tiktok-wrapped/">step-by-step walkthrough</a> shows where to find the settings, and the <a href="/articles/download-tiktok-data/">download guide</a> helps if the file looks wrong or the history is missing.</p>
        <p>Watch time is an estimate based on gaps between video starts. See <a href="/articles/tiktok-watch-time/">how we count watch time</a> for an example. Your browser reads the export on your device. See for yourself, <a href="https://github.com/oasiz-ai/tiktok-instagram-wrapped">the code is open</a>. You can try the sample before opening your file, and you choose which cards to share.</p>
        <p>We compare two versions of the optional Badger invitation on iPhone. This tab remembers the version and which actions it has counted. We count views, taps and share actions in groups. Your file and recap stats stay on your device.</p>
        <p><a href="https://instagram-wrapped.com/">Go to Instagram Wrapped</a></p>
        <button type="button" onClick={share}>Share the link</button>
        <span role="status">{shareStatus}</span>
      </div>
    </details>
  );
}
