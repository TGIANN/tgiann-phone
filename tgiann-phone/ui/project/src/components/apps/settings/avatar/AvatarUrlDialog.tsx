import { useState } from "react";
import { useAppSelector } from "@/app/hooks";
import { useLang } from "@/hooks/useLang";
import { useSheetFocus } from "@/hooks/useSheetFocus";
import { useSettingsTheme } from "@/components/apps/settings/theme";
import { AVATAR_URL_MAX, isHttpUrl, isUrlBlacklisted } from "@/components/apps/settings/avatar/saveAvatar";
import Avatar from "@/components/Avatar";
import Dialog from "@/components/Dialog";

interface AvatarUrlDialogProps {
  open: boolean;
  name: string;
  initialUrl: string;
  onClose: () => void;
  onSave: (url: string) => void;
}

const DANGER = "#ff453a";

/** Link input with a live round preview; blacklisted hosts are refused before saving. */
export default function AvatarUrlDialog({ open, name, initialUrl, onClose, onSave }: AvatarUrlDialogProps) {
  const lang = useLang();
  const t = useSettingsTheme();
  const blacklist = useAppSelector((s) => s.phone.avatarUrlBlacklist);
  const [url, setUrl] = useState(initialUrl);
  const [blocked, setBlocked] = useState(false);
  const [prevOpen, setPrevOpen] = useState(open);
  const inputRef = useSheetFocus<HTMLInputElement>(open, 200);

  if (open !== prevOpen) {
    setPrevOpen(open);
    if (open) {
      setUrl(initialUrl);
      setBlocked(false);
    }
  }

  const valid = isHttpUrl(url);

  const confirm = () => {
    if (!valid) return;
    if (isUrlBlacklisted(url, blacklist)) {
      setBlocked(true);
      return;
    }
    onSave(url.trim());
  };

  return (
    <Dialog
      open={open}
      title={lang("UI_AVATAR_FROM_URL")}
      message={lang("UI_SETTINGS_AVATAR_URL_HINT")}
      onClose={onClose}
      actions={[
        { label: lang("UI_CANCEL"), onPress: onClose },
        { label: lang("UI_SET_SAVE"), onPress: confirm, bold: true, disabled: !valid || blocked },
      ]}
    >
      <Avatar
        src={valid && !blocked ? url.trim() : undefined}
        name={name}
        initialSize={28}
        className="my-[calc(var(--u)*4)] size-[calc(var(--u)*72)]"
      />
      <input
        ref={inputRef}
        value={url}
        onChange={(e) => {
          setUrl(e.target.value);
          setBlocked(false);
        }}
        onKeyDown={(e) => e.key === "Enter" && confirm()}
        maxLength={AVATAR_URL_MAX}
        placeholder="https://"
        spellCheck={false}
        className="w-full rounded-[calc(var(--u)*10)] px-[calc(var(--u)*10)] py-[calc(var(--u)*8)] text-[calc(var(--u)*13)] font-medium outline-none placeholder:opacity-40"
        style={{ background: t.bg, color: blocked ? DANGER : t.text, boxShadow: blocked ? `inset 0 0 0 1px ${DANGER}` : undefined }}
      />
      {blocked && (
        <p className="text-[calc(var(--u)*12)] leading-[calc(var(--u)*16)]" style={{ color: DANGER }}>
          {lang("UI_AVATAR_URL_BLOCKED")}
        </p>
      )}
    </Dialog>
  );
}
