
function rng(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 2 ** 32;
  };
}

function stamp(at: number): string {
  const d = new Date(at);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())}`;
}

const HANDLES = ["taylorswift", "snoopdogg", "mrbeast", "selenagomez", "kimkardashian", "khaby00", "arianagrande", "justinbieber"];

const INTERESTS = [
  ["easy pasta recipe", "meal prep", "matcha at home", "crispy potatoes", "weeknight dinner"],
  ["gym motivation", "running playlist", "morning stretch", "pilates routine", "walk with me"],
  ["fit check", "outfit ideas", "thrift flip", "capsule wardrobe", "sneaker styling"],
  ["study with me", "desk setup", "book recs", "lofi playlist", "how to focus"],
  ["taylor swift", "concert outfits", "new music friday", "vinyl collection", "festival recap"],
  ["weekend trip", "packing tips", "coffee shops", "film camera", "street food"],
];

const PEAK_HOURS = [0, 7, 11, 19];

const SNITCH_SOURCES = ["Cinema City Ads", "www.snackbox.com", "Sneaker Lab Inc. Paid Media", "US Ride Share 0412", "Pizza Palace - West", "Glow Skincare Ads", "Concert Tix LLC"];
const DRAMA_TITLES = [
  "The Billionaire's Secret Twin Wife",
  "Married to the Ex-Husband's Boss",
  "The Strawberry Who Said No",
  "Revenge of the Divorced Banana",
  "My Fake Fiancé Is a Werewolf CEO",
  "The Maid Was the Heiress All Along",
];
const FRIENDS = ["kevinhart4real", "champagnepapi", "kendricklamar", "badgalriri", "therock", "zendaya", "icespice", "pascalispunk"];
const DM_EMOJI = ["😭", "😭", "😭", "💀", "😂", "🔥", "❤️", "🫶🏽"];

export function sampleExportJson(now = Date.now(), seed = Math.floor(Math.random() * 2 ** 32)): string {
  const random = rng(seed);
  const date = new Date(now);
  const year = date.getFullYear();
  const username = HANDLES[Math.floor(random() * HANDLES.length)];
  const interests = INTERESTS[Math.floor(random() * INTERESTS.length)];
  const peakHour = PEAK_HOURS[Math.floor(random() * PEAK_HOURS.length)];
  const busyMonth = Math.floor(random() * (date.getMonth() + 1));
  const baseSessions = 2 + Math.floor(random() * 3);
  const lengthScale = 0.7 + random() * 0.5;
  const likeRate = 0.04 + random() * 0.09;
  const commentRate = 1.8 + random() * 3;
  const searchRate = 0.2 + random() * 0.4;
  const watch: { Date: string; Link: string }[] = [];
  const likes: { date: string; link: string }[] = [];
  const favorites: { Date: string; Link: string }[] = [];
  const searches: { Date: string; SearchTerm: string }[] = [];
  const comments: { Date: string; Comment: string }[] = [];
  const favouriteIds = [
    "7623960213653032222",
    "7604690863469513998",
    "7616255698627726605",
    "7567576667166608654",
    "7663928175155481886",
    "7647567883568041246",
    "7676838257736371469",
    "7609328301382929695",
    ...Array.from({ length: 22 }, (_, i) => `74000000${String(i * 7919 + 13).padStart(11, "0")}`),
  ];
  let videoCounter = 0;

  for (const day = new Date(year, 0, 1); day.getTime() < now - 86400000; day.setDate(day.getDate() + 1)) {
    if (random() < 0.06) continue;
    const dayStart = day.getTime();
    const sessions = baseSessions + Math.floor(random() * 5) + (day.getMonth() === busyMonth ? 2 : 0);
    for (let s = 0; s < sessions; s += 1) {
      const pick = random();
      const hour = pick < 0.12 ? random() * 3.4 : pick < 0.75 ? peakHour + random() * 2 : 7 + random() * 16;
      let at = dayStart + hour * 3600000;
      const length = Math.round(lengthScale * Math.exp(2.8 + random() * 1.9));
      for (let v = 0; v < length; v += 1) {
        const repeat = random() < 0.005;
        const id = repeat ? favouriteIds[Math.floor(Math.pow(random(), 2.4) * favouriteIds.length)] : `74100000${String((videoCounter += 1)).padStart(11, "0")}`;
        watch.push({ Date: stamp(at), Link: `https://www.tiktokv.com/share/video/${id}/` });
        if (random() < likeRate) likes.push({ date: stamp(at), link: `https://www.tiktokv.com/share/video/${id}/` });
        if (repeat && random() < 0.3) favorites.push({ Date: stamp(at), Link: `https://www.tiktokv.com/share/video/${id}/` });
        at += (6 + random() * 34) * 1000;
      }
    }
    for (let c = Math.floor(random() * commentRate); c > 0; c -= 1) {
      comments.push({ Date: stamp(dayStart + 21 * 3600000 + c * 60000), Comment: "sample" });
    }
    if (random() < searchRate) {
      const term = interests[Math.floor(random() ** 2 * interests.length)];
      searches.push({ Date: stamp(dayStart + 20 * 3600000), SearchTerm: term });
    }
  }

  const offTikTok: { TimeStamp: string; Source: string; Event: string }[] = [];
  const events = ["Pageview", "ViewContent", "AddToCart", "Purchase", "Search"];
  for (let i = 0; i < 180 + Math.floor(random() * 300); i += 1) {
    const source = SNITCH_SOURCES[Math.floor(random() ** 1.6 * SNITCH_SOURCES.length)];
    offTikTok.push({ TimeStamp: stamp(now - random() * 300 * 86400000), Source: source, Event: events[Math.floor(random() ** 2 * events.length)] });
  }
  const dramas = DRAMA_TITLES.filter(() => random() < 0.7).map((title) => ({
    CollectionName: title,
    WatchHistory: Array.from({ length: 1 + Math.floor(random() * 6) }, () => ({ LastWatchedTime: stamp(now - random() * 200 * 86400000), MiniDramaLink: "" })),
  }));
  const chats: Record<string, { Date: string; From: string; Content: string }[]> = {};
  FRIENDS.slice().sort(() => random() - 0.5).slice(0, 5).forEach((friend, rank) => {
    const list: { Date: string; From: string; Content: string }[] = [];
    const handle = friend;
    const total = Math.round((rank === 0 ? 420 : 160 / (rank + 1)) * (0.6 + random()));
    for (let m = 0; m < total; m += 1) {
      const mine = random() < 0.5;
      const emoji = random() < 0.35 ? ` ${DM_EMOJI[Math.floor(random() ** 1.5 * DM_EMOJI.length)]}` : "";
      list.push({ Date: stamp(now - (rank === 0 ? (m / total) * 120 : random() * 300) * 86400000), From: mine ? username : handle, Content: `sample${emoji}` });
    }
    chats[`Chat History with ${handle}:`] = list;
  });

  watch.reverse();
  return JSON.stringify({
    "Direct Message": { "Direct Messages": { ChatHistory: chats } },
    Profile: { "Profile Info": { ProfileMap: { userName: username } } },
    Comment: { Comments: { CommentsList: comments.reverse() } },
    "Your Activity": {
      "Watch History": { VideoList: watch },
      "Like List": { ItemFavoriteList: likes.reverse() },
      "Favorite Videos": { FavoriteVideoList: favorites.reverse() },
      Searches: { SearchList: searches.reverse() },
      "Off TikTok Activity": { OffTikTokActivityDataList: offTikTok },
      "Mini Drama Watch History": { MiniDramaWatchHistoryData: dramas },
    },
  });
}
