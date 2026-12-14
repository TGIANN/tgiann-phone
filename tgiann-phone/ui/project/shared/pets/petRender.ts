import { seeded, type PetGenome } from "./petGenome";

/* Draws a Petto pet as SVG markup (viewBox 0 0 200 200, feet on y 188): soft "mochi" body, thick warm line art,
   kawaii face. Moods stack as overlays; PET_CSS (petCss.ts) animates the classes it marks. */

export type PetStage = "egg" | "baby" | "child" | "teen" | "adult";
/** Adult look decided by the care it got. */
export type PetForm = "plain" | "sweet" | "star" | "grumpy";
export type PetMood = "idle" | "happy" | "love" | "hungry" | "thirsty" | "sad" | "sick" | "sleep" | "eat" | "drink" | "dirty" | "bath";
export type Accessory = "bow" | "cap" | "crown" | "flower" | "glasses" | "scarf";

export interface PetLook {
  stage: PetStage;
  form?: PetForm;
  moods?: PetMood[];
  accessories?: Accessory[];
  /** Egg cracks 0..3. */
  crack?: number;
}

const LINE = "#3d2e2a";
const SW = 4;
let uid = 0;

interface Shape {
  w: number;
  h: number;
}
const SHAPE: Record<PetGenome["species"], Shape> = {
  bunny: { w: 118, h: 110 },
  cat: { w: 124, h: 104 },
  bear: { w: 128, h: 108 },
  pup: { w: 124, h: 106 },
  chick: { w: 112, h: 108 },
  frog: { w: 134, h: 94 },
  hamster: { w: 134, h: 100 },
  fox: { w: 118, h: 108 },
};
const STAGE_SCALE: Record<PetStage, number> = { egg: 1, baby: 0.62, child: 0.78, teen: 0.9, adult: 1 };

const mixHex = (a: string, b: string, t: number) => {
  const x = [0, 2, 4].map((i) => parseInt(a.slice(i, i + 2), 16));
  const y = [0, 2, 4].map((i) => parseInt(b.slice(i, i + 2), 16));
  return "#" + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, "0")).join("");
};
const f = (n: number) => n.toFixed(1);

/** Mochi silhouette: narrow top, wide soft bottom. */
function bodyPath(w: number, h: number, bottom = 184) {
  const L = 100 - w / 2;
  const R = 100 + w / 2;
  const T = bottom - h;
  const B = bottom;
  return `M100 ${f(T)} C${f(R - w * 0.1)} ${f(T)} ${f(R)} ${f(T + h * 0.34)} ${f(R)} ${f(T + h * 0.62)} C${f(R)} ${f(B - h * 0.06)} ${f(R - w * 0.2)} ${f(B)} 100 ${f(B)} C${f(L + w * 0.2)} ${f(B)} ${f(L)} ${f(B - h * 0.06)} ${f(L)} ${f(T + h * 0.62)} C${f(L)} ${f(T + h * 0.34)} ${f(L + w * 0.1)} ${f(T)} 100 ${f(T)}Z`;
}

const heart = (x: number, y: number, s: number, fill: string, cls = "") =>
  `<path class="${cls}" d="M${f(x)} ${f(y + s * 0.9)} C${f(x - s * 1.4)} ${f(y)} ${f(x - s * 0.8)} ${f(y - s * 0.9)} ${f(x)} ${f(y - s * 0.2)} C${f(x + s * 0.8)} ${f(y - s * 0.9)} ${f(x + s * 1.4)} ${f(y)} ${f(x)} ${f(y + s * 0.9)}Z" fill="${fill}" stroke="${LINE}" stroke-width="2.4" stroke-linejoin="round"/>`;

const star = (x: number, y: number, r: number, fill: string, cls = "") => {
  const pts = Array.from({ length: 10 }, (_, i) => {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 ? r * 0.45 : r;
    return `${f(x + Math.cos(a) * rr)},${f(y + Math.sin(a) * rr)}`;
  }).join(" ");
  return `<polygon class="${cls}" points="${pts}" fill="${fill}" stroke="${LINE}" stroke-width="2.2" stroke-linejoin="round"/>`;
};

