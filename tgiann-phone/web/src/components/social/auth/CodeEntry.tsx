import { Mail, RotateCw } from "lucide-react";
import { useLang } from "@/hooks/useLang";
import { useSheetFocus } from "@/hooks/useSheetFocus";
import CodeBoxes from "@/components/social/auth/CodeBoxes";
import AuthNotice from "@/components/social/auth/AuthNotice";
import AuthButton from "@/components/social/auth/AuthButton";
import { clock, CODE_LENGTH } from "@/components/social/auth/authErrors";
import { useSocialTheme } from "@/components/social/socialTheme";
import CodeSuggestionChip from "@/components/otp/CodeSuggestionChip";
import { useOneTimeCodeSuggestion } from "@/lib/otp/useOneTimeCodeSuggestion";
import { openMailApp } from "@/components/social/auth/openMailApp";
import type { CodeFlow } from "@/components/social/auth/useCodeFlow";

interface CodeEntryProps {
  flow: CodeFlow;
  /** Full address the code went to (Mail opens on its inbox); omitted when only a masked one is known. */
  address?: string;
  onComplete?: (code: string) => void;
  busy?: boolean;
  /** Focus the boxes once the screen has slid in. */
  active?: boolean;
}

/** The code suggestion, the six boxes, the status line, Open Mail and the resend countdown. */
export default function CodeEntry({ flow, address, onComplete, busy = false, active = true }: CodeEntryProps) {
  const lang = useLang();
  const inputRef = useSheetFocus<HTMLInputElement>(active && !flow.dead, 420);
  const waiting = flow.resendLeft > 0;
  const t = useSocialTheme();
  const otp = useOneTimeCodeSuggestion(CODE_LENGTH);
  const offer = otp.suggestion && !busy && !flow.dead && otp.suggestion.code !== flow.code ? otp.suggestion : null;

  const fill = () => {
    const code = otp.take();
    if (!code) return;
    flow.setCode(code);
    onComplete?.(code);
  };

  return (
    <div className="flex flex-col">
      <CodeSuggestionChip suggestion={offer} theme={{ surface: t.card, surfaceHover: t.input, text: t.text, muted: t.muted, accent: t.accent, divider: t.divider }} onPick={fill} />
      <CodeBoxes value={flow.code} onChange={flow.setCode} onComplete={onComplete} invalid={flow.error !== null && !flow.info} disabled={busy || flow.dead} shake={flow.shake} inputRef={inputRef} />
      <AuthNotice error={flow.error} info={flow.info} hint={busy ? lang("UI_SOCIAL_AUTH_VERIFYING") : lang("UI_SOCIAL_AUTH_CODE_HINT")} className="mt-[calc(var(--u)*6)]" />
      <div className="mt-[calc(var(--u)*6)] flex flex-col gap-[calc(var(--u)*6)]">
        <AuthButton variant="secondary" onClick={() => openMailApp(address)} icon={<Mail className="size-[calc(var(--u)*19)]" strokeWidth={2.2} />}>
          {lang("UI_SOCIAL_AUTH_OPEN_MAIL")}
        </AuthButton>
        <AuthButton variant="text" onClick={() => void flow.sendAgain()} disabled={waiting} busy={flow.resending} icon={waiting ? undefined : <RotateCw className="size-[calc(var(--u)*16)]" strokeWidth={2.4} />}>
          <span className="tabular-nums">{waiting ? lang("UI_SOCIAL_AUTH_RESEND_IN", clock(flow.resendLeft)) : lang("UI_SOCIAL_AUTH_RESEND")}</span>
        </AuthButton>
      </div>
    </div>
  );
}
