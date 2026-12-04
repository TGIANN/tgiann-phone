import { useEffect, useState } from "react";
import frameImg from "@/assets/frame.webp";
import frameOpenImg from "@/assets/frame-open.webp";
import {
  SIDE_BUTTONS,
  type SideButtonId,
} from "@/components/sideButtons/sideButtonGeometry";

/** Frame art in one color: the frame image and the side button sprites. */
export interface FrameArt {
  frame: string;
  frameOpen: string;
  sides: Record<SideButtonId, string>;
}

/** The art is dark graphite: it is brightened by this factor before a color multiplies it, or every color would end up near black. */
export const FRAME_TINT_LIFT = 2.2;

/** Ready-made colors, "" = the graphite of the art itself. */
export const FRAME_PRESETS: { id: string; color: string }[] = [
  { id: "NATURAL", color: "" },
  { id: "SILVER", color: "#EEF0F3" },
  { id: "BLACK", color: "#55565C" },
  { id: "MIDNIGHT", color: "#3E4658" },
  { id: "DEEP_BLUE", color: "#4D6C9E" },
  { id: "SAGE", color: "#B3C6A4" },
  { id: "DESERT", color: "#E6C6A2" },
  { id: "GOLD", color: "#F0D9A0" },
  { id: "ORANGE", color: "#FF8A3D" },
  { id: "RED", color: "#DE4F55" },
  { id: "PINK", color: "#F5BFD0" },
  { id: "LAVENDER", color: "#C9B9F2" },
];

const NATURAL: FrameArt = {
  frame: frameImg,
  frameOpen: frameOpenImg,
  sides: Object.fromEntries(SIDE_BUTTONS.map((b) => [b.id, b.src])) as Record<
    SideButtonId,
    string
  >,
};
const CACHE_MAX = 6;
const cache = new Map<string, Promise<FrameArt>>();
const images = new Map<string, Promise<HTMLImageElement>>();

function loadImage(src: string) {
  let found = images.get(src);
  if (!found) {
    const img = new Image();
    img.src = src;
    found = img.decode().then(() => img);
    images.set(src, found);
  }
  return found;
}

/** Metal in the color: multiply keeps the shading of the art, a little of the original comes back as sheen, the art's alpha cuts it out. */
async function tint(src: string, color: string): Promise<string> {
  const img = await loadImage(src);
  const canvas = document.createElement("canvas");
  canvas.width = img.naturalWidth;
  canvas.height = img.naturalHeight;
  const ctx = canvas.getContext("2d");
  if (!ctx) return src;
  const drawLifted = () => {
    ctx.filter = `brightness(${FRAME_TINT_LIFT})`;
    ctx.drawImage(img, 0, 0);
    ctx.filter = "none";
  };
  drawLifted();
  ctx.globalCompositeOperation = "multiply";
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.globalCompositeOperation = "screen";
  ctx.globalAlpha = 0.18;
  drawLifted();
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = "destination-in";
  ctx.drawImage(img, 0, 0);
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/webp", 0.92),
  );
  return blob ? URL.createObjectURL(blob) : src;
}

async function build(color: string): Promise<FrameArt> {
  const [frame, frameOpen, ...sides] = await Promise.all([
    tint(frameImg, color),
    tint(frameOpenImg, color),
    ...SIDE_BUTTONS.map((b) => tint(b.src, color)),
  ]);
  return {
    frame,
    frameOpen,
    sides: Object.fromEntries(
      SIDE_BUTTONS.map((b, i) => [b.id, sides[i]]),
    ) as Record<SideButtonId, string>,
  };
}

function release(art: FrameArt) {
  for (const url of [art.frame, art.frameOpen, ...Object.values(art.sides)])
    if (url.startsWith("blob:")) URL.revokeObjectURL(url);
}

function artFor(color: string): Promise<FrameArt> {
  let found = cache.get(color);
  if (found) {
    cache.delete(color);
    cache.set(color, found);
    return found;
  }
  found = build(color);
  cache.set(color, found);
  if (cache.size > CACHE_MAX) {
    const [oldest, art] = cache.entries().next().value as [
      string,
      Promise<FrameArt>,
    ];
    cache.delete(oldest);
    // Screens still showing it switch to their own color first
    window.setTimeout(() => void art.then(release), 2000);
  }
  return found;
}

/** Frame art for a tint ("" = natural). Keeps the previous art until the new one is ready, so the frame never blinks. */
export function useFrameArt(color: string): FrameArt {
  const [ready, setReady] = useState<{ color: string; art: FrameArt }>({
    color: "",
    art: NATURAL,
  });
  useEffect(() => {
    if (!color) return;
    let live = true;
    artFor(color).then((art) => {
      if (live) setReady({ color, art });
    });
    return () => {
      live = false;
    };
  }, [color]);
  return color ? ready.art : NATURAL;
}
