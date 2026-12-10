const help = "https://help.instagram.com/181231772500920";
const how = "/articles/how-to-get-instagram-wrapped/";

export const guides = [
  {
    path: "/articles/download-instagram-data/",
    title: "How to download Instagram data for Wrapped",
    description: "Choose the right Instagram profile, export JSON without Media, and find the ZIP when it’s ready.",
    intro: "Instagram Wrapped reads the activity in your Instagram export. Use this checklist if you chose HTML, cannot find the ZIP, or opened a recap with less history than you expected.",
    body: `<h2>Choose your Instagram profile and JSON</h2>
<p>In Accounts Center, choose the Instagram profile you want to recap. Select <strong>Export to device</strong> and set the format to <strong>JSON</strong>. If you already requested HTML, start a new export in JSON.</p>
<h2>Leave out Media</h2>
<p>In <strong>Customize information</strong>, turn off <strong>Media</strong> before starting the export. The recap needs your activity records, so you can skip the photos and video files and make the download smaller.</p>
<h2>Download the ZIP when it’s ready</h2>
<p>When Instagram makes the download available, save the ZIP in Files or Downloads. Open that ZIP on the <a href="/">Instagram Wrapped homepage</a>. If the recap only covers part of the year, check the profile and date range you selected before making a new request.</p>
<p>See the <a href="${how}">video walkthrough</a> for the exact settings on your phone, or read <a href="${help}">Instagram’s export instructions</a>.</p>`,
  },
  {
    path: how,
    title: "How to get your Instagram Wrapped 2026",
    description: "Export your Instagram information as JSON, download the ZIP on your phone and turn your likes, comments and messages into a free 2026 recap by Badger.",
    intro: "Watch how to export your Instagram data, then open the ZIP on your phone to see your Wrapped.",
    walkthrough: true,
    body: `<section class="walkthrough-steps" aria-label="Instagram Wrapped steps">
<h2>1. Create an export</h2>
<p>In the Instagram app, open <strong>Settings and activity</strong>, search for <strong>download</strong>, and tap <strong>Download your information</strong>. Tap <strong>Create export</strong>, select your Instagram profile, and choose <strong>Export to device</strong>.</p>
<h2>2. Choose JSON and turn off Media</h2>
<p>Set <strong>Format</strong> to <strong>JSON</strong> and save. Open <strong>Customize information</strong>, untick <strong>Media</strong>, then save and tap <strong>Start export</strong>.</p>
<h2>3. Download the ZIP and open your Wrapped</h2>
<p>When Meta notifies you that the file is ready, download the ZIP. On the <a href="/?step=download">Instagram Wrapped file screen</a>, tap <strong>Upload my file</strong> and choose the ZIP. Your browser reads the file on your device, and Badger never receives it. See for yourself, <a href="https://github.com/oasiz-ai/tiktok-instagram-wrapped">the code is open</a>.</p>
</section>
<p>For export questions, see <a href="${help}">Meta’s download help</a>.</p>`,
  },
];

export const faq = {
  path: "/faq/",
  title: "Instagram Wrapped 2026 FAQ",
  description: "Answers about Badger's Instagram Wrapped: the export to ask for, JSON vs HTML, privacy, and which numbers are estimates.",
  intro: "A few answers before you open your file or share your recap.",
  questions: [
    ["Is there an official Instagram Wrapped?", "No. Badger makes this independent recap from the data export Instagram gives you. It is not made by, affiliated with, endorsed or sponsored by Instagram or Meta."],
    ["How do I get my Instagram Wrapped?", `Export your information from Accounts Center as JSON without media, download the ZIP when Meta emails you, and open it on the <a href="/">recap page</a>. The <a href="${how}">step-by-step guide</a> walks through each tap.`],
    ["Why JSON and not HTML?", "The HTML export is made for reading in a browser. The recap needs the JSON files. If you picked HTML, start a new export with Format set to JSON."],
    ["Which file do I pick?", "The ZIP Meta gives you. No need to unzip it. If the export came in several parts, pick the first one."],
    ["Does it show my Reels watch time?", "Not as a measured number. Instagram's export has no screen time and only about the last week of what you viewed. Minutes on Instagram are an estimate from that week and your year of likes, comments and messages, and the story says so."],
    ["Does Badger upload my Instagram data?", 'No. The file is read on your device, in your browser. It contains no password, and Badger never asks for your Instagram login. See for yourself, <a href="https://github.com/oasiz-ai/tiktok-instagram-wrapped">the code is open</a>. You decide whether to share a card.'],
    ["Is it free?", "Yes, and it opens without a Badger account."],
    ["Can I see an example first?", 'Yes. <a href="/?sample=1">Play the sample story</a>. Every name and number in it is made up.'],
  ],
};
