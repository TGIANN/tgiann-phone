import { X } from "lucide-react";
import GlassButton from "@/components/GlassButton";
import Tooltip from "@/components/Tooltip";
import { useLang } from "@/hooks/useLang";
import { Spinner } from "./SheetParts";
import { useEditorTokens } from "./editorTokens";

interface EditorHeaderProps {
  title: string;
  onClose: () => void;
  /** Omit to hide the Save pill (read-only notice). */
  onSave?: () => void;
  busy?: boolean;
}

/** Close button, centered title and the blue Save pill (Figma 249:1790). */
export default function EditorHeader({ title, onClose, onSave, busy }: EditorHeaderProps) {
  const lang = useLang();
  const tk = useEditorTokens();
  return (
    <div className="absolute inset-x-[calc(var(--u)*16)] top-[calc(var(--u)*60)] z-20 flex h-[calc(var(--u)*44)] items-center justify-between">
      <Tooltip label={lang("UI_CAL_ED_CLOSE")} side="bottom" className="inline-flex">
        <span className="inline-flex">
          <GlassButton variant={tk.dark ? "glass" : "white"} noBlur onPress={onClose}>
            <X className="w-[calc(var(--u)*24)]" strokeWidth={1.8} />
          </GlassButton>
        </span>
      </Tooltip>
      <p
        className="pointer-events-none absolute left-1/2 max-w-[calc(var(--u)*170)] truncate text-center text-[calc(var(--u)*18)] leading-[calc(var(--u)*24)] font-medium -translate-x-1/2"
        style={{ color: tk.text }}
      >
        {title}
      </p>
      {onSave && (
        <button
          type="button"
          onClick={onSave}
          disabled={busy}
          aria-busy={busy}
          className="flex h-[calc(var(--u)*38)] cursor-pointer items-center gap-[calc(var(--u)*6)] rounded-full px-[calc(var(--u)*16)] text-[calc(var(--u)*16)] leading-[calc(var(--u)*22)] outline-none transition duration-150 hover:opacity-90 active:scale-96 disabled:cursor-default disabled:opacity-60"
          style={{ background: tk.accent, color: "#ffffff" }}
        >
          {busy && <Spinner size={14} />}
          {lang("UI_CAL_ED_SAVE")}
        </button>
      )}
    </div>
  );
}
