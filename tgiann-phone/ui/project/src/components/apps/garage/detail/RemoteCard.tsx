import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Lightbulb, Lock, LockOpen, Power, Radio } from "lucide-react";
import { useAnim } from "@/lib/anim";
import { useLang } from "@/hooks/useLang";
import { useAppSelector } from "@/app/hooks";
import RoundAction from "@/components/apps/garage/tiles/RoundAction";
import Section from "@/components/apps/garage/tiles/Section";
import { useNow } from "@/components/apps/garage/useNow";
import { errorText } from "@/components/apps/garage/vehicleText";
import type { useVehicleActions } from "@/components/apps/garage/useVehicleActions";
import type { GarageTheme } from "@/components/apps/garage/garageTheme";
import type { GarageRemoteConfig, PhoneVehicle, RemoteAction } from "@/components/apps/garage/garageTypes";

const FAR_ERRORS = new Set(["too_far", "out_of_range", "not_spawned"]);
/** How long a range failure keeps the buttons disabled before a retry is offered. */
const FAR_HOLD_MS = 8000;
const stamp = () => Date.now();

const BUTTONS: { action: RemoteAction; icon: typeof Lock; label: string; done: string }[] = [
  { action: "lock", icon: Lock, label: "UI_GARAGE_REMOTE_LOCK", done: "UI_GARAGE_REMOTE_LOCKED" },
  { action: "unlock", icon: LockOpen, label: "UI_GARAGE_REMOTE_UNLOCK", done: "UI_GARAGE_REMOTE_UNLOCKED" },
  { action: "lights", icon: Lightbulb, label: "UI_GARAGE_REMOTE_LIGHTS", done: "UI_GARAGE_REMOTE_LIGHTS_DONE" },
  { action: "engine", icon: Power, label: "UI_GARAGE_REMOTE_ENGINE", done: "UI_GARAGE_REMOTE_ENGINE_DONE" },
];

interface RemoteCardProps {
  v: PhoneVehicle;
  t: GarageTheme;
  remote: GarageRemoteConfig;
  actions: ReturnType<typeof useVehicleActions>;
}

/** Key fob: lock, unlock, flash + honk, engine. Works only on a car that is out and near; the reason shows under the buttons and in their tooltips. */
export default function RemoteCard({ v, t, remote, actions }: RemoteCardProps) {
  const lang = useLang();
  const anim = useAnim();
  const dict = useAppSelector((s) => s.lang.dict);
  const [result, setResult] = useState<{ ok: boolean; text: string; at: number; far: boolean } | null>(null);
  const now = useNow(result?.far ? result.at + FAR_HOLD_MS : null, 1000);
  const farHold = !!result?.far && now - result.at < FAR_HOLD_MS;

  const allowed = remote.actions ?? {};
  const buttons = BUTTONS.filter((b) => allowed[b.action === "unlock" ? "lock" : b.action] !== false);
  const block = v.state !== "out" ? lang("UI_GARAGE_REMOTE_BLOCK_PARKED") : farHold ? result?.text ?? "" : null;

  const press = async (action: RemoteAction, done: string) => {
    const res = await actions.remote(action);
    if (!res) return;
    const far = !res.ok && FAR_ERRORS.has(res.error ?? "");
    setResult({ ok: res.ok, text: res.ok ? lang(done) : errorText(res.error, dict), at: stamp(), far });
  };

  return (
    <Section
      title={lang("UI_GARAGE_REMOTE")}
      aside={
        <span className="flex items-center gap-[calc(var(--u)*4)] text-[calc(var(--u)*12)] leading-[calc(var(--u)*16)]" style={{ color: t.faint }}>
          <Radio className="size-[calc(var(--u)*12)]" strokeWidth={2.2} />
          {lang("UI_GARAGE_REMOTE_RANGE", remote.range)}
        </span>
      }
      t={t}
      pad={0}
    >
      <div className="flex items-start px-[calc(var(--u)*8)] pt-[calc(var(--u)*16)] pb-[calc(var(--u)*12)]">
        {buttons.map((b) => (
          <RoundAction
            key={b.action}
            icon={b.icon}
            label={lang(b.label)}
            hint={block ?? lang(b.label)}
            disabled={block !== null}
            busy={actions.busy === b.action}
            size={50}
            color={t.text}
            onPress={() => void press(b.action, b.done)}
            t={t}
          />
        ))}
      </div>
      <div className="relative h-[calc(var(--u)*34)] overflow-hidden px-[calc(var(--u)*16)]">
        <AnimatePresence initial={false}>
          <motion.p
            key={block ?? result?.text ?? "idle"}
            {...anim.garageStep}
            className="absolute inset-x-[calc(var(--u)*16)] top-0 truncate text-center text-[calc(var(--u)*13)] leading-[calc(var(--u)*20)]"
            style={{ color: block ? t.muted : result ? (result.ok ? t.state.garaged.fg : t.danger) : t.faint }}
          >
            {block ?? result?.text ?? lang("UI_GARAGE_REMOTE_IDLE")}
          </motion.p>
        </AnimatePresence>
      </div>
    </Section>
  );
}
