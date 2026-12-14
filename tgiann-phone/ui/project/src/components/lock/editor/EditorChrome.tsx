import type { ReactNode } from "react";
import { faCheck, faXmark } from "@fortawesome/free-solid-svg-icons";
import { useLang } from "@/hooks/useLang";
import { FaIcon } from "@/components/ui/FaIcon";
import GlassButton from "@/components/GlassButton";
import Tooltip from "@/components/Tooltip";

/** Round glass control with a hover label. */
export function EditorIconButton({ label, children, onPress, active }: { label: string; children: ReactNode; onPress?: () => void; active?: boolean }) {
  return (
    <Tooltip label={label}>
      <span className="inline-flex">
        <GlassButton onPress={onPress} active={active} activeBg="#0a84ff">
          {children}
        </GlassButton>
      </span>
    </Tooltip>
  );
}

/** Close (X) and save (check) at the top of an editing screen, style. */
export function EditorTopBar({ onCancel, onDone }: { onCancel: () => void; onDone: () => void }) {
  const lang = useLang();
  return (
    <div className="pointer-events-none absolute inset-x-[calc(var(--u)*20)] top-[calc(var(--u)*12)] flex items-center justify-between *:pointer-events-auto">
      <EditorIconButton label={lang("UI_CANCEL")} onPress={onCancel}>
        <FaIcon icon={faXmark} className="size-[calc(var(--u)*18)]" />
      </EditorIconButton>
      <EditorIconButton label={lang("UI_LOCKEDIT_DONE")} onPress={onDone} active>
        <FaIcon icon={faCheck} className="size-[calc(var(--u)*18)]" />
      </EditorIconButton>
    </div>
  );
}
