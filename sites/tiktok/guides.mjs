const help = "https://support.tiktok.com/en/account-and-privacy/personalized-ads-and-data/requesting-your-data";
const how = "/articles/how-to-get-tiktok-wrapped/";
const file = "/articles/download-tiktok-data/";
const time = "/articles/tiktok-watch-time/";

export const guides = [
  {
    path: how,
    title: "How to get your TikTok Wrapped 2026",
    description: "Request your TikTok data, open the ZIP on your phone and turn your watch history into a free 2026 recap by Badger.",
    intro: "Watch how to request your TikTok data, then open the file on your phone to see your Wrapped.",
    walkthrough: true,
    body: `<section class="walkthrough-steps" aria-label="TikTok Wrapped steps">
<h2>1. Request your TikTok data</h2>
<p>In TikTok, go to <strong>Profile → Menu → Settings and privacy → Account → Download your data</strong>. Set the format to <strong>JSON</strong>, tap <strong>Select all</strong>, then tap <strong>Request data</strong>.</p>
<h2>2. Download your file</h2>
<p>Once TikTok has prepared the export, return to the <strong>Download data</strong> tab and tap <strong>Download</strong>. Save the ZIP in Files so you can find it again.</p>
<h2>3. Open your Wrapped</h2>
<p>On the <a href="/?step=download">TikTok Wrapped file screen</a>, tap <strong>Upload my file</strong> and choose the ZIP or the extracted JSON. Your browser reads the file on your device, and Badger never receives it. See for yourself, <a href="https://github.com/oasiz-ai/tiktok-instagram-wrapped">the code is open</a>.</p>
</section>
<p><a href="${file}">Troubleshoot your TikTok data download</a> if you can’t find or open the file.</p>`,
  },
  {
    path: file,
    title: "How to download TikTok data for Wrapped",
    description: "Find the TikTok data download, choose JSON, locate your ZIP on your phone and fix common watch-history errors.",
    intro: "To make a recap, you need the data export from the TikTok account you watched on. A video you saved to your camera roll contains one clip. The export contains dated activity across the account.",
    body: `<h2>Choose JSON and include activity</h2>
<p>In the TikTok app, follow <strong>Profile → Menu → Settings and privacy → Account → Download your data</strong>. In the request tab, choose JSON and include Your activity. If a previous export was missing history, select all data categories for the new request. Submit it from the account you want to recap.</p>
<h2>Where did the ZIP go?</h2>
<p>When TikTok finishes preparing the request, return to its download tab. On iPhone, open Files and look in Downloads under iCloud Drive or On My iPhone, depending on where you saved it. On Android, open the Downloads folder in your file manager. If you extracted the archive, look for a user-data file ending in <strong>.json</strong>.</p>
<h2>My request still says pending</h2>
<p>TikTok prepares the export. Its <a href="${help}">data download help</a> explains how to check the request. You can leave that screen and come back later. While you wait, <a href="/?sample=1&amp;page=months">try the sample month-by-month chart</a>.</p>
<h2>My file won’t open</h2>
<ul><li><strong>“There’s no JSON file in this ZIP.”</strong> Request a new export in JSON format. Renaming a TXT file leaves its contents unchanged.</li>
<li><strong>“We couldn’t find your watch history.”</strong> Check the account and request an export with activity included. Likes and favorites alone can’t tell you when each video played.</li>
<li><strong>The ZIP looks damaged.</strong> Download it again. If your device can unzip it, try opening the user-data JSON directly.</li></ul>
<p>When the file is ready, <a href="${how}">follow the steps to get your Wrapped</a>.</p>`,
  },
  {
    path: time,
    title: "How TikTok Wrapped estimates your watch time",
    description: "See how Badger turns TikTok watch-history timestamps into estimated minutes, sessions and peak hours, with a worked example.",
    intro: "TikTok’s watch history tells Badger when a video began. It doesn’t say how many seconds you watched before swiping away. The recap estimates viewing time from the gaps between videos.",
    body: `<h2>What counts as a session?</h2>
<p>A gap of up to five minutes between two starts counts toward viewing time. A longer break ends that session. Badger assigns 15 seconds to its final video because there’s no next swipe to measure against. Those 15 seconds are an estimate.</p>
<h2>A three-video example</h2>
<table><caption>Three starts in one watch session</caption><thead><tr><th scope="col">Video started</th><th scope="col">Time counted</th></tr></thead><tbody><tr><td>8:00:00 p.m.</td><td>20 seconds to the next video</td></tr><tr><td>8:00:20 p.m.</td><td>45 seconds to the next video</td></tr><tr><td>8:01:05 p.m.</td><td>15 seconds for the final video</td></tr></tbody></table>
<p>If the next video starts at 8:15 p.m., it starts a new session. The first three add up to <strong>80 seconds</strong>. The long break doesn’t add another 14 minutes to the total.</p>
<h2>Why your phone’s Screen Time can differ</h2>
<p>Reading comments, editing a post or leaving TikTok open can use app time without generating another video start. An export can also have gaps. Use the recap to explore viewing patterns. Use your device’s app usage report when you want time spent across the whole app.</p>
<h2>Which dates does the recap cover?</h2>
<p>Badger first looks for views from January 1 of the current year through today. With fewer than 50 entries, it looks back 365 days. If that window is empty, it uses the available watch history. A sparse export can therefore produce a recap that includes older entries.</p>
<p><a href="/?sample=1&amp;page=minutes">Preview the watch-time screen</a>, or <a href="${how}">make a recap with your own history</a>.</p>`,
  },
];

export const faq = {
  path: "/faq/",
  title: "TikTok Wrapped 2026 FAQ",
  description: "Answers about Badger’s TikTok Wrapped, supported files, missing watch history, privacy, Instagram data and watch-time estimates.",
  intro: "A few answers before you open your file or share your recap.",
  questions: [
    ["Is this TikTok Wrapped made by TikTok?", "Badger makes this independent recap. It uses the data export available to your TikTok account. TikTok does not sponsor or endorse Badger’s tool."],
    ["How do I get my TikTok Wrapped?", `Request your TikTok data in JSON format, download the ZIP when it’s ready and open it on the <a href="/">recap page</a>. The <a href="${how}">step-by-step guide</a> walks through each tap.`],
    ["Is it free? Do I need a Badger account?", "The recap is free and opens without a Badger account. You use your TikTok login on TikTok itself to request the export."],
    ["Can I see an example before opening my data?", 'Yes. <a href="/?sample=1">Play the sample story</a> to see how the cards work. The numbers in that story come from a made-up export.'],
    ["Can I use a ZIP, JSON or TXT file?", `Open the original ZIP containing JSON or the extracted user-data JSON. If you chose TXT when requesting the file, request it again as JSON. The <a href="${file}">download guide</a> explains the common file errors.`],
    ["Does Badger upload my TikTok history?", 'The file is read on your device. Badger does not upload your export. See for yourself, <a href="https://github.com/oasiz-ai/tiktok-instagram-wrapped">the code is open</a>. The story can load video players from TikTok to play clips from your recap. You decide whether to share a card.'],
    ["Why is my watch time different from Screen Time?", `Badger estimates minutes from the starts of videos in your watch history. Your phone measures app use, including activities such as writing comments. See <a href="${time}">the calculation with a three-video example</a>.`],
    ["Can I get an Instagram Wrapped too?", 'Yes. Use <a href="https://instagram-wrapped.com/">Instagram Wrapped</a> with your Instagram export. For this TikTok recap, use the export from your TikTok account.'],
  ],
};
