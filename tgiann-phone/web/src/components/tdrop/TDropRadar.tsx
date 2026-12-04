import { AnimatePresence, motion } from "motion/react";
import { faCheck, faXmark } from "@fortawesome/free-solid-svg-icons";
import { useAppSelector } from "@/app/hooks";
import { useLang } from "@/hooks/useLang";
import { useAnim } from "@/lib/anim";
import { isTDropOpen, type TDropSend, type TDropStatus, type TDropTarget } from "@/store/tdropSlice";
import { FaIcon } from "@/components/ui/FaIcon";
import Avatar from "@/components/Avatar";
import Tooltip from "@/components/Tooltip";

/** Spots around me (stage bottom center), inner ring first, in u. */
const SPOTS: [number, number][] = [
  [-104, -78],
  [0, -128],
  [104, -78],
  [-150, -196],
  [-52, -238],
  [52, -238],
  [150, -196],
  [-112, -318],
  [112, -318],
];
const AVATAR = 52;
/** Width of a person's spot (face + name under it). */
const CELL_W = 76;
const RING_R = 30;
const RING_C = 2 * Math.PI * RING_R;
const ME = 64;

const LABELS: Record<TDropStatus, string> = {
  sending: "UI_TDROP_WAITING",
  waiting: "UI_TDROP_WAITING",
  accepted: "UI_TDROP_ACCEPTED",
  declined: "UI_TDROP_DECLINED",
  timeout: "UI_TDROP_TIMEOUT",
  cancelled: "UI_TDROP_CANCELLED",
  failed: "UI_TDROP_FAILED",
};

const u = (n: number) => `calc(var(--u) * ${n})`;

function Person({ target, send, index, onSend, onCancel }: { target: TDropTarget; send?: TDropSend; index: number; onSend: () => void; onCancel: () => void }) {
  const lang = useLang();
  const [x, y] = SPOTS[index];
  const status = send?.status;
  const open = status !== undefined && isTDropOpen(status);
  const done = status === "accepted";
  const bad = status === "declined" || status === "failed" || status === "timeout";
  const ring = done ? "#30d158" : bad ? "#ff453a" : "#0a84ff";

  return (
    <motion.div
      className="absolute"
      style={{ left: u(x - CELL_W / 2), top: u(y - (AVATAR + 10) / 2) }}
      initial={{ opacity: 0, scale: 0.5 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.5 }}
      transition={{ type: "spring", bounce: 0, duration: 0.45, delay: 0.08 * index }}
    >
      <Tooltip label={open ? lang("UI_TDROP_TAP_CANCEL") : target.name} asChild>
        <button
          type="button"
          onClick={() => (open ? onCancel() : !done && onSend())}
          className="flex cursor-pointer flex-col items-center gap-[calc(var(--u)*5)] outline-none transition-transform duration-150 active:scale-94"
          style={{ width: u(CELL_W) }}
        >
          <span className="relative grid place-items-center" style={{ width: u(AVATAR + 10), height: u(AVATAR + 10) }}>
            <svg viewBox="0 0 68 68" className="absolute inset-0 size-full -rotate-90">
              <AnimatePresence>
                {status && (
                  <motion.circle
                    cx="34"
                    cy="34"
                    r={RING_R}
                    fill="none"
                    stroke={ring}
                    strokeWidth="3.5"
                    strokeLinecap="round"
                    strokeDasharray={RING_C}
                    initial={{ strokeDashoffset: RING_C }}
                    animate={{ strokeDashoffset: open ? RING_C * 0.25 : 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: open ? 2.2 : 0.25, ease: "easeInOut" }}
                  />
                )}
              </AnimatePresence>
            </svg>
            <span className="relative grid place-items-center overflow-hidden rounded-full" style={{ width: u(AVATAR), height: u(AVATAR) }}>
              <Avatar src={target.avatarUrl} name={target.name} initialSize={18} className="size-full" />
              <AnimatePresence>
                {(done || bad) && (
                  <motion.span
                    className="absolute inset-0 grid place-items-center rounded-full"
                    style={{ background: done ? "#30d158" : "rgba(255,69,58,0.85)" }}
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    exit={{ scale: 0 }}
                    transition={{ type: "spring", bounce: 0, duration: 0.3 }}
                  >
                    <FaIcon icon={done ? faCheck : faXmark} className="size-[calc(var(--u)*20)]" style={{ color: "#ffffff" }} />
                  </motion.span>
                )}
              </AnimatePresence>
            </span>
          </span>
          <span className="max-w-full truncate text-[calc(var(--u)*11)] font-medium" style={{ color: status ? ring : "rgba(255,255,255,0.75)" }}>
            {status ? lang(LABELS[status]) : target.name}
          </span>
        </button>
      </Tooltip>
    </motion.div>
  );
}

/** Nearby share radar: rings ripple out from me, nearby people sit on them; a ring around a face fills while their
 *  answer is pending and turns green / red with it. */
export default function TDropRadar({ rows, sends, onSend, onCancel }: { rows: TDropTarget[]; sends: TDropSend[]; onSend: (target: TDropTarget) => void; onCancel: (src: number) => void }) {
  const anim = useAnim();
  const me = useAppSelector((s) => s.settings.avatarUrl);
  const myName = useAppSelector((s) => s.settings.profileName || s.phone.accountEmail?.split("@")[0] || "");
  const ripples = anim.dur(1) > 0;
  const shown = rows.slice(0, SPOTS.length);

  return (
    <div className="pointer-events-none absolute bottom-[calc(var(--u)*118)] left-1/2">
      {[0, 1, 2].map((ring) => (
        <motion.span
          key={ring}
          aria-hidden
          className="absolute rounded-full border border-[rgba(56,189,248,0.4)]"
          style={{ width: u(80), height: u(80), left: u(-40), top: u(-40) }}
          animate={ripples ? { opacity: [0.55, 0], transform: ["scale(1)", "scale(8)"] } : { opacity: 0.35 - ring * 0.1, transform: `scale(${2.4 + ring * 2.4})` }}
          transition={ripples ? { delay: ring * 1.2, duration: 3.6, ease: "easeOut", repeat: Infinity } : { duration: 0 }}
        />
      ))}
      <div className="pointer-events-auto">
        <AnimatePresence>
          {shown.map((target, index) => (
            <Person
              key={target.src}
              target={target}
              index={index}
              send={sends.find((send) => send.src === target.src)}
              onSend={() => onSend(target)}
              onCancel={() => onCancel(target.src)}
            />
          ))}
        </AnimatePresence>
      </div>
      <div
        className="absolute grid place-items-center rounded-full bg-[rgba(255,255,255,0.06)] shadow-[inset_0_0_0_calc(var(--u)*1)_rgba(255,255,255,0.15)]"
        style={{ width: u(ME + 16), height: u(ME + 16), left: u(-(ME + 16) / 2), top: u(-(ME + 16) / 2) }}
      >
        <Avatar src={me || undefined} name={myName} initialSize={20} className="size-[calc(var(--u)*64)]" />
      </div>
    </div>
  );
}
