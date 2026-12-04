import { useEffect } from "react";
import { motion } from "motion/react";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { useLang } from "@/hooks/useLang";
import { setActionSlot } from "@/store/settingsSlice";
import { setActionGesture } from "@/store/settingsAppSlice";
import { TGI_KEY_ACTIONS, ACTION_GESTURES, type ActionGesture, type ActionSlot } from "@/store/tgiKeyTypes";
import { ACTION_META, GESTURE_KEYS } from "@/lib/tgiKeyMeta";
import { useSyncSettings } from "@/components/apps/settings/useSyncSettings";
import { ACTION_SPAN } from "@/components/sideButtons/sideButtonGeometry";
import ActionStage from "@/components/apps/settings/tgiKey/ActionStage";
import ActionOptionPill from "@/components/apps/settings/tgiKey/ActionOptionPill";
import ActionPager from "@/components/apps/settings/tgiKey/ActionPager";

/** Screen height in u and where sub page content starts under the header (SettingsApp). */
const SCREEN_H = 844;
const CONTENT_TOP = 132;

/** Single press / double press / hold switch on the black stage. */
function GestureSwitch({ value, onChange }: { value: ActionGesture; onChange: (gesture: ActionGesture) => void }) {
  const lang = useLang();
  const index = ACTION_GESTURES.indexOf(value);
  return (
    <div className="relative mx-[calc(var(--u)*24)] flex h-[calc(var(--u)*36)] rounded-full bg-[rgba(255,255,255,0.1)] p-[calc(var(--u)*3)]">
      <motion.span
        aria-hidden
        className="absolute top-[calc(var(--u)*3)] bottom-[calc(var(--u)*3)] left-[calc(var(--u)*3)] rounded-full bg-white"
        style={{ width: `calc((100% - var(--u) * 6) / ${ACTION_GESTURES.length})` }}
        initial={false}
        animate={{ x: `${index * 100}%` }}
        transition={{ type: "spring", bounce: 0, duration: 0.35 }}
      />
      {ACTION_GESTURES.map((gesture) => (
        <button
          key={gesture}
          type="button"
          onClick={() => onChange(gesture)}
          className="relative flex-1 cursor-pointer rounded-full text-[calc(var(--u)*13)] font-semibold transition-colors duration-200"
          style={{ color: gesture === value ? "#000000" : "rgba(255,255,255,0.75)" }}
        >
          {lang(GESTURE_KEYS[gesture])}
        </button>
      ))}
    </div>
  );
}

/** phone TGI Key screen: a black stage, the button's spot lit on the screen edge right beside the real button,
 *  one action per gesture (single press, double press, hold); swipe through the actions, the page you stop on is it. */
export default function TgiKeyPage() {
  const dispatch = useAppDispatch();
  const sync = useSyncSettings();
  const gesture = useAppSelector((s) => s.settingsApp.actionGesture);
  const slot = useAppSelector((s) => s.settings.tgiKey[gesture]);
  const index = TGI_KEY_ACTIONS.indexOf(slot.action);
  const { color } = ACTION_META[slot.action];

  const change = (patch: Partial<ActionSlot>) => {
    dispatch(setActionSlot({ gesture, patch }));
    sync();
  };
  const go = (next: number) => {
    const clamped = Math.min(TGI_KEY_ACTIONS.length - 1, Math.max(0, next));
    if (clamped !== index) change({ action: TGI_KEY_ACTIONS[clamped] });
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") go(index - 1);
      if (e.key === "ArrowRight") go(index + 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const markTop = ACTION_SPAN.top * SCREEN_H - CONTENT_TOP;
  const markH = (ACTION_SPAN.bottom - ACTION_SPAN.top) * SCREEN_H;

  return (
    <div className="relative flex h-[calc(var(--u)*712)] flex-col">
      <motion.span
        className="pointer-events-none absolute left-0 w-[calc(var(--u)*140)]"
        style={{ top: `calc(var(--u) * ${markTop - 30})`, height: `calc(var(--u) * ${markH + 60})`, background: `radial-gradient(ellipse at 0% 50%, ${color}59 0%, ${color}00 70%)` }}
        animate={{ opacity: [0.6, 1, 0.6] }}
        transition={{ duration: 2.2, ease: "easeInOut", repeat: Infinity }}
      />
      <span
        className="pointer-events-none absolute left-0 w-[calc(var(--u)*5)] rounded-r-full transition-[background-color,box-shadow] duration-300"
        style={{ top: `calc(var(--u) * ${markTop})`, height: `calc(var(--u) * ${markH})`, background: color, boxShadow: `0 0 calc(var(--u) * 12) ${color}` }}
      />
      <div className="relative z-10 pt-[calc(var(--u)*6)]">
        <GestureSwitch value={gesture} onChange={(next) => dispatch(setActionGesture(next))} />
      </div>
      <div className="min-h-0 flex-1">
        <ActionStage key={gesture} index={index} onIndex={go} />
      </div>
      <div className="flex h-[calc(var(--u)*56)] items-center justify-center px-[calc(var(--u)*24)]">
        <ActionOptionPill config={slot} onChange={change} />
      </div>
      <div className="pb-[calc(var(--u)*40)] pt-[calc(var(--u)*6)]">
        <ActionPager index={index} onIndex={go} />
      </div>
    </div>
  );
}
