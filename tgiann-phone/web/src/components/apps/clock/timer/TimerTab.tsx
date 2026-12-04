import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Hourglass, Play } from "lucide-react";
import { useLang } from "@/hooks/useLang";
import { useAnim } from "@/lib/anim";
import VirtualList from "@/components/VirtualList";
import EmptyState from "@/components/common/EmptyState";
import DurationWheel from "@/components/apps/clock/common/DurationWheel";
import { Fab, LIST_END_PAD } from "@/components/apps/clock/common/ClockControls";
import { openClockSheet, useClockStore } from "@/components/apps/clock/clockStore";
import { startTimer } from "@/components/apps/clock/clockActions";
import TimerRunning from "@/components/apps/clock/timer/TimerRunning";
import PresetRow from "@/components/apps/clock/timer/PresetRow";
import type { ClockTheme } from "@/components/apps/clock/clockTheme";
import type { ClockPreset } from "@/components/apps/clock/clockTypes";

/** Picker value kept across tab switches. */
let lastDraft = 900;

/** Timer: pick a length (or a saved one) and start; while it runs the dial replaces the picker. */
export default function TimerTab({ t }: { t: ClockTheme }) {
  const lang = useLang();
  const anim = useAnim();
  const timer = useClockStore((s) => s.timer);
  const presets = useClockStore((s) => s.presets);
  const editing = useClockStore((s) => s.editing);
  const [draft, setDraftState] = useState(lastDraft);
  const setDraft = (seconds: number) => {
    lastDraft = seconds;
    setDraftState(seconds);
  };

  return (
    <AnimatePresence initial={false}>
      {timer ? (
        <motion.div key="running" {...anim.clockSwap} className="absolute inset-0">
          <TimerRunning timer={timer} t={t} />
        </motion.div>
      ) : (
        <motion.div key="idle" {...anim.clockSwap} className="absolute inset-0">
          <div className="absolute inset-x-0 top-[calc(var(--u)*116)]">
            <DurationWheel value={draft} onChange={setDraft} color={t.text} />
          </div>
          <div className="absolute inset-x-[calc(var(--u)*16)] top-[calc(var(--u)*326)] flex items-center justify-between text-[calc(var(--u)*14)] leading-[calc(var(--u)*20)]">
            <span style={{ color: t.muted }}>{lang("UI_CLOCK_PRESETS")}</span>
            <button type="button" onClick={() => openClockSheet({ kind: "preset" })} className="cursor-pointer font-medium transition-opacity duration-150 hover:opacity-70" style={{ color: t.accent }}>
              {lang("UI_CLOCK_ADD")}
            </button>
          </div>
          <VirtualList<ClockPreset>
            items={presets}
            estimateSize={46}
            gap={12}
            paddingStart={4}
            paddingEnd={LIST_END_PAD}
            getItemKey={(p) => p.id}
            renderItem={(p) => <PresetRow preset={p} t={t} editing={editing} />}
            empty={<EmptyState icon={Hourglass} theme={{ chip: t.card, text: t.text, muted: t.muted }} desc={lang("UI_CLOCK_EMPTY_PRESETS")} className="pt-[calc(var(--u)*20)]" />}
            className="absolute inset-x-0 top-[calc(var(--u)*354)] bottom-[calc(var(--u)*84)]"
          />
          <Fab label={lang("UI_CLOCK_START")} onPress={() => startTimer(draft)} t={t} disabled={draft <= 0}>
            <Play className="ml-[calc(var(--u)*4)] size-[calc(var(--u)*28)]" strokeWidth={0} fill="currentColor" />
          </Fab>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
