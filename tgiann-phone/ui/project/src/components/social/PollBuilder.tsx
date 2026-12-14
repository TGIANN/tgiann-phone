import { Plus, X } from "lucide-react";
import type { SocialPollDraft } from "@/types/social";
import { useLang } from "@/hooks/useLang";
import { useSocialTheme } from "@/components/social/socialTheme";
import IconButton from "@/components/common/IconButton";
import Segmented from "@/components/social/Segmented";
import { POLL_OPTION_MAX } from "@/components/social/pollDraft";

const DURATIONS = [
  { minutes: 60, key: "UI_SOCIAL_POLL_1H" },
  { minutes: 360, key: "UI_SOCIAL_POLL_6H" },
  { minutes: 1440, key: "UI_SOCIAL_POLL_1D" },
  { minutes: 4320, key: "UI_SOCIAL_POLL_3D" },
  { minutes: 10080, key: "UI_SOCIAL_POLL_7D" },
];

interface PollBuilderProps {
  poll: SocialPollDraft;
  maxOptions: number;
  maxDays: number;
  onChange: (poll: SocialPollDraft) => void;
  onRemove: () => void;
}

/** Poll editor under the draft: 2 options by default, more up to `maxOptions`, per-option counter, length picker. */
export default function PollBuilder({ poll, maxOptions, maxDays, onChange, onRemove }: PollBuilderProps) {
  const t = useSocialTheme();
  const lang = useLang();
  const durations = DURATIONS.filter((d) => d.minutes <= maxDays * 1440);
  const setOption = (i: number, text: string) => onChange({ ...poll, options: poll.options.map((o, j) => (j === i ? text : o)) });

  return (
    <div className="flex flex-col gap-[calc(var(--u)*8)] rounded-[calc(var(--u)*18)] p-[calc(var(--u)*12)]" style={{ border: `1px solid ${t.divider}` }}>
      <div className="flex items-center justify-between">
        <span className="text-[calc(var(--u)*15)] font-bold" style={{ color: t.text }}>
          {lang("UI_SOCIAL_POLL")}
        </span>
        <IconButton label={lang("UI_SOCIAL_POLL_REMOVE")} size={28} onClick={onRemove} style={{ background: t.chip, color: t.text }}>
          <X className="size-[calc(var(--u)*15)]" strokeWidth={2.4} />
        </IconButton>
      </div>
      {poll.options.map((option, i) => (
        <div key={i} className="flex items-center gap-[calc(var(--u)*6)]">
          <label className="flex h-[calc(var(--u)*40)] min-w-0 flex-1 items-center gap-[calc(var(--u)*8)] rounded-[calc(var(--u)*10)] px-[calc(var(--u)*12)]" style={{ background: t.input }}>
            <input
              value={option}
              maxLength={POLL_OPTION_MAX}
              onChange={(e) => setOption(i, e.target.value)}
              onKeyDown={(e) => e.stopPropagation()}
              placeholder={lang("UI_SOCIAL_POLL_OPTION", i + 1)}
              className="min-w-0 flex-1 bg-transparent text-[calc(var(--u)*15)] outline-none"
              style={{ color: t.text }}
            />
            {option.length > 0 && (
              <span className="shrink-0 text-[calc(var(--u)*12)] tabular-nums" style={{ color: t.muted }}>
                {option.length}/{POLL_OPTION_MAX}
              </span>
            )}
          </label>
          {i >= 2 && (
            <IconButton label={lang("UI_SOCIAL_DELETE")} size={28} onClick={() => onChange({ ...poll, options: poll.options.filter((_, j) => j !== i) })} style={{ color: t.muted }}>
              <X className="size-[calc(var(--u)*15)]" strokeWidth={2.2} />
            </IconButton>
          )}
        </div>
      ))}
      {poll.options.length < maxOptions && (
        <button
          type="button"
          onClick={() => onChange({ ...poll, options: [...poll.options, ""] })}
          className="flex h-[calc(var(--u)*36)] w-fit cursor-pointer items-center gap-[calc(var(--u)*6)] rounded-full px-[calc(var(--u)*10)] text-[calc(var(--u)*14)] font-semibold transition duration-150 hover:bg-[var(--poll-hover)] active:scale-96"
          style={{ color: t.accent, "--poll-hover": t.hover } as React.CSSProperties}
        >
          <Plus className="size-[calc(var(--u)*16)]" strokeWidth={2.4} />
          {lang("UI_SOCIAL_POLL_ADD_OPTION")}
        </button>
      )}
      <span className="pt-[calc(var(--u)*4)] text-[calc(var(--u)*13)] font-medium" style={{ color: t.muted }}>
        {lang("UI_SOCIAL_POLL_LENGTH")}
      </span>
      <Segmented
        value={String(poll.durationMinutes)}
        options={durations.map((d) => ({ value: String(d.minutes), label: lang(d.key) }))}
        onChange={(value) => onChange({ ...poll, durationMinutes: Number(value) })}
        className="[&_button]:text-[calc(var(--u)*12)]"
      />
    </div>
  );
}
