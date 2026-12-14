import type { CSSProperties } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useLang } from "@/hooks/useLang";
import { useAnim } from "@/lib/anim";
import NotifAppIcon from "@/components/notif/NotifAppIcon";
import type { OtpCode } from "@/lib/otp/otpStore";
import { OTP_SOURCES } from "@/lib/otp/otpSources";

export interface CodeSuggestionTheme {
  surface: string;
  surfaceHover: string;
  text: string;
  muted: string;
  accent: string;
  divider: string;
}

interface CodeSuggestionChipProps {
  /** Null hides the chip (no fresh code, field busy or already holding it). */
  suggestion: OtpCode | null;
  theme: CodeSuggestionTheme;
  onPick: () => void;
}

/** "From Messages 123456" suggestion over a code field (Messages, Mail, Kiwitter): the source app, who sent it and the code; a tap fills it in. */
export default function CodeSuggestionChip({ suggestion, theme, onPick }: CodeSuggestionChipProps) {
  const anim = useAnim();
  return (
    <AnimatePresence initial={false}>
      {suggestion && (
        <motion.div key="otp" {...anim.otpRow} className="overflow-hidden">
          <motion.div {...anim.otpCard} className="pb-[calc(var(--u)*10)]">
            <AnimatePresence initial={false} mode="popLayout">
              <motion.div key={suggestion.ref} {...anim.otpSwap}>
                <ChipButton suggestion={suggestion} theme={theme} onPick={onPick} />
              </motion.div>
            </AnimatePresence>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function ChipButton({ suggestion, theme, onPick }: { suggestion: OtpCode; theme: CodeSuggestionTheme; onPick: () => void }) {
  const lang = useLang();
  const info = OTP_SOURCES[suggestion.source];
  const sender = info.useSenderName(suggestion.sender);
  const vars = { "--otp-bg": theme.surface, "--otp-bg-hover": theme.surfaceHover, "--otp-ring": theme.accent, "--otp-line": theme.divider } as CSSProperties;

  return (
    <button
      type="button"
      onClick={onPick}
      aria-label={lang("UI_OTP_FILL", suggestion.code)}
      data-otp-chip={suggestion.source}
      className="flex w-full items-center gap-[calc(var(--u)*12)] rounded-[calc(var(--u)*14)] border border-[var(--otp-line)] bg-[var(--otp-bg)] py-[calc(var(--u)*10)] pr-[calc(var(--u)*16)] pl-[calc(var(--u)*10)] text-left transition-[background-color,transform,translate,scale,rotate] duration-150 ease-out outline-none hover:bg-[var(--otp-bg-hover)]*2)] active:scale-97"
      style={vars}
    >
      <NotifAppIcon appId={info.appId} size={34} />
      <span className="flex min-w-0 flex-1 flex-col gap-[calc(var(--u)*2)]">
        <span className="truncate text-[calc(var(--u)*14)] leading-[calc(var(--u)*18)] font-semibold" style={{ color: theme.text }}>
          {lang(info.label)}
        </span>
        {sender && (
          <span className="truncate text-[calc(var(--u)*12)] leading-[calc(var(--u)*16)]" style={{ color: theme.muted }}>
            {sender}
          </span>
        )}
      </span>
      <span className="shrink-0 text-[calc(var(--u)*24)] leading-none font-bold tracking-[0.06em] tabular-nums" style={{ color: theme.accent }}>
        {suggestion.code}
      </span>
    </button>
  );
}
