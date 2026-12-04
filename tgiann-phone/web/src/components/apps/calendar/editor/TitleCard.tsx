import { CalendarPlus } from "lucide-react";
import { useLang } from "@/hooks/useLang";
import { FieldError } from "./EditorFields";
import { useEditorTokens } from "./editorTokens";

interface TitleCardProps {
  title: string;
  onTitle: (value: string) => void;
  maxLength: number;
  subtitle: string;
  error?: string;
}

/** Icon card with the editable event title (Figma 249:1802). */
export default function TitleCard({ title, onTitle, maxLength, subtitle, error }: TitleCardProps) {
  const lang = useLang();
  const tk = useEditorTokens();
  return (
    <div className="flex flex-col">
      <label
        className="flex h-[calc(var(--u)*160)] cursor-text flex-col items-center justify-center gap-[calc(var(--u)*12)] rounded-[calc(var(--u)*12)] px-[calc(var(--u)*20)] focus-within:[outline:calc(var(--u)*2)_solid_var(--ed-accent)]"
        style={{ background: tk.card, boxShadow: tk.cardShadow }}
      >
        <CalendarPlus className="size-[calc(var(--u)*48)] shrink-0" strokeWidth={1.5} style={{ color: tk.cardIcon }} />
        <span className="flex w-full flex-col items-center gap-[calc(var(--u)*4)]">
          <input
            data-field
            value={title}
            maxLength={maxLength}
            spellCheck={false}
            placeholder={lang("UI_CAL_ED_TITLE_PH")}
            aria-invalid={Boolean(error)}
            onChange={(e) => onTitle(e.target.value)}
            className="w-full bg-transparent text-center text-[calc(var(--u)*18)] leading-[calc(var(--u)*24)] font-semibold outline-none placeholder:text-[var(--ed-text)]"
            style={{ color: tk.text }}
          />
          <span className="max-w-full truncate text-[calc(var(--u)*14)] leading-[calc(var(--u)*20)]" style={{ color: tk.subtitle }}>
            {subtitle}
          </span>
        </span>
      </label>
      {error && (
        <span className="pt-[calc(var(--u)*8)]">
          <FieldError text={error} />
        </span>
      )}
    </div>
  );
}
