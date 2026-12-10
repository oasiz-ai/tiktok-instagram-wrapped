import { WRAPPED_DOMAIN } from "./share";

const OUT_WIDTH = 1080;
const OUT_HEIGHT = 1920;
const CONTROLS = "button, a, .tw-tap, .tw-pack-hint";
const SPREAD = 140;

type Box = { x: number; y: number; w: number; h: number };

type Item =
  | { kind: "fill"; box: Box; turn: number; alpha: number; colour: string; radius: number }
  | { kind: "css"; box: Box; turn: number; alpha: number; css: string; spread: number; fallback: string; radius: number }
  | { kind: "image"; box: Box; turn: number; alpha: number; src: string }
  | { kind: "canvas"; box: Box; alpha: number; canvas: HTMLCanvasElement }
  | { kind: "text"; x: number; y: number; w: number; h: number; alpha: number; text: string; font: string; size: number; colour: string; spaced: number[] | null };

const STRETCH: [number, string][] = [
  [50, "ultra-condensed"],
  [62.5, "extra-condensed"],
  [75, "condensed"],
  [87.5, "semi-condensed"],
  [100, "normal"],
  [112.5, "semi-expanded"],
  [125, "expanded"],
  [150, "extra-expanded"],
  [200, "ultra-expanded"],
];

function stretchWord(value: string): string {
  const percent = Number.parseFloat(value);
  if (!Number.isFinite(percent)) return "normal";
  let best = STRETCH[4];
  for (const entry of STRETCH) if (Math.abs(entry[0] - percent) < Math.abs(best[0] - percent)) best = entry;
  return best[1];
}

const clear = (colour: string) => colour === "transparent" || /rgba?\([^)]*,\s*0\)$/.test(colour) || /\/\s*0\)$/.test(colour);

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => resolve(null);
    image.src = src;
  });
}

