import { useState } from "react";
import type { VoiceFolder, VoiceMemo } from "@/store/voiceSlice";
import { useLang } from "@/hooks/useLang";
import { useSettingsTheme } from "@/components/apps/settings/theme";
import Dialog from "@/components/Dialog";

export type VoiceDialog =
  | { type: "rename"; memo: VoiceMemo }
  | { type: "newFolder" }
  | { type: "delete"; ids: number[] }
  | { type: "deleteFolder"; folder: VoiceFolder }
  | null;

interface VoiceDialogsProps {
  dialog: VoiceDialog;
  onClose: () => void;
  onRename: (memo: VoiceMemo, name: string) => void;
  onCreateFolder: (name: string) => void;
  onDelete: (ids: number[]) => void;
  onDeleteFolder: (folder: VoiceFolder) => void;
}

function NameDialog({ open, title, placeholder, initial, maxLength, onClose, onSubmit }: { open: boolean; title: string; placeholder: string; initial: string; maxLength: number; onClose: () => void; onSubmit: (name: string) => void }) {
  const lang = useLang();
  const t = useSettingsTheme();
  const [name, setName] = useState(initial);
  const submit = () => {
    const value = name.trim().slice(0, maxLength);
    if (!value) return;
    onSubmit(value);
  };
  return (
    <Dialog
      open={open}
      title={title}
      onClose={onClose}
      actions={[
        { label: lang("UI_CANCEL"), onPress: onClose },
        { label: lang("UI_OK"), onPress: submit, bold: true, disabled: !name.trim() },
      ]}
    >
      <input
        value={name}
        onChange={(e) => setName(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") submit();
          e.stopPropagation();
        }}
        maxLength={maxLength}
        placeholder={placeholder}
        autoFocus
        className="w-full rounded-[calc(var(--u)*8)] px-[calc(var(--u)*10)] py-[calc(var(--u)*8)] text-[calc(var(--u)*13)] font-medium outline-none placeholder:opacity-40"
        style={{ background: t.bg, color: t.text }}
      />
    </Dialog>
  );
}

/** Rename / new folder / delete confirmations of the recorder. Keyed remounts reset the inputs. */
export default function VoiceDialogs({ dialog, onClose, onRename, onCreateFolder, onDelete, onDeleteFolder }: VoiceDialogsProps) {
  const lang = useLang();

  if (dialog?.type === "rename") {
    return <NameDialog key={`rename-${dialog.memo.id}`} open title={lang("UI_VR_RENAME")} placeholder={lang("UI_VR_NAME")} initial={dialog.memo.name} maxLength={80} onClose={onClose} onSubmit={(name) => onRename(dialog.memo, name)} />;
  }
  if (dialog?.type === "newFolder") {
    return <NameDialog key="new-folder" open title={lang("UI_VR_NEW_FOLDER")} placeholder={lang("UI_VR_FOLDER_NAME")} initial="" maxLength={40} onClose={onClose} onSubmit={onCreateFolder} />;
  }
  if (dialog?.type === "deleteFolder") {
    return (
      <Dialog
        open
        title={lang("UI_VR_DELETE_FOLDER")}
        message={lang("UI_VR_DELETE_FOLDER_SUB")}
        onClose={onClose}
        actions={[
          { label: lang("UI_CANCEL"), onPress: onClose },
          { label: lang("UI_DELETE"), onPress: () => onDeleteFolder(dialog.folder), danger: true, bold: true },
        ]}
      />
    );
  }
  return (
    <Dialog
      open={dialog?.type === "delete"}
      title={dialog?.type === "delete" && dialog.ids.length > 1 ? lang("UI_VR_DELETE_MANY", dialog.ids.length) : lang("UI_VR_DELETE_TITLE")}
      message={lang("UI_VR_DELETE_SUB")}
      onClose={onClose}
      actions={[
        { label: lang("UI_CANCEL"), onPress: onClose },
        { label: lang("UI_DELETE"), onPress: () => dialog?.type === "delete" && onDelete(dialog.ids), danger: true, bold: true },
      ]}
    />
  );
}
