import { useLang } from "@/hooks/useLang";
import { useEffect, useRef, useState } from "react";
import { faHeart } from "@fortawesome/free-solid-svg-icons";
import { useAppSelector } from "@/app/hooks";
import { useClock } from "@/hooks/useClock";
import { FaIcon } from "@/components/ui/FaIcon";
import { PET_STRIP, STATUS_BAR_H, u } from "@/components/pulseGeometry";
import { SPECIES, petById, petMood, type PetDef } from "@/lib/pets";
import { useHealthGlance } from "@/components/apps/health/healthGlance";
import PetSprite from "@/components/pet/PetSprite";
import { usePetBrain } from "@/components/pet/usePetBrain";
import { PET_STRIP_W, petAvoid, petFeet, petHopHeight } from "@/components/pet/petStrip";
import { usePetHop } from "@/components/pet/usePetHop";
import PettoPulse from "@/components/pet/PettoPulse";
import { usePulsePetto } from "@/lib/pulsePetto";
import { selectStatusBarAway } from "@/lib/statusBar";

const HEART_MS = 1100;
const NAME_MS = 1800;

interface Heart {
  id: number;
  dx: number;
}

/** The pet living on the status bar beside the idle pulse: wanders, hops over the camera hole, naps at night, dashes at notifications, and loves being clicked. */
function Pet({
  pet,
  name,
  visible,
  excite,
}: {
  pet: PetDef;
  name: string;
  visible: boolean;
  excite: number | null;
}) {
  const sheet = SPECIES[pet.species];
  const w = sheet.cellW * sheet.scale;
  const h = sheet.cellH * sheet.scale;
  const range = { min: 0, max: PET_STRIP_W - w };
  const feet = petFeet(h);
  const glance = useHealthGlance();
  const hour = Number(useClock().hours);
  const mood = petMood(glance.steps, glance.goals?.steps ?? 0, hour);
  const area = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const hopRef = useRef<HTMLDivElement>(null);
  const brain = usePetBrain(
    range,
    PET_STRIP_W,
    mood,
    visible,
    area,
    body,
    petAvoid(w),
  );
  const { pose } = brain;
  usePetHop(pose, petHopHeight(h), hopRef);
  const [hearts, setHearts] = useState<Heart[]>([]);
  const [nameUntil, setNameUntil] = useState(0);
  const [hop, setHop] = useState(0);

  const seen = useRef(excite);
  useEffect(() => {
    if (excite === null || excite === seen.current) return;
    seen.current = excite;
    brain.excite();
  }, [excite, brain]);

  useEffect(() => {
    if (nameUntil === 0) return;
    const id = window.setTimeout(() => setNameUntil(0), NAME_MS);
    return () => window.clearTimeout(id);
  }, [nameUntil]);

  const onPet = () => {
    brain.pet();
    setHop((n) => n + 1);
    setNameUntil(Date.now() + NAME_MS);
    const born = Date.now();
    const burst = [-8, 0, 8].map((dx, i) => ({ id: born + i, dx }));
    setHearts((list) => [...list, ...burst]);
    window.setTimeout(
      () =>
        setHearts((list) =>
          list.filter((heart) => heart.id < born || heart.id > born + 2),
        ),
      HEART_MS,
    );
  };

  return (
    <div
      className="pointer-events-none absolute transition-opacity duration-200"
      style={{
        left: u(PET_STRIP.left),
        top: u(0),
        width: u(PET_STRIP_W),
        height: u(STATUS_BAR_H),
        opacity: visible ? 1 : 0,
      }}
    >
      <div ref={area} className="absolute inset-0">
        <div
          ref={body}
          className="absolute left-0"
          style={{
            top: u(feet - h),
            transform: `translateX(${u(pose.x)})`,
            transition: `transform ${pose.move}s linear`,
          }}
        >
          <div ref={hopRef} className="flex">
          <button
            type="button"
            aria-label={name}
            onClick={onPet}
            className={
              visible
                ? "pointer-events-auto cursor-pointer"
                : "pointer-events-none"
            }
            style={{ animation: hop ? "pet-hop 0.45s ease-out" : undefined }}
            key={hop}
          >
            <PetSprite pet={pet} anim={pose.anim} facing={pose.facing} />
          </button>
          </div>
        </div>
      </div>
      {pose.anim === "sleep" && visible && (
        <div
          className="absolute"
          style={{
            left: u(pose.x + w * 0.65),
            top: u(feet - h - 2),
          }}
        >
          {[0, 1].map((i) => (
            <span
              key={i}
              className="absolute text-[calc(var(--u)*8)] leading-none font-bold text-[rgba(200,210,255,0.85)] [text-shadow:0_0_calc(var(--u)*2)_rgba(0,0,0,0.6)]"
              style={{
                animation: `pet-z 2.4s ease-out ${i * 1.2}s infinite`,
                opacity: 0,
              }}
            >
              z
            </span>
          ))}
        </div>
      )}
      {hearts.map((heart) => (
        <span
          key={heart.id}
          className="absolute text-[#ff375f]"
          style={{
            left: u(pose.x + w / 2 - 3),
            top: u(feet - h - 2),
            animation: `pet-heart ${HEART_MS}ms ease-out forwards`,
            ["--dx" as string]: heart.dx,
          }}
        >
          <FaIcon icon={faHeart} className="size-[calc(var(--u)*7)]" />
        </span>
      ))}
      {nameUntil > 0 && name && (
        <span
          className="absolute flex -translate-x-1/2 items-center gap-[calc(var(--u)*4)] rounded-full bg-[#1c1c1e] px-[calc(var(--u)*9)] py-[calc(var(--u)*4)] text-[calc(var(--u)*11)] leading-[calc(var(--u)*14)] font-semibold whitespace-nowrap text-white [box-shadow:0_calc(var(--u)*2)_calc(var(--u)*8)_rgba(0,0,0,0.35)]"
          style={{ left: u(pose.x + w / 2), top: u(feet + 4) }}
        >
          <span className="text-[#ff375f]">
            <FaIcon icon={faHeart} className="size-[calc(var(--u)*9)]" />
          </span>
          {name}
        </span>
      )}
    </div>
  );
}

/** Pulse pet layer: the chosen pet while the phone is out, the status bar shows (not in the camera or the app switcher) and the pulse is the bare hole. */
export default function PulsePet({
  idle,
  excite,
}: {
  idle: boolean;
  excite: number | null;
}) {
  const choice = useAppSelector((s) => s.settings.pulsePet);
  const out = useAppSelector(
    (s) =>
      s.phone.open &&
      !s.phone.peek &&
      !(s.phone.homeEditMode && s.phone.activeApp === null && s.phone.lockState === "unlocked"),
  );
  const away = useAppSelector(selectStatusBarAway);
  const lang = useLang();
  const petto = usePulsePetto();
  const pet = petById(choice.id);
  if (!out) return null;
  if (petto) return <PettoPulse data={petto} visible={idle && !away} />;
  if (!pet) return null;
  return (
    <Pet
      key={pet.id}
      pet={pet}
      name={choice.name || lang(`UI_PET_${pet.id.toUpperCase()}`)}
      visible={idle && !away}
      excite={excite}
    />
  );
}
