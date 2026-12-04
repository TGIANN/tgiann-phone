import { useState } from "react";
import {
  Bookmark,
  FileText,
  MessageCircle,
  TriangleAlert,
  UserRound,
  Users,
  type LucideIcon,
} from "lucide-react";
import { useLang } from "@/hooks/useLang";
import { useSheetFocus } from "@/hooks/useSheetFocus";
import Sheet, { SHEET_TITLE_H } from "@/components/Sheet";
import { useSocialTheme } from "@/components/social/socialTheme";

interface DeleteAccountSheetProps {
  open: boolean;
  handle: string;
  busy: boolean;
  onClose: () => void;
  onConfirm: (typed: string) => void;
}

const REMOVED: { icon: LucideIcon; key: string }[] = [
  { icon: UserRound, key: "UI_SOCIAL_MENU_PROFILE" },
  { icon: FileText, key: "UI_SOCIAL_POSTS" },
  { icon: MessageCircle, key: "UI_SOCIAL_REPLIES" },
  { icon: Users, key: "UI_SOCIAL_FOLLOWERS" },
  { icon: Bookmark, key: "UI_SOCIAL_BOOKMARKS" },
];

/** Permanent removal: what goes away, then the handle typed back as the confirmation. */
export default function DeleteAccountSheet({
  open,
  handle,
  busy,
  onClose,
  onConfirm,
}: DeleteAccountSheetProps) {
  const lang = useLang();
  const t = useSocialTheme();
  const [typed, setTyped] = useState("");
  const inputRef = useSheetFocus<HTMLInputElement>(open);
  const matches =
    typed.trim().replace(/^@/, "").toLowerCase() === handle.toLowerCase();
  const close = () => {
    setTyped("");
    onClose();
  };

  return (
    <Sheet
      open={open}
      onClose={close}
      theme="kiwitter"
      title={lang("UI_SOCIAL_DELETE_ACCOUNT")}
    >
      <div
        className="flex flex-col gap-[calc(var(--u)*14)] px-[calc(var(--u)*16)] pb-[calc(var(--u)*34)]"
        style={{ paddingTop: `calc(var(--u) * ${SHEET_TITLE_H + 4})` }}
      >
        <div
          className="flex gap-[calc(var(--u)*12)] rounded-[calc(var(--u)*16)] p-[calc(var(--u)*14)]"
          style={{ background: `${t.danger}1f` }}
        >
          <TriangleAlert
            className="size-[calc(var(--u)*22)] shrink-0"
            style={{ color: t.danger }}
            strokeWidth={2.2}
          />
          <div className="flex min-w-0 flex-col gap-[calc(var(--u)*4)]">
            <p
              className="text-[calc(var(--u)*15)] leading-[calc(var(--u)*20)] font-bold"
              style={{ color: t.danger }}
            >
              {lang("UI_SOCIAL_DELETE_ACCOUNT_TITLE")}
            </p>
            <p
              className="text-[calc(var(--u)*13)] leading-[calc(var(--u)*18)]"
              style={{ color: t.body }}
            >
              {lang("UI_SOCIAL_DELETE_ACCOUNT_MSG")}
            </p>
          </div>
        </div>
        <ul className="flex flex-wrap gap-[calc(var(--u)*6)]">
          {REMOVED.map(({ icon: Icon, key }) => (
            <li
              key={key}
              className="flex h-[calc(var(--u)*30)] items-center gap-[calc(var(--u)*6)] rounded-full px-[calc(var(--u)*11)] text-[calc(var(--u)*13)] font-medium"
              style={{ background: t.chip, color: t.text }}
            >
              <Icon
                className="size-[calc(var(--u)*14)]"
                style={{ color: t.danger }}
                strokeWidth={2.2}
              />
              {lang(key)}
            </li>
          ))}
        </ul>
        <label className="flex flex-col gap-[calc(var(--u)*8)]">
          <span
            className="text-[calc(var(--u)*13)] font-medium"
            style={{ color: t.muted }}
          >
            {lang("UI_SOCIAL_DELETE_ACCOUNT_CONFIRM", `@${handle}`)}
          </span>
          <span
            className="flex h-[calc(var(--u)*50)] items-center rounded-[calc(var(--u)*16)] px-[calc(var(--u)*14)]"
            style={{ background: t.input }}
          >
            <input
              ref={inputRef}
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              onKeyDown={(e) =>
                e.key === "Enter" && matches && !busy && onConfirm(typed)
              }
              placeholder={`@${handle}`}
              maxLength={24}
              autoComplete="off"
              spellCheck={false}
              className="w-full bg-transparent text-[calc(var(--u)*16)] outline-none placeholder:opacity-40"
              style={{ color: t.text }}
            />
          </span>
        </label>
        <button
          type="button"
          onClick={() => onConfirm(typed)}
          disabled={!matches || busy}
          className="h-[calc(var(--u)*46)] w-full cursor-pointer rounded-full text-[calc(var(--u)*16)] font-bold text-white transition duration-150 hover:opacity-90 active:scale-97 disabled:cursor-default disabled:opacity-40"
          style={{ background: t.danger }}
        >
          {lang("UI_SOCIAL_DELETE_ACCOUNT")}
        </button>
      </div>
    </Sheet>
  );
}
