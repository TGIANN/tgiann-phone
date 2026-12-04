import { useState, type CSSProperties } from "react";
import { useAppSelector } from "@/app/hooks";
import type { SocialReportKind, SocialReportReason } from "@/types/social";
import Sheet from "@/components/Sheet";
import Avatar from "@/components/Avatar";
import { useLang } from "@/hooks/useLang";
import { useSheetFocus } from "@/hooks/useSheetFocus";
import { useSocial } from "@/components/social/SocialContext";
import { useSocialTheme } from "@/components/social/socialTheme";
import { useSocialActions } from "@/components/social/useSocialActions";
import ReportReasonRow from "@/components/social/ReportReasonRow";
import { SOCIAL_REPORT_REASONS } from "@/components/social/socialLabels";

const NOTE_MAX = 200;
const TITLE_KEY: Record<SocialReportKind, string> = { post: "UI_SOCIAL_REPORT_POST", profile: "UI_SOCIAL_REPORT_PROFILE", message: "UI_SOCIAL_REPORT_CONVERSATION" };

interface ReportSheetProps {
  open: boolean;
  onClose: () => void;
  kind: SocialReportKind;
  targetId: number;
  /** Name (profile / message sender) or post excerpt. */
  targetLabel: string;
  /** @handle or author line, in the accent under the label. */
  targetSub?: string;
  targetAvatar?: string | null;
  /** Default: the limits' `reportReasons`, else SOCIAL_REPORT_REASONS. */
  reasons?: SocialReportReason[];
  /** Resolves true on success (the sheet closes). Default: `useSocialActions().report` (toasts). */
  onSubmit?: (reason: SocialReportReason, note: string) => Promise<boolean> | boolean;
}

/** Report screen as a sheet (Figma 827-9675 in the app theme): target header, "Select reason" radio rows, optional note, red Report pill. */
export default function ReportSheet({ open, onClose, kind, ...body }: ReportSheetProps) {
  const { app } = useSocial();
  const lang = useLang();
  const [session, setSession] = useState({ open, key: 0 });
  if (open !== session.open) setSession({ open, key: open ? session.key + 1 : session.key });

  return (
    <Sheet open={open} onClose={onClose} theme={app} draggable={false} title={lang(TITLE_KEY[kind])}>
      <ReportBody key={session.key} active={open} kind={kind} onDone={onClose} {...body} />
    </Sheet>
  );
}

type BodyProps = Omit<ReportSheetProps, "open" | "onClose"> & { active: boolean; onDone: () => void };

function ReportBody({ active, kind, targetId, targetLabel, targetSub, targetAvatar, reasons, onSubmit, onDone }: BodyProps) {
  const { app } = useSocial();
  const t = useSocialTheme();
  const lang = useLang();
  const actions = useSocialActions();
  const configured = useAppSelector((s) => s.social.apps[app]?.limits?.reportReasons);
  const list = reasons ?? (configured && configured.length > 0 ? configured : SOCIAL_REPORT_REASONS);
  const [reason, setReason] = useState<SocialReportReason | null>(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const firstRef = useSheetFocus<HTMLButtonElement>(active);

  const submit = async () => {
    if (!reason || busy) return;
    setBusy(true);
    const ok = await Promise.resolve(onSubmit ? onSubmit(reason, note) : actions.report(kind, targetId, reason, note)).catch(() => false);
    setBusy(false);
    if (ok) onDone();
  };

  return (
    <div className="flex flex-col px-[calc(var(--u)*20)] pt-[calc(var(--u)*72)] pb-[calc(var(--u)*34)]">
      <div className="flex flex-col items-center gap-[calc(var(--u)*6)] pb-[calc(var(--u)*20)]" style={{ borderBottom: `1px solid ${t.divider}` }}>
        {kind !== "post" && <Avatar src={targetAvatar} name={targetLabel} initialSize={28} className="mb-[calc(var(--u)*6)] size-[calc(var(--u)*76)]" />}
        <p className={kind === "post" ? "line-clamp-3 text-center text-[calc(var(--u)*16)] leading-[calc(var(--u)*22)]" : "max-w-full truncate text-[calc(var(--u)*22)] leading-[calc(var(--u)*28)] font-medium"} style={{ color: t.text }}>
          {targetLabel}
        </p>
        {targetSub && (
          <p className="max-w-full truncate text-[calc(var(--u)*15)] leading-[calc(var(--u)*20)] font-medium" style={{ color: t.accent }}>
            {targetSub}
          </p>
        )}
      </div>
      <p className="pt-[calc(var(--u)*18)] pb-[calc(var(--u)*6)] text-[calc(var(--u)*18)] leading-[calc(var(--u)*24)] font-bold" style={{ color: t.text }}>
        {lang("UI_SOCIAL_REPORT_REASON")}
      </p>
      <div role="radiogroup" aria-label={lang("UI_SOCIAL_REPORT_REASON")} className="flex flex-col">
        {list.map((id, i) => (
          <ReportReasonRow key={id} ref={i === 0 ? firstRef : undefined} label={lang(`UI_SOCIAL_REPORT_${id.toUpperCase()}`)} selected={reason === id} onSelect={() => setReason(id)} />
        ))}
      </div>
      <textarea
        value={note}
        maxLength={NOTE_MAX}
        rows={2}
        onChange={(e) => setNote(e.target.value)}
        onKeyDown={(e) => e.stopPropagation()}
        placeholder={lang("UI_SOCIAL_REPORT_NOTE")}
        className="mt-[calc(var(--u)*12)] resize-none rounded-[calc(var(--u)*14)] px-[calc(var(--u)*14)] py-[calc(var(--u)*10)] text-[calc(var(--u)*15)] leading-[calc(var(--u)*21)] outline-none placeholder:opacity-60"
        style={{ background: t.input, color: t.text, "--social-accent": t.accent } as CSSProperties}
      />
      <button
        type="button"
        onClick={() => void submit()}
        disabled={!reason || busy}
        className="mt-[calc(var(--u)*20)] h-[calc(var(--u)*44)] cursor-pointer rounded-full text-[calc(var(--u)*17)] font-semibold text-white transition duration-150 hover:brightness-110 active:scale-97 disabled:cursor-default disabled:opacity-40 disabled:hover:brightness-100"
        style={{ background: t.danger }}
      >
        {lang("UI_SOCIAL_REPORT")}
      </button>
    </div>
  );
}
