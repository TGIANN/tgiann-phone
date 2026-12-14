import { useMemo, useRef, useState } from "react";
import { faHeart, faShoePrints } from "@fortawesome/free-solid-svg-icons";
import { renderPet, type Accessory, type PetMood as PettoMood } from "@lib-shared/pets/petRender";
import { decodeGenome } from "@lib-shared/pets/petGenome";
import { PET_CSS } from "@lib-shared/pets/petCss";
import { FaIcon } from "@/components/ui/FaIcon";
import { PET_STRIP, STATUS_BAR_H, u } from "@/components/pulseGeometry";
import { usePetBrain } from "@/components/pet/usePetBrain";
import { PET_STRIP_W, petAvoid, petFeet, petHopHeight } from "@/components/pet/petStrip";
import { usePetHop } from "@/components/pet/usePetHop";
import type { PetMood } from "@/lib/pets";
import type { PulsePetto } from "@/lib/pulsePetto";

const SIZE = 34;
/** Room for the step count at the strip's left while walking. */
const STEPS_W = 34;
const HEART_MS = 1100;

let cssAdded = false;
function addCss() {
  if (cssAdded) return;
  cssAdded = true;
  const style = document.createElement("style");
  style.textContent = PET_CSS;
  document.head.appendChild(style);
}

/** Brain mood from the Petto pet: asleep at night or with the lights off, slow when it needs something. */
function brainMood(data: PulsePetto): PetMood {
  if (data.moods.includes("sleep")) return "sleepy";
  if (data.walking) return "happy";
  if (data.moods.some((m) => m === "sick" || m === "hungry" || m === "thirsty" || m === "sad")) return "lazy";
  return data.moods.includes("happy") ? "happy" : "content";
}

/** The player's Petto pet on the status bar beside the idle pulse: the same drawing as in the app, wandering, hopping over the camera hole, napping and loving clicks. */
export default function PettoPulse({ data, visible }: { data: PulsePetto; visible: boolean }) {
  addCss();
  const range = { min: data.walking ? STEPS_W : 0, max: PET_STRIP_W - SIZE };
  const feet = petFeet(SIZE);
  const area = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const hopRef = useRef<HTMLDivElement>(null);
  const brain = usePetBrain(range, PET_STRIP_W, brainMood(data), visible, area, body, petAvoid(SIZE));
  const { pose } = brain;
  usePetHop(pose, petHopHeight(SIZE), hopRef);
  const [hearts, setHearts] = useState<number[]>([]);
  const moods: PettoMood[] = pose.anim === "sleep" ? ["sleep"] : (data.moods.filter((m) => m !== "sleep") as PettoMood[]);
  const key = `${data.genome}|${data.stage}|${data.form}|${data.accessories.join(",")}|${moods.join(",")}`;
  const markup = useMemo(() => {
    const g = decodeGenome(data.genome);
    return g ? renderPet(g, { stage: data.stage, form: data.form, accessories: data.accessories as Accessory[], moods }) : "";
    // The key covers every input of the drawing
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const onPet = () => {
    brain.pet();
    const born = Date.now();
    setHearts((list) => [...list, born]);
    window.setTimeout(() => setHearts((list) => list.filter((h) => h !== born)), HEART_MS);
  };

  const moving = pose.anim === "walk" || pose.anim === "run";
  return (
    <div
      className="pointer-events-none absolute transition-opacity duration-200"
      style={{ left: u(PET_STRIP.left), top: u(0), width: u(PET_STRIP_W), height: u(STATUS_BAR_H), opacity: visible ? 1 : 0 }}
    >
      <div ref={area} className="absolute inset-0">
        {data.walking && (
          <span className="absolute flex items-center gap-[calc(var(--u)*3)] text-[calc(var(--u)*9)] leading-none font-semibold text-white/85 [text-shadow:0_0_calc(var(--u)*2)_rgba(0,0,0,0.6)]" style={{ left: u(0), top: u(feet - SIZE / 2 - 5) }}>
            <FaIcon icon={faShoePrints} className="size-[calc(var(--u)*8)]" />
            {data.steps > 9999 ? `${Math.floor(data.steps / 1000)}k` : data.steps}
          </span>
        )}
        <div
          ref={body}
          className="absolute left-0"
          style={{ top: u(feet - SIZE), transform: `translateX(${u(pose.x)})`, transition: `transform ${pose.move}s linear` }}
        >
          <div ref={hopRef} className="flex">
          <button
            type="button"
            aria-label={data.name}
            onClick={onPet}
            className={visible ? "pointer-events-auto cursor-pointer" : "pointer-events-none"}
            style={{ display: "block", width: u(SIZE), height: u(SIZE), transform: pose.facing === 1 ? "scaleX(-1)" : undefined, animation: moving ? "pet-hop 0.5s ease-in-out infinite" : undefined }}
            dangerouslySetInnerHTML={{ __html: markup }}
          />
          </div>
        </div>
      </div>
      {hearts.map((id) => (
        <span key={id} className="absolute text-[#ff375f]" style={{ left: u(pose.x + SIZE / 2 - 3), top: u(feet - SIZE - 2), animation: `pet-heart ${HEART_MS}ms ease-out forwards`, ["--dx" as string]: 0 }}>
          <FaIcon icon={faHeart} className="size-[calc(var(--u)*7)]" />
        </span>
      ))}
    </div>
  );
}
