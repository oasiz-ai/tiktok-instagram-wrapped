
function rng(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 2 ** 32;
  };
}

const HANDLES = ["taylorswift", "snoopdogg", "mrbeast", "selenagomez", "kimkardashian", "khaby00", "arianagrande", "justinbieber"];
const FRIENDS = ["kevinhart4real", "champagnepapi", "kendricklamar", "badgalriri", "therock", "zendaya", "icespice", "pascalispunk"];
const ACCOUNTS = ["foodie.daily", "gymtok.reels", "fitcheck.club", "booknook", "citywalks", "lofi.rooms", "memes.inc", "travel.notes", "pasta.queen", "run.club"];
const INTERESTS = [
  ["easy pasta recipe", "meal prep", "matcha at home", "crispy potatoes", "weeknight dinner"],
  ["gym motivation", "running playlist", "morning stretch", "pilates routine", "walk with me"],
  ["fit check", "outfit ideas", "thrift flip", "capsule wardrobe", "sneaker styling"],
  ["study with me", "desk setup", "book recs", "lofi playlist", "how to focus"],
  ["concert outfits", "new music friday", "vinyl collection", "festival recap", "taylor swift"],
];
const PEAK_HOURS = [0, 8, 12, 21];

export function sampleExportFiles(now = Date.now(), seed = Math.floor(Math.random() * 2 ** 32)): Map<string, string> {
  const random = rng(Math.imul(seed ^ 0x9e3779b9, 2654435761));
  random();
  const date = new Date(now);
  const year = date.getFullYear();
  const username = HANDLES[Math.floor(random() * HANDLES.length)];
  const myName = username;
  const interests = INTERESTS[Math.floor(random() * INTERESTS.length)];
  const peakHour = PEAK_HOURS[Math.floor(random() * PEAK_HOURS.length)];
  const busyMonth = Math.floor(random() * (date.getMonth() + 1));
  const likeRate = 0.06 + random() * 0.08;
  const sendRate = 0.015 + random() * 0.03;
  const commentRate = 0.004 + random() * 0.01;
  const friends = FRIENDS.slice().sort(() => random() - 0.5).slice(0, 5);

  const s = (at: number) => Math.floor(at / 1000);
  const likes: unknown[] = [];
  const comments: unknown[] = [];
  const storyLikes: unknown[] = [];
  const viewed: unknown[] = [];
  const storiesViewed: unknown[] = [];
  const adsViewed: unknown[] = [];
  const searches: unknown[] = [];
  const threads = new Map<string, { sender_name: string; timestamp_ms: number; share?: { link: string }; content?: string }[]>();
  friends.forEach((friend) => threads.set(friend, []));

  for (const day = new Date(year, 0, 1); day.getTime() < now - 86400000; day.setDate(day.getDate() + 1)) {
    if (random() < 0.05) continue;
    const dayStart = day.getTime();
    const sessions = 2 + Math.floor(random() * 5) + (day.getMonth() === busyMonth ? 2 : 0);
    for (let k = 0; k < sessions; k += 1) {
      const pick = random();
      const hour = pick < 0.12 ? random() * 3.4 : pick < 0.72 ? peakHour + random() * 2 : 7 + random() * 16;
      let at = dayStart + hour * 3600000;
      const length = Math.round(Math.exp(2.7 + random() * 1.8));
      for (let r = 0; r < length; r += 1) {
        const account = ACCOUNTS[Math.floor(Math.pow(random(), 1.8) * ACCOUNTS.length)];
        const link = `https://www.instagram.com/reel/DEMO${Math.floor(random() * 1e8).toString(36)}/`;
        if (now - at < 10 * 86400000) viewed.push({ string_map_data: { Author: { value: account }, Time: { timestamp: s(at) } } });
        if (now - at < 10 * 86400000 && random() < 0.12) adsViewed.push({ timestamp: s(at), label_values: [] });
        if (now - at < 30 * 86400000 && random() < 0.25) storiesViewed.push({ timestamp: s(at), label_values: [] });
        if (random() < likeRate) likes.push({ title: account, string_list_data: [{ href: link, value: "ð\u009f\u0091\u008d", timestamp: s(at) }] });
        if (random() < sendRate) {
          const friend = friends[Math.floor(Math.pow(random(), 2) * friends.length)];
          threads.get(friend)?.push({ sender_name: myName, timestamp_ms: Math.round(at), share: { link } });
          if (random() < 0.4) threads.get(friend)?.push({ sender_name: friend, timestamp_ms: Math.round(at) + 600000, content: "lol" });
        }
        if (random() < commentRate) comments.push({ string_map_data: { Comment: { value: "so real" }, "Media Owner": { value: account }, Time: { timestamp: s(at) } } });
        at += (8 + random() * 22) * 1000;
      }
      if (random() < 0.35) storyLikes.push({ title: friends[Math.floor(random() * friends.length)], string_list_data: [{ timestamp: s(at) }] });
    }
    if (random() < 0.08) {
      const term = interests[Math.floor(random() ** 2 * interests.length)];
      searches.push({ string_map_data: { Search: { value: term }, Time: { timestamp: s(dayStart + 20 * 3600000) } } });
    }
  }

  const chatEmoji = ["😭", "😭", "😭", "💀", "😂", "🫶🏽", "🔥", "❤️"];
  friends.forEach((friend, rank) => {
    const total = Math.round((rank === 0 ? 380 : 140 / (rank + 1)) * (0.6 + random()));
    for (let m = 0; m < total; m += 1) {
      const at = Math.round(now - (rank === 0 ? (m / total) * 110 : random() * 300) * 86400000);
      const mine = random() < 0.5;
      const emoji = random() < 0.35 ? ` ${chatEmoji[Math.floor(random() ** 1.5 * chatEmoji.length)]}` : "";
      const message: { sender_name: string; timestamp_ms: number; content: string; reactions?: { reaction: string; actor: string }[] } = { sender_name: mine ? myName : friend, timestamp_ms: at, content: `sample${emoji}` };
      if (!mine && random() < 0.2) message.reactions = [{ reaction: random() < 0.7 ? "❤" : "😂", actor: myName }];
      threads.get(friend)?.push(message);
    }
    threads.get(friend)?.sort((a, b) => a.timestamp_ms - b.timestamp_ms);
  });

  const files = new Map<string, string>();
  const snitchSources = ["Cinema City", "SnackBox", "Sneaker Lab", "Ride Share", "Pizza Palace", "Glow Skincare", "Concert Tix"];
  files.set(
    "apps_and_websites_off_of_instagram/apps_and_websites/your_activity_off_meta_technologies.json",
    JSON.stringify(
      snitchSources.map((source, index) => ({
        title: source,
        label_values: [
          { label: "ID", value: String(index) },
          {
            label: "Events",
            vec: Array.from({ length: Math.round(40 / (index + 1) + random() * 10) }, () => ({
              dict: [
                { label: "Event", value: random() < 0.2 ? "PURCHASE" : "PAGE_VIEW" },
                { label: "Received on", timestamp_value: s(now - random() * 300 * 86400000) },
              ],
            })),
          },
        ],
      })),
    ),
  );
  files.set(
    "your_instagram_activity/ai/interest_categories.json",
    JSON.stringify(["cooking and easy recipes", "live music and concerts", "running and fitness challenges"].map((line) => ({ timestamp: s(now), label_values: [{ label: "Interest", value: `The user might be interested in ${line}` }] }))),
  );
  files.set("personal_information/information_about_you/locations_of_interest.json", JSON.stringify({ label_values: [{ label: "Locations of interest", vec: [{ value: "Austin, Texas" }, { value: "Texas" }] }] }));
  files.set("ads_information/instagram_ads_and_businesses/other_categories_used_to_reach_you.json", JSON.stringify({ label_values: [{ label: "Name", vec: [{ value: "Frequent Travelers" }, { value: "Technology early adopters" }] }] }));
  files.set(
    "personal_information/personal_information/personal_information.json",
    JSON.stringify({ profile_user: [{ string_map_data: { Username: { value: username }, Name: { value: myName } } }] }),
  );
  files.set("your_instagram_activity/likes/liked_posts.json", JSON.stringify({ likes_media_likes: likes.reverse() }));
  files.set("your_instagram_activity/comments/post_comments_1.json", JSON.stringify(comments.reverse()));
  files.set("your_instagram_activity/story_interactions/story_likes.json", JSON.stringify({ story_activities_story_likes: storyLikes.reverse() }));
  files.set("logged_information/recent_searches/word_or_phrase_searches.json", JSON.stringify({ searches_keyword: searches.reverse() }));
  files.set("ads_information/ads_and_topics/ads_viewed.json", JSON.stringify(adsViewed.reverse()));
  files.set("your_instagram_activity/story_interactions/stories_viewed.json", JSON.stringify(storiesViewed.reverse()));
  files.set("ads_information/ads_and_topics/videos_watched.json", JSON.stringify({ impressions_history_videos_watched: viewed.reverse() }));
  Array.from(threads.entries()).forEach(([friend, messages], index) => {
    files.set(
      `your_instagram_activity/messages/inbox/${friend.toLowerCase()}_${1000 + index}/message_1.json`,
      JSON.stringify({ participants: [{ name: friend }, { name: myName }], messages: messages.reverse(), title: friend }),
    );
  });
  return files;
}
