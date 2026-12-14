import type { CSSProperties, ReactNode } from "react";
import { Check, Mail, PenLine } from "lucide-react";
import { useLang } from "@/hooks/useLang";
import Sheet, { SHEET_TITLE_H } from "@/components/Sheet";
import VirtualList from "@/components/VirtualList";
import { useSocialTheme } from "@/components/social/socialTheme";

const ROW_H = 56;
const GAP = 6;
const MAX_ROWS = 4;

interface EmailPickerSheetProps {
  open: boolean;
  app: string;
  addresses: string[];
  selected: string;
  onClose: () => void;
  onPick: (address: string) => void;
  onOther: () => void;
}

/** Mailboxes signed in on this phone, then "Use another address". */
export default function EmailPickerSheet({ open, app, addresses, selected, onClose, onPick, onOther }: EmailPickerSheetProps) {
  const lang = useLang();
  const t = useSocialTheme();
  const rows = Math.min(addresses.length, MAX_ROWS + (addresses.length > MAX_ROWS ? 0.5 : 0));
  const height = rows * ROW_H + Math.max(0, Math.ceil(rows) - 1) * GAP;

  return (
    <Sheet open={open} onClose={onClose} theme={app} title={lang("UI_SOCIAL_AUTH_EMAIL_SHEET_TITLE")} zClass="z-40">
      <div className="flex flex-col gap-[calc(var(--u)*10)] px-[calc(var(--u)*16)] pb-[calc(var(--u)*34)]" style={{ paddingTop: `calc(var(--u) * ${SHEET_TITLE_H + 4})` }}>
        <span className="px-[calc(var(--u)*4)] text-[calc(var(--u)*13)] font-semibold tracking-[0.02em] uppercase" style={{ color: t.muted }}>
          {lang("UI_SOCIAL_AUTH_EMAIL_ON_PHONE")}
        </span>
        <div style={{ height: `calc(var(--u) * ${height})` }}>
          <VirtualList
            items={addresses}
            estimateSize={ROW_H}
            gap={GAP}
            getItemKey={(a) => a}
            className="ph-scroll h-full"
            renderItem={(address) => (
              <PickRow icon={<Mail className="size-[calc(var(--u)*18)]" strokeWidth={2.2} />} label={address} selected={address === selected} onPress={() => onPick(address)} />
            )}
          />
        </div>
        <PickRow icon={<PenLine className="size-[calc(var(--u)*18)]" strokeWidth={2.2} />} label={lang("UI_SOCIAL_AUTH_EMAIL_OTHER")} accent onPress={onOther} />
      </div>
    </Sheet>
  );
}

function PickRow({ icon, label, selected = false, accent = false, onPress }: { icon: ReactNode; label: string; selected?: boolean; accent?: boolean; onPress: () => void }) {
  const t = useSocialTheme();
  return (
    <div className="rounded-[calc(var(--u)*16)]" style={{ background: t.input }}>
    <button
      type="button"
      onClick={onPress}
      aria-pressed={selected}
      className="flex w-full cursor-pointer items-center gap-[calc(var(--u)*12)] rounded-[calc(var(--u)*16)] pr-[calc(var(--u)*14)] pl-[calc(var(--u)*8)] text-left transition duration-150 hover:bg-[var(--auth-row-hover)] active:scale-98"
      style={{ height: `calc(var(--u) * ${ROW_H})`, outlineColor: t.accent, "--auth-row-hover": t.hover } as CSSProperties}
    >
      <span className="flex size-[calc(var(--u)*40)] shrink-0 items-center justify-center rounded-full" style={{ background: `${t.accent}1f`, color: t.accent }}>
        {icon}
      </span>
      <span className="min-w-0 flex-1 truncate text-[calc(var(--u)*16)] font-medium" style={{ color: accent ? t.accent : t.text }}>
        {label}
      </span>
      {selected && <Check aria-hidden className="size-[calc(var(--u)*19)] shrink-0" style={{ color: t.accent }} strokeWidth={2.6} />}
    </button>
    </div>
  );
}