function egg(g: PetGenome, crack: number, id: string) {
  const r = seeded(g.seed);
  const body = `#${g.body}`;
  const spots = Array.from({ length: 6 }, () => `<circle cx="${f(70 + r() * 60)}" cy="${f(90 + r() * 80)}" r="${f(5 + r() * 7)}" fill="#${g.accent}" opacity="0.85"/>`).join("");
  const cracks = [
    "",
    `<path d="M86 118 l7 8 l6 -9 l6 8" fill="none" stroke="${LINE}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`,
    `<path d="M70 124 l9 -6 l7 9 l8 -9 l8 8 l9 -7 l9 6" fill="none" stroke="${LINE}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`,
    `<path d="M62 124 l10 -8 l8 10 l9 -11 l9 9 l10 -10 l9 9 l10 -6" fill="none" stroke="${LINE}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M98 104 l4 -10" stroke="${LINE}" stroke-width="3" stroke-linecap="round"/>`,
  ][Math.max(0, Math.min(3, crack))];
  return `<defs><clipPath id="egg${id}"><ellipse cx="100" cy="128" rx="46" ry="58"/></clipPath></defs>
<ellipse cx="100" cy="188" rx="40" ry="6" fill="${LINE}" opacity="0.1"/>
<g class="petto-egg${crack > 0 ? " petto-wobble" : ""}"><ellipse cx="100" cy="128" rx="46" ry="58" fill="${body}"/><g clip-path="url(#egg${id})">${spots}</g>
<ellipse cx="100" cy="128" rx="46" ry="58" fill="none" stroke="${LINE}" stroke-width="${SW}"/><ellipse cx="82" cy="100" rx="9" ry="14" fill="#fff" opacity="0.55"/>${cracks}</g>`;
}

