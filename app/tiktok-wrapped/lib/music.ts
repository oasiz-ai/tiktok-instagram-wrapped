
import type { Song } from "./songs";

const SILENCE = (() => {
  const bytes = new Uint8Array(44 + 800);
  const view = new DataView(bytes.buffer);
  const text = (at: number, value: string) => value.split("").forEach((letter, index) => view.setUint8(at + index, letter.charCodeAt(0)));
  text(0, "RIFF");
  view.setUint32(4, 36 + 800, true);
  text(8, "WAVEfmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, 8000, true);
  view.setUint32(28, 16000, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  text(36, "data");
  view.setUint32(40, 800, true);
  return bytes;
})();
const VOLUME = 0.85;

let player: HTMLAudioElement | null = null;
let awake = false;
let current: Song | null = null;
let turn = 0;

function element(): HTMLAudioElement {
  if (!player) {
    player = new Audio();
    player.preload = "auto";
    player.volume = VOLUME;
  }
  return player;
}

export function wakeMusic(): void {
  if (awake) return;
  awake = true;
  const audio = element();
  if (current) return;
  const address = URL.createObjectURL(new Blob([SILENCE], { type: "audio/wav" }));
  audio.loop = false;
  audio.src = address;
  audio
    .play()
    .catch(() => {
      awake = false;
    })
    .finally(() => window.setTimeout(() => URL.revokeObjectURL(address), 1000));
}

export async function playMusic(song: Song): Promise<boolean> {
  const audio = element();
  const mine = ++turn;
  if (current !== song) {
    current = song;
    audio.loop = song.loop !== false;
    audio.src = song.src;
  } else if (audio.ended) {
    return true;
  }

  try {
    await audio.play();
    return true;
  } catch (error) {
    return mine !== turn || !(error instanceof DOMException && error.name === "NotAllowedError");
  }
}

export function pauseMusic(): void {
  turn += 1;
  player?.pause();
}

export function stopMusic(): void {
  pauseMusic();
  current = null;
}
