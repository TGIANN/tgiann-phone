import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { useLang } from "@/hooks/useLang";
import SearchField from "@/components/common/SearchField";
import { setMailQuery } from "@/store/mailSlice";
import { useMailTheme } from "@/components/apps/mail/mailTheme";

export const MAIL_LIST_HEADER_H = 64;

interface MailListHeaderProps {
  autoFocus: boolean;
  disabled: boolean;
  height: number;
}

/** Search field over the folder's mails; first row of the list so it scrolls away (the title sits in the
 *  header row beside the back button). */
export default function MailListHeader({ autoFocus, disabled, height }: MailListHeaderProps) {
  const t = useMailTheme();
  const lang = useLang();
  const dispatch = useAppDispatch();
  const query = useAppSelector((s) => s.mail.query);
  return (
    <div className="flex flex-col px-[calc(var(--u)*6)]" style={{ minHeight: `calc(var(--u) * ${height})` }}>
      <SearchField
        value={query}
        onChange={(v) => !disabled && dispatch(setMailQuery(v))}
        placeholder={lang("UI_MAIL_SEARCH")}
        clearLabel={lang("UI_MAIL_SEARCH_CLEAR")}
        autoFocus={autoFocus}
        theme={{ bg: t.field, text: t.text, muted: t.muted, placeholder: t.faint, focus: t.accent, clear: "chip", clearBg: t.divider }}
        className="mt-[calc(var(--u)*4)] mb-[calc(var(--u)*10)]"
      />
    </div>
  );
}