const svgUrl = (markup: string) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(markup)}`;

const BOX_STYLES = [
  "background-color",
  "background-image",
  "background-size",
  "background-position",
  "background-repeat",
  "background-origin",
  "background-clip",
  "border-top",
  "border-right",
  "border-bottom",
  "border-left",
  "border-top-left-radius",
  "border-top-right-radius",
  "border-bottom-left-radius",
  "border-bottom-right-radius",
  "box-shadow",
  "filter",
];

function read(root: HTMLElement, origin: DOMRect, zoom: number): Item[] {
  const items: Item[] = [];
  const place = (rect: DOMRect): Box => ({ x: (rect.left - origin.left) / zoom, y: (rect.top - origin.top) / zoom, w: rect.width / zoom, h: rect.height / zoom });

  const readText = (node: Text, style: CSSStyleDeclaration, alpha: number) => {
    const content = node.data;
    if (!content.trim()) return;
    const upper = style.textTransform === "uppercase";
    const spacing = Number.parseFloat(style.letterSpacing) || 0;
    const size = Number.parseFloat(style.fontSize);
    const font = `${style.fontStyle} ${style.fontWeight} ${stretchWord(style.fontStretch)} ${size}px ${style.fontFamily}`;
    const range = document.createRange();
    type Run = { text: string; left: number; right: number; top: number; height: number; lefts: number[] };
    let run: Run | null = null;
    const flush = () => {
      if (run && run.text.trim()) {
        items.push({ kind: "text", x: run.left, y: run.top, w: run.right - run.left, h: run.height, alpha, text: run.text, font, size, colour: style.color, spaced: spacing ? run.lefts : null });
      }
      run = null;
    };
    for (let at = 0; at < content.length; at += 1) {
      range.setStart(node, at);
      range.setEnd(node, at + 1);
      const rect = range.getBoundingClientRect();
      if (rect.width === 0 && rect.height === 0) continue;
      const box = place(rect);
      if (run && Math.abs(box.y - run.top) > 2) flush();
      const letter = upper ? content[at].toUpperCase() : content[at];
      if (!run) run = { text: "", left: box.x, right: box.x, top: box.y, height: box.h, lefts: [] };
      run.text += letter;
      run.lefts.push(box.x);
      run.right = box.x + box.w - spacing;
    }
    flush();
  };

  const walk = (element: Element, alphaIn: number, turnIn: number) => {
    if (!(element instanceof HTMLElement) && !(element instanceof SVGElement)) return;
    if (element.matches(CONTROLS) || element.hasAttribute("data-no-share") || element.tagName === "IFRAME") return;
    const style = getComputedStyle(element);
    if (style.display === "none" || style.visibility === "hidden") {
      if (style.display !== "none") for (const child of Array.from(element.children)) walk(child, alphaIn, turnIn);
      return;
    }
    const alpha = alphaIn * Number.parseFloat(style.opacity || "1");
    if (alpha < 0.02) return;
    const own = style.rotate && style.rotate !== "none" ? Number.parseFloat(style.rotate) : 0;
    const turn = turnIn + (Number.isFinite(own) ? own : 0);
    const rect = element.getBoundingClientRect();
    let box = place(rect);
    if (turn !== 0 && element instanceof HTMLElement) {
      const w = element.offsetWidth;
      const h = element.offsetHeight;
      box = { x: box.x + box.w / 2 - w / 2, y: box.y + box.h / 2 - h / 2, w, h };
    }

    if (element instanceof SVGElement) {
      if (element.tagName.toLowerCase() !== "svg" || box.w < 1) return;
      const copy = element.cloneNode(true) as SVGElement;
      copy.setAttribute("xmlns", "http://www.w3.org/2000/svg");
      copy.setAttribute("width", String(box.w));
      copy.setAttribute("height", String(box.h));
      copy.setAttribute("style", `color:${style.color}`);
      items.push({ kind: "image", box, turn, alpha, src: svgUrl(new XMLSerializer().serializeToString(copy)) });
      return;
    }

    if (box.w >= 1 && box.h >= 1) {
      const borders = ["Top", "Right", "Bottom", "Left"].some((side) => Number.parseFloat(style.getPropertyValue(`border-${side.toLowerCase()}-width`)) > 0);
      const rich = style.backgroundImage !== "none" || style.boxShadow !== "none" || style.filter !== "none" || borders;
      const radius = Number.parseFloat(style.borderTopLeftRadius) || 0;
      const outside = /url\((?!["']?data:)/.test(style.backgroundImage);
      if (rich && !outside) {
        const css = BOX_STYLES.map((name) => `${name}:${style.getPropertyValue(name)}`).join(";");
        const spread = style.boxShadow !== "none" || style.filter !== "none" ? SPREAD : 0;
        items.push({ kind: "css", box, turn, alpha, css, spread, fallback: style.backgroundColor, radius });
      } else if (!clear(style.backgroundColor)) {
        items.push({ kind: "fill", box, turn, alpha, colour: style.backgroundColor, radius });
      }
    }

    if (element instanceof HTMLCanvasElement) {
      items.push({ kind: "canvas", box, alpha, canvas: element });
      return;
    }
    if (element instanceof HTMLImageElement) {
      if (element.currentSrc || element.src) items.push({ kind: "image", box, turn, alpha, src: element.currentSrc || element.src });
      return;
    }
    for (const child of Array.from(element.childNodes)) {
      if (child instanceof Text) readText(child, style, alpha);
      else if (child instanceof Element) walk(child, alpha, turn);
    }
  };

  walk(root, 1, 0);
  return items;
}

function rounded(g: CanvasRenderingContext2D, box: Box, radius: number) {
  const r = Math.min(radius, box.w / 2, box.h / 2);
  g.beginPath();
  g.moveTo(box.x + r, box.y);
  g.arcTo(box.x + box.w, box.y, box.x + box.w, box.y + box.h, r);
  g.arcTo(box.x + box.w, box.y + box.h, box.x, box.y + box.h, r);
  g.arcTo(box.x, box.y + box.h, box.x, box.y, r);
  g.arcTo(box.x, box.y, box.x + box.w, box.y, r);
  g.closePath();
}

async function cssBoxesWork(): Promise<boolean> {
  const image = await loadImage(svgUrl('<svg xmlns="http://www.w3.org/2000/svg" width="2" height="2"><foreignObject width="2" height="2"><div xmlns="http://www.w3.org/1999/xhtml" style="width:2px;height:2px;background:#f00"></div></foreignObject></svg>'));
  if (!image) return false;
  try {
    const probe = document.createElement("canvas");
    probe.width = 2;
    probe.height = 2;
    const g = probe.getContext("2d");
    if (!g) return false;
    g.drawImage(image, 0, 0);
    return g.getImageData(0, 0, 1, 1).data[0] > 200;
  } catch {
    return false;
  }
}

let embeddedFonts: Promise<string> | undefined;
function storyFonts(): Promise<string> {
  if (embeddedFonts) return embeddedFonts;
  const assets = new Map<string, Promise<string>>();
  const fontRules = Array.from(document.styleSheets).flatMap((sheet) => {
    try {
      return Array.from(sheet.cssRules).filter((rule) => rule instanceof CSSFontFaceRule);
    } catch {
      return [];
    }
  });

  embeddedFonts = Promise.all(fontRules.map(async (rule) => {
    let css = rule.cssText;
    const urls = Array.from(css.matchAll(/url\((?:"([^"]*)"|'([^']*)'|([^)]*))\)/g));
    for (const match of urls) {
      const url = new URL(match[1] ?? match[2] ?? match[3], rule.parentStyleSheet?.href ?? document.baseURI);
      if (url.protocol === "data:") continue;
      if (url.origin !== location.origin) return "";
      let asset = assets.get(url.href);
      if (!asset) {
        asset = fetch(url, { cache: "force-cache" }).then(async (response) => {
          if (!response.ok) throw new Error("Could not load the story font");
          const blob = await response.blob();
          return new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(String(reader.result));
            reader.onerror = reject;
            reader.readAsDataURL(blob);
          });
        });
        assets.set(url.href, asset);
      }
      css = css.replace(match[0], `url("${await asset}")`);
    }
    return css;
  })).then((rules) => rules.join("\n")).catch((error) => {
    embeddedFonts = undefined;
    throw error;
  });
  return embeddedFonts;
}

type SnapOptions = {
  background: (target: CanvasRenderingContext2D) => boolean;
  ground: string;
};

export async function snapPage(page: HTMLElement, options: SnapOptions): Promise<HTMLCanvasElement> {
  const canvas = document.createElement("canvas");
  canvas.width = OUT_WIDTH;
  canvas.height = OUT_HEIGHT;
  const g = canvas.getContext("2d");
  if (!g) throw new Error("Image capture is unavailable");

  const width = page.offsetWidth;
  const height = page.offsetHeight;
  const scale = Math.min(OUT_WIDTH / width, (OUT_HEIGHT - 120) / height);
  const left = (OUT_WIDTH - width * scale) / 2;
  const top = (OUT_HEIGHT - height * scale) / 2;
  const font = getComputedStyle(page).fontFamily;

  g.fillStyle = options.ground;
  g.fillRect(0, 0, OUT_WIDTH, OUT_HEIGHT);
  options.background(g);

  const origin = page.getBoundingClientRect();
  const items = read(page, origin, origin.width / width);
  try {
    const slide = await captureDom(page, width, height, scale);
    g.drawImage(slide, left, top, width * scale, height * scale);
  } catch {
    g.save();
    g.translate(left, top);
    g.scale(scale, scale);
    await paintItems(g, items, scale);
    g.restore();
  }

  g.fillStyle = "#fff";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.shadowColor = "rgba(0, 0, 0, 0.75)";
  g.shadowBlur = 16;
  g.shadowOffsetY = 2;
  g.font = `750 68px ${font}`;
  g.letterSpacing = "-1.5px";
  g.fillText(WRAPPED_DOMAIN, OUT_WIDTH / 2, 151, OUT_WIDTH - 110);
  g.font = `650 46px ${font}`;
  g.letterSpacing = "-0.6px";
  g.fillText("gobadger.app", OUT_WIDTH / 2, OUT_HEIGHT - 158, OUT_WIDTH - 110);
  return canvas;
}

export async function snapCard(card: HTMLElement): Promise<HTMLCanvasElement> {
  const width = card.offsetWidth;
  const height = card.offsetHeight;
  const scale = OUT_WIDTH / width;
  const canvas = document.createElement("canvas");
  canvas.width = OUT_WIDTH;
  canvas.height = Math.round(height * scale);
  const g = canvas.getContext("2d");
  if (!g) throw new Error("Image capture is unavailable");

  const radius = Number.parseFloat(getComputedStyle(card).borderTopLeftRadius) || 0;
  rounded(g, { x: 0, y: 0, w: canvas.width, h: canvas.height }, radius * scale);
  g.clip();

  const origin = card.getBoundingClientRect();
  const items = read(card, origin, origin.width / width);
  try {
    const image = await captureDom(card, width, height, scale);
    g.drawImage(image, 0, 0, canvas.width, canvas.height);
  } catch {
    g.scale(scale, scale);
    await paintItems(g, items, scale);
  }
  return canvas;
}

async function captureDom(element: HTMLElement, width: number, height: number, scale: number) {
  const [{ domToCanvas }, cssText] = await Promise.all([import("modern-screenshot"), storyFonts()]);
  const canvas = await domToCanvas(element, {
    width,
    height,
    scale,
    font: { cssText },
    style: { position: "relative", inset: "auto", transform: "none", opacity: "1" },
    filter: (node) => !(node instanceof HTMLIFrameElement),
    onCloneEachNode: (node) => {
      if (node instanceof HTMLElement && node.matches(CONTROLS)) node.style.visibility = "hidden";
    },
    timeout: 5000,
  });
  canvas.getContext("2d")?.getImageData(0, 0, 1, 1);
  return canvas;
}

async function paintItems(g: CanvasRenderingContext2D, items: Item[], k: number): Promise<void> {
  await document.fonts.ready;
  const css = items.some((item) => item.kind === "css") ? await cssBoxesWork() : false;
  const sources = new Map<string, Promise<HTMLImageElement | null>>();
  const picture = (src: string) => {
    let pending = sources.get(src);
    if (!pending) {
      pending = loadImage(src);
      sources.set(src, pending);
    }
    return pending;
  };
  const boxImage = (item: Extract<Item, { kind: "css" }>) => {
    const w = item.box.w + item.spread * 2;
    const h = item.box.h + item.spread * 2;
    const inner = `<div xmlns="http://www.w3.org/1999/xhtml" style="position:absolute;left:${item.spread}px;top:${item.spread}px;width:${item.box.w}px;height:${item.box.h}px;box-sizing:border-box;${item.css.replace(/"/g, "'")}"></div>`;
    return svgUrl(`<svg xmlns="http://www.w3.org/2000/svg" width="${Math.ceil(w * k)}" height="${Math.ceil(h * k)}" viewBox="0 0 ${w} ${h}"><foreignObject x="0" y="0" width="${w}" height="${h}"><div xmlns="http://www.w3.org/1999/xhtml" style="position:relative;width:${w}px;height:${h}px">${inner}</div></foreignObject></svg>`);
  };
  for (const item of items) {
    if (item.kind === "image") void picture(item.src);
    if (item.kind === "css" && css) void picture(boxImage(item));
  }

  const turned = (box: Box, turn: number, draw: (at: Box) => void) => {
    if (!turn) return draw(box);
    g.save();
    g.translate(box.x + box.w / 2, box.y + box.h / 2);
    g.rotate((turn * Math.PI) / 180);
    draw({ x: -box.w / 2, y: -box.h / 2, w: box.w, h: box.h });
    g.restore();
  };
  for (const item of items) {
    g.globalAlpha = item.alpha;
    if (item.kind === "fill" || (item.kind === "css" && !css)) {
      const colour = item.kind === "fill" ? item.colour : item.fallback;
      if (clear(colour)) continue;
      g.fillStyle = colour;
      turned(item.box, item.turn, (at) => {
        rounded(g, at, item.radius);
        g.fill();
      });
    } else if (item.kind === "css") {
      const image = await picture(boxImage(item));
      if (image) turned(item.box, item.turn, (at) => g.drawImage(image, at.x - item.spread, at.y - item.spread, at.w + item.spread * 2, at.h + item.spread * 2));
    } else if (item.kind === "image") {
      const image = await picture(item.src);
      if (image) turned(item.box, item.turn, (at) => g.drawImage(image, at.x, at.y, at.w, at.h));
    } else if (item.kind === "canvas") {
      if (item.canvas.width > 0 && item.canvas.height > 0) g.drawImage(item.canvas, item.box.x, item.box.y, item.box.w, item.box.h);
    } else {
      g.font = item.font;
      g.fillStyle = item.colour;
      g.textBaseline = "alphabetic";
      g.textAlign = "left";
      const metrics = g.measureText("Hg");
      const rise = metrics.fontBoundingBoxAscent || item.size * 0.8;
      const drop = metrics.fontBoundingBoxDescent || item.size * 0.2;
      const baseline = item.y + (item.h * rise) / (rise + drop);
      if (item.spaced) {
        for (let at = 0; at < item.text.length; at += 1) g.fillText(item.text[at], item.spaced[at], baseline);
      } else {
        const measured = g.measureText(item.text).width;
        const fit = measured > 0 && item.w > 0 ? item.w / measured : 1;
        g.save();
        g.translate(item.x, baseline);
        if (Math.abs(fit - 1) < 0.2) g.scale(fit, 1);
        g.fillText(item.text, 0, 0);
        g.restore();
      }
    }
  }
  g.globalAlpha = 1;
}
