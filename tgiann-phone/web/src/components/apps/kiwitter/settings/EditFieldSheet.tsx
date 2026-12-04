import { useState } from "react";
import { useLang } from "@/hooks/useLang";
import { useSheetFocus } from "@/hooks/useSheetFocus";
import Sheet, { SHEET_TITLE_H } from "@/components/Sheet";
import { useSocialTheme } from "@/components/social/socialTheme";
import { cn } from "@/lib/utils";

export interface EditFieldSpec {
  title: string;
  value: string;
  maxLength: number;
  multiline?: boolean;
  /** Empty value is refused (name). */
  required?: boolean;
  placeholder?: string;
}

interface EditFieldSheetProps {
  /** null = closed; the last spec stays on screen while the sheet slides out. */
  spec: EditFieldSpec | null;
  onClose: () => void;
  /** Resolves true when the server took it; the sheet then closes. */
  onSave: (value: string) => Promise<boolean>;
}

/** One-field editor for a settings row: input or textarea, live counter, Save. */
export default function EditFieldSheet({
  spec,
  onClose,
  onSave,
}: EditFieldSheetProps) {
  const [shown, setShown] = useState({ spec, version: 0 });
  if (spec && spec !== shown.spec)
    setShown({ spec, version: shown.version + 1 });
  const current = shown.spec;
  return (
    <Sheet
      open={spec !== null}
      onClose={onClose}
      theme="kiwitter"
      title={current?.title ?? ""}
    >
      {current && (
        <EditFieldBody
          key={shown.version}
          spec={current}
          active={spec !== null}
          onSave={onSave}
          onClose={onClose}
        />
      )}
    </Sheet>
  );
}

function EditFieldBody({
  spec,
  active,
  onSave,
  onClose,
}: {
  spec: EditFieldSpec;
  active: boolean;
  onSave: (value: string) => Promise<boolean>;
  onClose: () => void;
}) {
  const lang = useLang();
  const t = useSocialTheme();
  const [draft, setDraft] = useState(spec.value);
  const [busy, setBusy] = useState(false);
  const inputRef = useSheetFocus<HTMLInputElement>(active && !spec.multiline);
  const areaRef = useSheetFocus<HTMLTextAreaElement>(
    active && spec.multiline === true,
  );

  const value = draft.trim();
  const over = draft.length > spec.maxLength;
  const canSave =
    !busy &&
    !over &&
    value !== spec.value.trim() &&
    (!spec.required || value.length > 0);

  const save = () => {
    if (!canSave) return;
    setBusy(true);
    onSave(value)
      .then((ok) => ok && onClose())
      .finally(() => setBusy(false));
  };

  const fieldClass =
    "w-full bg-transparent text-[calc(var(--u)*16)] leading-[calc(var(--u)*22)] outline-none placeholder:opacity-50";

  return (
    <div
      className="flex flex-col gap-[calc(var(--u)*12)] px-[calc(var(--u)*16)] pb-[calc(var(--u)*34)]"
      style={{ paddingTop: `calc(var(--u) * ${SHEET_TITLE_H + 4})` }}
    >
      <div
        className={cn(
          "flex rounded-[calc(var(--u)*16)] px-[calc(var(--u)*14)]",
          spec.multiline
            ? "py-[calc(var(--u)*12)]"
            : "h-[calc(var(--u)*50)] items-center",
        )}
        style={{
          background: t.input,
          boxShadow: over ? `inset 0 0 0 1px ${t.danger}` : undefined,
        }}
      >
        {spec.multiline ? (
          <textarea
            ref={areaRef}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            maxLength={spec.maxLength}
            placeholder={spec.placeholder}
            rows={4}
            className={cn(fieldClass, "resize-none")}
            style={{ color: t.text }}
          />
        ) : (
          <input
            ref={inputRef}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && save()}
            maxLength={spec.maxLength}
            placeholder={spec.placeholder}
            className={fieldClass}
            style={{ color: t.text }}
          />
        )}
      </div>
      <span
        className="self-end text-[calc(var(--u)*12)] leading-[calc(var(--u)*14)] tabular-nums"
        style={{ color: over ? t.danger : t.muted }}
      >
        {draft.length}/{spec.maxLength}
      </span>
      <button
        type="button"
        onClick={save}
        disabled={!canSave}
        className="h-[calc(var(--u)*46)] w-full cursor-pointer rounded-full text-[calc(var(--u)*16)] font-bold transition duration-150 hover:opacity-90 active:scale-97 disabled:cursor-default disabled:opacity-40"
        style={{ background: t.pill, color: t.pillText }}
      >
        {lang("UI_SOCIAL_SAVE")}
      </button>
    </div>
  );
}
