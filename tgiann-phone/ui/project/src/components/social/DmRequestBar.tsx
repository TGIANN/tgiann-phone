import { useLang } from "@/hooks/useLang";
import { cn } from "@/lib/utils";
import { useSocialTheme } from "@/components/social/socialTheme";

interface DmRequestBarProps {
  onAccept: () => void;
  onDecline: () => void;
  onBlock: () => void;
  /** An answer is in flight: buttons wait. */
  busy?: boolean;
}

/** Message request banner (ChatView `banner`): one line why, accent Accept, muted Decline, red Block. */
export default function DmRequestBar({ onAccept, onDecline, onBlock, busy = false }: DmRequestBarProps) {
  const t = useSocialTheme();
  const lang = useLang();
  const pill = "h-[calc(var(--u)*34)] flex-1 cursor-pointer rounded-full text-[calc(var(--u)*15)] font-semibold transition duration-150 active:scale-96 disabled:cursor-default disabled:opacity-50";

  return (
    <div className="flex flex-col gap-[calc(var(--u)*12)] rounded-[calc(var(--u)*20)] p-[calc(var(--u)*14)] shadow-[0_calc(var(--u)*6)_calc(var(--u)*20)_rgba(0,0,0,0.18)]" style={{ background: t.card }}>
      <p className="text-center text-[calc(var(--u)*14)] leading-[calc(var(--u)*19)]" style={{ color: t.muted }}>
        {lang("UI_SOCIAL_DM_REQUEST_DESC")}
      </p>
      <div className="flex items-center gap-[calc(var(--u)*8)]">
        <button type="button" onClick={onBlock} disabled={busy} className={cn(pill, "flex-none px-[calc(var(--u)*14)] hover:bg-[rgba(244,33,46,0.1)]")} style={{ color: t.danger }}>
          {lang("UI_SOCIAL_BLOCK")}
        </button>
        <button type="button" onClick={onDecline} disabled={busy} className={cn(pill, "hover:opacity-80")} style={{ background: t.chip, color: t.text }}>
          {lang("UI_SOCIAL_DECLINE")}
        </button>
        <button type="button" onClick={onAccept} disabled={busy} className={cn(pill, "hover:brightness-110")} style={{ background: t.accent, color: "#ffffff" }}>
          {lang("UI_SOCIAL_ACCEPT")}
        </button>
      </div>
    </div>
  );
}
