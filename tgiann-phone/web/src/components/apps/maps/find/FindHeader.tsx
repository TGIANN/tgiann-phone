import { ChevronLeft, Smartphone, UserRound, UsersRound } from "lucide-react";
import { useLang } from "@/hooks/useLang";
import Segmented from "@/components/common/Segmented";
import IconButton from "@/components/common/IconButton";
import type { FindSection } from "@/components/apps/maps/find/findNav";
import { useFindTheme } from "@/components/apps/maps/find/findTheme";

interface FindHeaderProps {
  section: FindSection;
  onSection: (section: FindSection) => void;
  /** A person / device card is open: the header turns into a back row. */
  back: boolean;
  onBack: () => void;
  requests: number;
}

/** People / Devices / Me switch, or the back row of an open card. */
export default function FindHeader({ section, onSection, back, onBack, requests }: FindHeaderProps) {
  const t = useFindTheme();
  const lang = useLang();

  if (back) {
    return (
      <div className="flex h-[calc(var(--u)*34)] items-center gap-[calc(var(--u)*8)]">
        <IconButton label={lang("UI_MAPS_BACK")} side="right" size={34} bg={t.chip} color={t.text} onClick={onBack}>
          <ChevronLeft className="w-[calc(var(--u)*20)]" strokeWidth={2.4} />
        </IconButton>
        <span className="text-[calc(var(--u)*15)] font-semibold" style={{ color: t.muted }}>
          {lang(section === "devices" ? "UI_MAPS_DEVICES" : "UI_MAPS_PEOPLE")}
        </span>
      </div>
    );
  }

  return (
    <div className="relative">
      <Segmented
        value={section}
        onChange={onSection}
        size="sm"
        theme={t.segmented}
        options={[
          { value: "people", label: lang("UI_MAPS_PEOPLE"), icon: UsersRound },
          { value: "devices", label: lang("UI_MAPS_DEVICES"), icon: Smartphone },
          { value: "me", label: lang("UI_MAPS_ME"), icon: UserRound },
        ]}
      />
      {requests > 0 && (
        <span
          className="pointer-events-none absolute top-[calc(var(--u)*-4)] left-[calc((100%/3)-var(--u)*18)] flex h-[calc(var(--u)*18)] min-w-[calc(var(--u)*18)] items-center justify-center rounded-full px-[calc(var(--u)*5)] text-[calc(var(--u)*11)] font-bold text-white"
          style={{ background: t.danger }}
        >
          {requests}
        </span>
      )}
    </div>
  );
}
