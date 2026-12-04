import { Info } from "lucide-react";
import { useLang } from "@/hooks/useLang";
import EditorHeader from "./EditorHeader";
import { useEditorTokens } from "./editorTokens";

/** Shown instead of the form when the event can't be edited here (public event, or it was deleted). */
export default function EditorNotice({ text, onClose }: { text: string; onClose: () => void }) {
  const lang = useLang();
  const tk = useEditorTokens();
  return (
    <div className="absolute inset-0" style={{ background: tk.bg }}>
      <EditorHeader title={lang("UI_CAL_ED_EDIT")} onClose={onClose} />
      <div className="absolute inset-x-[calc(var(--u)*16)] top-[calc(var(--u)*136)] flex flex-col items-center gap-[calc(var(--u)*12)] rounded-[calc(var(--u)*12)] px-[calc(var(--u)*20)] py-[calc(var(--u)*28)] text-center" style={{ background: tk.card, boxShadow: tk.cardShadow }}>
        <Info className="size-[calc(var(--u)*36)]" strokeWidth={1.5} style={{ color: tk.accent }} />
        <p className="text-[calc(var(--u)*15)] leading-[calc(var(--u)*21)]" style={{ color: tk.text }}>
          {text}
        </p>
      </div>
    </div>
  );
}