export function renderPet(g: PetGenome, look: PetLook): string {
  const id = `p${++uid}`;
  if (look.stage === "egg") return svg(egg(g, look.crack ?? 0, id));
  const moods = new Set(look.moods ?? []);
  const { w, h } = SHAPE[g.species];
  const T = 184 - h;
  const B = 184;
  const baby = look.stage === "baby";
  const r = seeded(g.seed);
  const body = `#${g.body}`;
  const accent = `#${g.accent}`;
  const light = mixHex(g.body, "ffffff", 0.55);
  const inner = mixHex(g.accent, "ffffff", 0.25);
  let fill = body;
  let defs = `<clipPath id="b${id}"><path d="${bodyPath(w, h)}"/></clipPath>`;
  let galaxy = "";
  if (g.mutation === "rainbow") {
    defs += `<linearGradient id="m${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffc4d6"/><stop offset=".35" stop-color="#ffe7a8"/><stop offset=".65" stop-color="#bdf0d4"/><stop offset="1" stop-color="#c9d6ff"/></linearGradient>`;
    fill = `url(#m${id})`;
  } else if (g.mutation === "golden") {
    defs += `<linearGradient id="m${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe9a3"/><stop offset="1" stop-color="#f3b94a"/></linearGradient>`;
    fill = `url(#m${id})`;
  } else if (g.mutation === "galaxy") {
    fill = "#3a3d7a";
    galaxy = Array.from({ length: 14 }, () => `<circle cx="${f(100 - w / 2 + r() * w)}" cy="${f(T + r() * h)}" r="${f(0.8 + r() * 1.6)}" fill="#fff" opacity="${f(0.5 + r() * 0.5)}"/>`).join("");
  }
  const line = (width: number) => `stroke="${LINE}" stroke-width="${width}" stroke-linejoin="round" stroke-linecap="round"`;
  const stroke = line(SW);
  const back: string[] = [];
  const front: string[] = [];

  // Ears, tufts, tails (behind the body) and floppy ears (in front)
  const es = baby ? 0.8 : 1;
  switch (g.species) {
    case "bunny":
      for (const s of [-1, 1]) {
        const x = 100 + s * w * 0.2;
        back.push(`<g transform="rotate(${s * 9} ${f(x)} ${f(T + 10)})"><ellipse cx="${f(x)}" cy="${f(T - 26 * es)}" rx="${f(15 * es)}" ry="${f(38 * es)}" fill="${fill}" ${stroke}/><ellipse cx="${f(x)}" cy="${f(T - 22 * es)}" rx="${f(7 * es)}" ry="${f(26 * es)}" fill="${inner}"/></g>`);
      }
      back.push(`<circle cx="${f(100 + w * 0.47)}" cy="${f(B - 26)}" r="12" fill="${light}" ${stroke}/>`);
      break;
    case "cat":
    case "fox": {
      const tall = g.species === "fox" ? 1.25 : 1;
      for (const s of [-1, 1]) {
        const x = 100 + s * w * 0.27;
        const tip = T - 30 * es * tall;
        back.push(`<path d="M${f(x - s * 20)} ${f(T + 16)} Q${f(x - s * 2)} ${f(tip - 4)} ${f(x + s * 6)} ${f(tip)} Q${f(x + s * 16)} ${f(T + 4)} ${f(x + s * 20)} ${f(T + 22)}Z" fill="${fill}" ${stroke}/><path d="M${f(x - s * 9)} ${f(T + 14)} Q${f(x)} ${f(tip + 10)} ${f(x + s * 5)} ${f(tip + 9)} Q${f(x + s * 10)} ${f(T + 8)} ${f(x + s * 11)} ${f(T + 18)}Z" fill="${inner}"/>`);
      }
      if (g.species === "cat") back.push(`<path d="M${f(100 + w * 0.42)} ${f(B - 12)} C${f(100 + w * 0.75)} ${f(B - 10)} ${f(100 + w * 0.72)} ${f(B - 70)} ${f(100 + w * 0.56)} ${f(B - 62)}" fill="none" stroke="${LINE}" stroke-width="15" stroke-linecap="round"/><path d="M${f(100 + w * 0.42)} ${f(B - 12)} C${f(100 + w * 0.75)} ${f(B - 10)} ${f(100 + w * 0.72)} ${f(B - 70)} ${f(100 + w * 0.56)} ${f(B - 62)}" fill="none" stroke="${g.mutation === "none" ? body : light}" stroke-width="8" stroke-linecap="round"/>`);
      else back.push(`<path d="M${f(100 + w * 0.36)} ${f(B - 14)} C${f(100 + w * 0.9)} ${f(B - 4)} ${f(100 + w * 0.86)} ${f(B - 76)} ${f(100 + w * 0.6)} ${f(B - 70)} C${f(100 + w * 0.7)} ${f(B - 44)} ${f(100 + w * 0.56)} ${f(B - 28)} ${f(100 + w * 0.36)} ${f(B - 14)}Z" fill="${fill}" ${stroke}/><path d="M${f(100 + w * 0.6)} ${f(B - 70)} C${f(100 + w * 0.82)} ${f(B - 72)} ${f(100 + w * 0.86)} ${f(B - 56)} ${f(100 + w * 0.8)} ${f(B - 48)} C${f(100 + w * 0.72)} ${f(B - 52)} ${f(100 + w * 0.66)} ${f(B - 60)} ${f(100 + w * 0.6)} ${f(B - 70)}Z" fill="#fff" ${stroke}/>`);
      break;
    }
    case "bear":
    case "hamster": {
      const size = g.species === "bear" ? 17 : 11;
      for (const s of [-1, 1]) {
        const x = 100 + s * w * 0.31;
        back.push(`<circle cx="${f(x)}" cy="${f(T + 8)}" r="${f(size * es)}" fill="${fill}" ${stroke}/><circle cx="${f(x)}" cy="${f(T + 9)}" r="${f(size * es * 0.5)}" fill="${inner}"/>`);
      }
      break;
    }
    case "pup":
      for (const s of [-1, 1]) {
        const x = 100 + s * w * 0.44;
        front.push(`<path d="M${f(x - s * 14)} ${f(T + 14)} C${f(x + s * 14)} ${f(T + 4)} ${f(x + s * 16)} ${f(T + 46)} ${f(x + s * 4)} ${f(T + 56)} C${f(x - s * 8)} ${f(T + 60)} ${f(x - s * 18)} ${f(T + 40)} ${f(x - s * 14)} ${f(T + 14)}Z" fill="${accent}" ${stroke}/>`);
      }
      back.push(`<path d="M${f(100 - w * 0.46)} ${f(B - 30)} q-16 -10 -12 -26" fill="none" stroke="${LINE}" stroke-width="13" stroke-linecap="round"/><path d="M${f(100 - w * 0.46)} ${f(B - 30)} q-16 -10 -12 -26" fill="none" stroke="${body}" stroke-width="6" stroke-linecap="round"/>`);
      break;
    case "chick":
      back.push(`<path d="M94 ${f(T + 4)} q-6 -16 4 -20 M100 ${f(T + 2)} q2 -18 12 -16 M106 ${f(T + 4)} q10 -10 16 -2" fill="none" ${stroke}/>`);
      break;
    case "frog":
      for (const s of [-1, 1]) back.push(`<circle cx="${f(100 + s * w * 0.25)}" cy="${f(T - 6)}" r="21" fill="${fill}" ${stroke}/>`);
      break;
  }

  // Pattern, clipped to the body
  let pattern = galaxy;
  const eyeY = g.species === "frog" ? T - 6 : T + h * 0.46;
  const eyeX = g.species === "frog" ? w * 0.25 : w * 0.18;
  if (g.pattern === "belly") pattern += `<ellipse cx="100" cy="${f(B - h * 0.16)}" rx="${f(w * 0.32)}" ry="${f(h * 0.27)}" fill="${light}"/>`;
  else if (g.pattern === "spots")
    pattern += Array.from({ length: 4 }, () => `<circle cx="${f(100 - w * 0.4 + r() * w * 0.8)}" cy="${f(T + h * 0.15 + r() * h * 0.75)}" r="${f(7 + r() * 6)}" fill="${accent}" opacity="0.8"/>`).join("");
  else if (g.pattern === "stripes") pattern += [-16, 0, 16].map((dx) => `<path d="M${100 + dx} ${f(T - 2)} q${dx * 0.2} 10 0 18" fill="none" stroke="${accent}" stroke-width="5" stroke-linecap="round"/>`).join("");
  else if (g.pattern === "patch") pattern += `<circle cx="${f(100 - eyeX)}" cy="${f(eyeY)}" r="15" fill="${accent}"/>`;
  if (moods.has("dirty")) pattern += Array.from({ length: 5 }, () => `<ellipse cx="${f(100 - w * 0.4 + r() * w * 0.8)}" cy="${f(T + h * 0.3 + r() * h * 0.6)}" rx="${f(5 + r() * 6)}" ry="${f(4 + r() * 4)}" fill="#9a6b4a" opacity="0.55"/>`).join("");
  if (moods.has("sick")) pattern += `<rect x="0" y="0" width="200" height="200" fill="#8fd18a" opacity="0.28"/>`;

  // Face
  const es2 = baby ? 1.25 : 1;
  const happy = moods.has("happy") || moods.has("love");
  const asleep = moods.has("sleep");
  const eyes: string[] = [];
  for (const s of [-1, 1]) {
    const x = 100 + s * eyeX;
    const y = eyeY;
    if (asleep) eyes.push(`<path d="M${f(x - 6)} ${f(y)} Q${f(x)} ${f(y + 5)} ${f(x + 6)} ${f(y)}" fill="none" ${stroke}/>`);
    else if (moods.has("love")) eyes.push(heart(x, y, 6 * es2, "#ff6b8a"));
    else if (happy) eyes.push(`<path d="M${f(x - 6)} ${f(y + 2)} Q${f(x)} ${f(y - 6)} ${f(x + 6)} ${f(y + 2)}" fill="none" ${stroke}/>`);
    else {
      const k = es2;
      if (g.eyes === "dot") eyes.push(`<circle cx="${f(x)}" cy="${f(y)}" r="${f(5.5 * k)}" fill="${LINE}"/><circle cx="${f(x + 1.8 * k)}" cy="${f(y - 1.8 * k)}" r="${f(1.8 * k)}" fill="#fff"/>`);
      else if (g.eyes === "bean") eyes.push(`<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(4.2 * k)}" ry="${f(6.6 * k)}" fill="${LINE}"/><circle cx="${f(x + 1.4 * k)}" cy="${f(y - 2.6 * k)}" r="${f(1.6 * k)}" fill="#fff"/>`);
      else if (g.eyes === "sparkle") eyes.push(`<circle cx="${f(x)}" cy="${f(y)}" r="${f(7.4 * k)}" fill="${LINE}"/><circle cx="${f(x + 2.4 * k)}" cy="${f(y - 2.6 * k)}" r="${f(2.6 * k)}" fill="#fff"/><circle cx="${f(x - 2.4 * k)}" cy="${f(y + 2.6 * k)}" r="${f(1.2 * k)}" fill="#fff"/>`);
      else eyes.push(`<circle cx="${f(x)}" cy="${f(y)}" r="${f(6 * k)}" fill="${LINE}"/><circle cx="${f(x)}" cy="${f(y - 1)}" r="${f(1.9 * k)}" fill="#fff"/>`);
      if (look.form === "grumpy") eyes.push(`<path d="M${f(x - 8)} ${f(y - 1)} L${f(x + 8)} ${f(y - 1)}" ${stroke}/><rect x="${f(x - 9)}" y="${f(y - 10)}" width="18" height="8" fill="${g.mutation === "galaxy" ? "#3a3d7a" : body}"/>`);
      if (moods.has("sad") || moods.has("sick")) eyes.push(`<path d="M${f(x - s * 8)} ${f(y - 9)} L${f(x + s * 4)} ${f(y - 12)}" ${line(3)}/>`);
    }
  }
  const mouthY = eyeY + (g.species === "frog" ? 36 : 14);
  const cheekY = g.species === "frog" ? T + 30 : eyeY + 11;
  const cheeks = [-1, 1].map((s) => `<ellipse cx="${f(100 + s * w * 0.3)}" cy="${f(cheekY)}" rx="${f(9 * es2)}" ry="${f(5 * es2)}" fill="#ff9eb1" opacity="${look.form === "sweet" || happy ? 0.75 : 0.5}"/>`).join("");
  const muzzle = ["bear", "pup", "fox"].includes(g.species) ? `<ellipse cx="100" cy="${f(eyeY + 11)}" rx="${f(w * 0.15)}" ry="12" fill="${g.species === "fox" ? "#ffffff" : light}"/>` : "";
  let nose = "";
  if (g.species === "chick") nose = `<path d="M93 ${f(eyeY + 6)} L107 ${f(eyeY + 6)} L100 ${f(eyeY + 15)}Z" fill="#ffb347" ${line(3)}/>`;
  else if (["bear", "pup", "fox"].includes(g.species)) nose = `<ellipse cx="100" cy="${f(eyeY + 6)}" rx="5.5" ry="4" fill="${LINE}"/>`;
  else if (g.species !== "frog") nose = `<path d="M97 ${f(eyeY + 5)} L103 ${f(eyeY + 5)} L100 ${f(eyeY + 9)}Z" fill="#ff8fa6" stroke="${LINE}" stroke-width="2" stroke-linejoin="round"/>`;
  let mouth: string;
  if (moods.has("eat")) mouth = `<g class="petto-chew"><ellipse cx="100" cy="${f(mouthY + 2)}" rx="6" ry="5" fill="#e86a7a" ${line(3)}/></g>`;
  else if (moods.has("drink") || moods.has("thirsty")) mouth = `<path d="M93 ${f(mouthY)} Q100 ${f(mouthY + 9)} 107 ${f(mouthY)}Z" fill="#e86a7a" ${line(3)}/><ellipse cx="102" cy="${f(mouthY + 6)}" rx="3.5" ry="4.5" fill="#ff8fa6" stroke="${LINE}" stroke-width="2"/>`;
  else if (happy) mouth = `<path d="M92 ${f(mouthY - 1)} Q100 ${f(mouthY + 12)} 108 ${f(mouthY - 1)}Z" fill="#e86a7a" ${line(3)}/>`;
  else if (moods.has("sad") || moods.has("sick") || look.form === "grumpy") mouth = `<path d="M94 ${f(mouthY + 4)} Q100 ${f(mouthY - 2)} 106 ${f(mouthY + 4)}" fill="none" ${line(3)}/>`;
  else if (moods.has("hungry")) mouth = `<ellipse cx="100" cy="${f(mouthY + 2)}" rx="4" ry="4.5" fill="#e86a7a" ${line(3)}/>`;
  else if (asleep) mouth = `<circle cx="100" cy="${f(mouthY + 2)}" r="2.6" fill="${LINE}"/>`;
  else if (g.species === "chick") mouth = "";
  else if (["cat", "bunny", "hamster"].includes(g.species)) mouth = `<path d="M93 ${f(mouthY)} Q96.5 ${f(mouthY + 5)} 100 ${f(mouthY)} Q103.5 ${f(mouthY + 5)} 107 ${f(mouthY)}" fill="none" ${line(3)}/>`;
  else mouth = `<path d="M95 ${f(mouthY)} Q100 ${f(mouthY + 6)} 105 ${f(mouthY)}" fill="none" ${line(3)}/>`;
  const whiskers = ["cat", "hamster"].includes(g.species) && !baby ? [-1, 1].map((s) => `<path d="M${f(100 + s * w * 0.36)} ${f(eyeY + 8)} l${s * 16} -4 M${f(100 + s * w * 0.36)} ${f(eyeY + 13)} l${s * 17} 2" fill="none" stroke="${LINE}" stroke-width="2.4" stroke-linecap="round"/>`).join("") : "";

  // Arms and feet
  const limbs = baby
    ? [-1, 1].map((s) => `<ellipse cx="${f(100 + s * w * 0.22)}" cy="${f(B - 2)}" rx="13" ry="7" fill="${fill}" ${stroke}/>`).join("")
    : [-1, 1].map((s) => `<ellipse cx="${f(100 + s * w * 0.22)}" cy="${f(B - 2)}" rx="15" ry="8" fill="${fill}" ${stroke}/><ellipse cx="${f(100 + s * w * 0.46)}" cy="${f(T + h * 0.68)}" rx="9" ry="12" transform="rotate(${s * -20} ${f(100 + s * w * 0.46)} ${f(T + h * 0.68)})" fill="${fill}" ${stroke}/>`).join("");

  // Forms and accessories
  const top = g.species === "frog" ? T - 12 : T;
  const extras: string[] = [];
  if (look.form === "star") extras.push(star(100 - w * 0.22, T + 12, 10, "#ffd75e"), star(100 + w * 0.5, T - 6, 5, "#fff2a8", "petto-twinkle"), star(100 - w * 0.55, T + 20, 4, "#fff2a8", "petto-twinkle"));
  if (look.form === "sweet") extras.push(`<g transform="translate(${f(100 + w * 0.24)} ${f(T + 10)})">${[0, 72, 144, 216, 288].map((a) => `<circle cx="${f(Math.cos((a * Math.PI) / 180) * 6)}" cy="${f(Math.sin((a * Math.PI) / 180) * 6)}" r="5" fill="#ffc2d4" stroke="${LINE}" stroke-width="2"/>`).join("")}<circle r="3.5" fill="#ffe17a" stroke="${LINE}" stroke-width="2"/></g>`);
  if (look.form === "grumpy") extras.push(`<path d="M92 ${f(T + 2)} l-4 -10 M100 ${f(T)} l0 -12 M108 ${f(T + 2)} l4 -10" ${line(3)}/>`);
  for (const a of look.accessories ?? []) {
    if (a === "bow") extras.push(`<g transform="translate(${f(100 + w * 0.24)} ${f(top + 12)})"><path d="M0 0 L-14 -9 L-14 9Z M0 0 L14 -9 L14 9Z" fill="#ff7aa2" ${line(3)}/><circle r="4.5" fill="#ff7aa2" ${line(3)}/></g>`);
    if (a === "cap") extras.push(`<path d="M${f(100 - w * 0.3)} ${f(top + 10)} Q100 ${f(top - 26)} ${f(100 + w * 0.3)} ${f(top + 10)}Z" fill="#6aa9ff" ${stroke}/><path d="M${f(100 + w * 0.18)} ${f(top + 8)} q22 -2 30 8 q-16 4 -30 0Z" fill="#4a8ef0" ${line(3)}/>`);
    if (a === "crown") extras.push(`<path d="M80 ${f(top + 4)} L82 ${f(top - 18)} L91 ${f(top - 6)} L100 ${f(top - 22)} L109 ${f(top - 6)} L118 ${f(top - 18)} L120 ${f(top + 4)}Z" fill="#ffd75e" ${line(3)}/><circle cx="100" cy="${f(top - 4)}" r="3" fill="#ff7aa2"/>`);
    if (a === "flower") extras.push(`<g transform="translate(${f(100 - w * 0.26)} ${f(top + 10)})">${[0, 72, 144, 216, 288].map((d) => `<circle cx="${f(Math.cos((d * Math.PI) / 180) * 7)}" cy="${f(Math.sin((d * Math.PI) / 180) * 7)}" r="6" fill="#fff" stroke="${LINE}" stroke-width="2.4"/>`).join("")}<circle r="4.5" fill="#ffd75e" stroke="${LINE}" stroke-width="2.4"/></g>`);
    if (a === "glasses") extras.push([-1, 1].map((s) => `<circle cx="${f(100 + s * eyeX)}" cy="${f(eyeY)}" r="12" fill="#bfe3ff" fill-opacity="0.35" ${line(3)}/>`).join("") + `<path d="M${f(100 - eyeX + 12)} ${f(eyeY)} L${f(100 + eyeX - 12)} ${f(eyeY)}" ${line(3)}/>`);
    if (a === "scarf") extras.push(`<path d="M${f(100 - w * 0.44)} ${f(T + h * 0.62)} Q100 ${f(T + h * 0.76)} ${f(100 + w * 0.44)} ${f(T + h * 0.62)} L${f(100 + w * 0.46)} ${f(T + h * 0.74)} Q100 ${f(T + h * 0.88)} ${f(100 - w * 0.46)} ${f(T + h * 0.74)}Z" fill="#ff6b6b" ${line(3)}/><path d="M${f(100 + w * 0.16)} ${f(T + h * 0.78)} l6 22 l12 -3 l-6 -20Z" fill="#ff6b6b" ${line(3)}/>`);
  }

  // Mood overlays above the pet
  const over: string[] = [];
  if (asleep) over.push(`<g class="petto-z" fill="${LINE}" font-family="Arial Rounded MT Bold, Nunito, sans-serif" font-weight="800"><text x="${f(100 + w * 0.42)}" y="${f(T - 2)}" font-size="20">z</text><text x="${f(100 + w * 0.58)}" y="${f(T - 22)}" font-size="15">z</text></g>`);
  if (moods.has("sad")) over.push(`<path class="petto-tear" d="M${f(100 + eyeX + 2)} ${f(eyeY + 7)} q-5 9 0 12 q5 -3 0 -12Z" fill="#7cc4ff" stroke="${LINE}" stroke-width="2"/>`);
  if (moods.has("sick")) over.push(`<path d="M${f(100 - w * 0.36)} ${f(T + 6)} q-6 10 0 13 q6 -3 0 -13Z" fill="#9edcff" stroke="${LINE}" stroke-width="2"/>`);
  if (moods.has("hungry")) over.push(`<path d="M${f(104)} ${f(mouthY + 6)} q-3 7 0 9 q3 -2 0 -9Z" fill="#bfe8ff" stroke="${LINE}" stroke-width="1.8"/>`);
  if (moods.has("dirty")) over.push(`<g class="petto-stink" fill="none" stroke="#8a9a6a" stroke-width="3" stroke-linecap="round"><path d="M${f(100 - w * 0.2)} ${f(top - 6)} q-6 -8 0 -16 q6 -8 0 -16"/><path d="M100 ${f(top - 10)} q-6 -8 0 -16 q6 -8 0 -16"/><path d="M${f(100 + w * 0.2)} ${f(top - 6)} q-6 -8 0 -16 q6 -8 0 -16"/></g>`);
  if (moods.has("bath")) over.push(`<g class="petto-bubbles" fill="#ffffff" fill-opacity="0.7" stroke="#8fc9ee" stroke-width="2.4">${Array.from({ length: 7 }, () => `<circle cx="${f(100 - w * 0.6 + r() * w * 1.2)}" cy="${f(T - 10 + r() * h)}" r="${f(5 + r() * 8)}"/>`).join("")}</g>`);
  if (moods.has("love")) over.push(`<g class="petto-hearts">${heart(100 - w * 0.4, T - 6, 7, "#ff8fab")}${heart(100 + w * 0.42, T - 18, 9, "#ff6b8a")}</g>`);

  const s = STAGE_SCALE[look.stage];
  const content = `<defs>${defs}</defs>
<ellipse cx="100" cy="189" rx="${f(w * 0.46)}" ry="6" fill="${LINE}" opacity="0.1"/>
<g transform="translate(100 188) scale(${s}) translate(-100 -188)"><g class="petto-body">${back.join("")}
<path d="${bodyPath(w, h)}" fill="${fill}"/><g clip-path="url(#b${id})">${pattern}</g><path d="${bodyPath(w, h)}" fill="none" ${stroke}/>
${limbs}${front.join("")}${muzzle}${cheeks}<g class="petto-eyes">${eyes.join("")}</g>${nose}${mouth}${whiskers}${extras.join("")}</g>${over.join("")}</g>`;
  return svg(content);
}

const svg = (inner: string) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" class="petto-svg">${inner}</svg>`;

/** The same pet as an image url (lists, the TGI Pulse, photos). */
export function petDataUri(g: PetGenome, look: PetLook): string {
  return `data:image/svg+xml;utf8,${encodeURIComponent(renderPet(g, look))}`;
}
