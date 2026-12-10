type Song = {
  src: string;
  label: string;
  link: string;
  loop?: false;
};

export const SONGS = {
  ariana: {
    src: "/wrapped/audio/ariana-grande.m4a",
    label: "hate that i made you love me · Ariana Grande",
    link: "https://music.apple.com/us/album/hate-that-i-made-you-love-me/1895420874?i=6763656725",
  },
  stateside: {
    src: "/wrapped/audio/stateside.m4a",
    label: "Stateside · PinkPantheress",
    link: "https://music.apple.com/us/album/stateside/1806614239?i=1806614783",
  },
  saxophone: {
    src: "/wrapped/audio/the-saxophones-getting-louder.mp3",
    label: "The saxophones are getting louder · Stanley Clarke",
    link: "https://music.apple.com/us/album/black-on-black-crime/281094352?i=281094432",
  },
  raindance: {
    src: "/wrapped/audio/raindance.m4a",
    label: "Raindance · Dave & Tems",
    link: "https://music.apple.com/us/album/raindance/1847992481?i=1847992612",
  },
  purpleRain: {
    src: "/wrapped/audio/purple-rain.m4a",
    label: "Purple Rain · Prince & The Revolution",
    link: "https://www.youtube.com/watch?v=6lsueAsCTnM",
  },
  dancin: {
    src: "/wrapped/audio/dancin-krono-remix.m4a",
    label: "Dancin (Krono Remix) · Aaron Smith",
    link: "https://www.tiktok.com/@kyunavi07/video/7716916542134373650",
  },
  drama: {
    src: "/wrapped/audio/mini-drama.mp3",
    label: "The mini drama sound",
    link: "https://www.youtube.com/shorts/k9pYBeJTBQ8",
  },
  outro: {
    src: "/wrapped/audio/outro.m4a",
    label: "Outro · M83",
    link: "https://www.youtube.com/watch?v=1cEy4UyYHI0",
    loop: false,
  },
} satisfies Record<string, Song>;

export type TrackId = keyof typeof SONGS;
export type { Song };
