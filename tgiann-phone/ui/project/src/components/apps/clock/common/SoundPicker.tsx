import { useEffect, useRef } from "react";
import { Check, Volume2 } from "lucide-react";
import store from "@/app/store";
import { playSoundOnce } from "@/lib/sound";
import { cn } from "@/lib/utils";
import { useClockStore } from "@/components/apps/clock/clockStore";
import type { ClockTheme } from "@/components/apps/clock/clockTheme";

interface SoundPickerProps {
  value: string;
  onChange: (id: string) => void;
  t: ClockTheme;
}

/** Tone chips: picking one plays a short preview at the alarm volume (the previous preview stops). */
export default function SoundPicker({ value, onChange, t }: SoundPickerProps) {
  const sounds = useClockStore((s) => s.config.sounds);
  const stopPreview = useRef<(() => void) | null>(null);

  useEffect(() => () => stopPreview.current?.(), []);

  const pick = (id: string) => {
    onChange(id);
    stopPreview.current?.();
    stopPreview.current = playSoundOnce(id, store.getState().settings.volumes.alarm, () => {
      stopPreview.current = null;
    });
  };

  return (
    <div className="flex flex-wrap gap-[calc(var(--u)*8)]">
      {sounds.map((sound) => {
        const active = sound.id === value;
        return (
          <button
            key={sound.id}
            type="button"
            aria-pressed={active}
            onClick={() => pick(sound.id)}
            className={cn(
              "flex h-[calc(var(--u)*34)] cursor-pointer items-center gap-[calc(var(--u)*6)] rounded-full px-[calc(var(--u)*12)] text-[calc(var(--u)*13)] font-medium transition duration-150 active:scale-95",
              !active && "hover:opacity-75"
            )}
            style={{ background: active ? t.accent : t.field, color: active ? "#ffffff" : t.text }}
          >
            {active ? <Check className="size-[calc(var(--u)*14)]" strokeWidth={2.6} /> : <Volume2 className="size-[calc(var(--u)*14)]" strokeWidth={2} style={{ color: t.faint }} />}
            {sound.label}
          </button>
        );
      })}
    </div>
  );
}
