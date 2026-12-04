import { AtSign, Bell, Image, Landmark, MapPin, MessageSquare, Phone, VenetianMask } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { useLang } from "@/hooks/useLang";
import { setStreamerMode } from "@/store/settingsSlice";
import { STREAMER_HIDES, type StreamerHide } from "@/lib/streamerModel";
import { useSyncSettings } from "@/components/apps/settings/useSyncSettings";
import { Card, Row, Section } from "@/components/apps/settings/parts";

const ROWS: Record<StreamerHide, { icon: LucideIcon; color: string }> = {
  photos: { icon: Image, color: "#ff9500" },
  numbers: { icon: Phone, color: "#34c759" },
  notifications: { icon: Bell, color: "#ff3b30" },
  messages: { icon: MessageSquare, color: "#30b0c7" },
  emails: { icon: AtSign, color: "#007aff" },
  bank: { icon: Landmark, color: "#5856d6" },
  location: { icon: MapPin, color: "#ff2d55" },
};

/** Streamer mode: the master switch and what it hides, each one the player's own choice. */
export default function StreamerPage() {
  const dispatch = useAppDispatch();
  const lang = useLang();
  const sync = useSyncSettings();
  const mode = useAppSelector((s) => s.settings.streamerMode);
  const set = (patch: Parameters<typeof setStreamerMode>[0]) => {
    dispatch(setStreamerMode(patch));
    sync();
  };

  return (
    <div className="flex flex-col gap-[calc(var(--u)*20)] px-[calc(var(--u)*16)] pb-[calc(var(--u)*30)]">
      <Card>
        <Row icon={VenetianMask} iconBg="#8e44ff" label={lang("UI_STREAMER_MODE")} description={lang("UI_STREAMER_MODE_DESC")} toggle={{ on: mode.on, onChange: (on) => set({ on }) }} divider={false} />
      </Card>
      <Section title={lang("UI_STREAMER_HIDE")}>
        <Card>
          {STREAMER_HIDES.map((kind, i) => (
            <Row
              key={kind}
              icon={ROWS[kind].icon}
              iconBg={ROWS[kind].color}
              label={lang(`UI_STREAMER_HIDE_${kind.toUpperCase()}`)}
              description={lang(`UI_STREAMER_HIDE_${kind.toUpperCase()}_DESC`)}
              toggle={{ on: mode[kind], onChange: (on) => set({ [kind]: on }) }}
              divider={i < STREAMER_HIDES.length - 1}
            />
          ))}
        </Card>
      </Section>
    </div>
  );
}
