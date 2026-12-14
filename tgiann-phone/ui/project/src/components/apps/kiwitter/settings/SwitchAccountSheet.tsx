import { useState, type CSSProperties } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Plus } from "lucide-react";
import { useLang } from "@/hooks/useLang";
import { useAnim } from "@/lib/anim";
import Sheet, { SHEET_TITLE_H } from "@/components/Sheet";
import { useSocialTheme } from "@/components/social/socialTheme";
import AccountList from "@/components/apps/kiwitter/signin/AccountList";
import LoginFields from "@/components/apps/kiwitter/signin/LoginFields";
import AddAccountOptions from "@/components/apps/kiwitter/settings/AddAccountOptions";
import { kiwitterNav } from "@/components/apps/kiwitter/kiwitterNav";
import { useKiwitterState } from "@/components/apps/kiwitter/useKiwitterLoad";
import { useKiwitterAccount } from "@/components/apps/kiwitter/useKiwitterAccount";

type View = "list" | "add" | "login";

const TITLES: Record<View, string> = {
  list: "UI_KIWITTER_SWITCH_ACCOUNT",
  add: "UI_KIWITTER_ADD_ACCOUNT",
  login: "UI_KIWITTER_LOG_IN",
};

/** Accounts remembered on this phone (tap to switch) and "Add account": log in with a password or create a new one. */
export default function SwitchAccountSheet({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const lang = useLang();
  const [view, setView] = useState<View>("list");
  const close = () => {
    onClose();
    setView("list");
  };
  const create = () => {
    close();
    kiwitterNav.push({ kind: "create" });
  };
  return (
    <Sheet
      open={open}
      onClose={close}
      theme="kiwitter"
      title={lang(TITLES[view])}
    >
      <SwitchBody
        open={open}
        view={view}
        onView={setView}
        onCreate={create}
        onDone={close}
      />
    </Sheet>
  );
}

interface SwitchBodyProps {
  open: boolean;
  view: View;
  onView: (view: View) => void;
  onCreate: () => void;
  onDone: () => void;
}

function SwitchBody({ open, view, onView, onCreate, onDone }: SwitchBodyProps) {
  const lang = useLang();
  const t = useSocialTheme();
  const anim = useAnim();
  const accounts = useKiwitterState()?.accounts ?? [];
  const account = useKiwitterAccount();

  return (
    <div
      className="px-[calc(var(--u)*16)] pb-[calc(var(--u)*34)]"
      style={{ paddingTop: `calc(var(--u) * ${SHEET_TITLE_H + 4})` }}
    >
      <AnimatePresence initial={false} mode="wait">
        {view === "login" && (
          <motion.div key="login" {...anim.crossfade}>
            <LoginFields active={open} />
          </motion.div>
        )}
        {view === "add" && (
          <motion.div key="add" {...anim.crossfade}>
            <AddAccountOptions
              onLogin={() => onView("login")}
              onCreate={onCreate}
            />
          </motion.div>
        )}
        {view === "list" && (
          <motion.div
            key="list"
            {...anim.crossfade}
            className="flex flex-col gap-[calc(var(--u)*10)]"
          >
            <AccountList
              accounts={accounts}
              busy={account.busy}
              rowBg={t.input}
              maxRows={4}
              onPick={(a) =>
                a.active ? onDone() : void account.switchTo(a.id).then(onDone)
              }
              onForget={(a) => void account.forget(a.id)}
            />
            <button
              type="button"
              onClick={() => onView("add")}
              className="flex h-[calc(var(--u)*56)] cursor-pointer items-center gap-[calc(var(--u)*12)] rounded-[calc(var(--u)*18)] px-[calc(var(--u)*12)] text-[calc(var(--u)*16)] font-semibold transition duration-150 hover:bg-[var(--kiwitter-add-hover)] active:scale-98"
              style={
                {
                  color: t.accent,
                  "--kiwitter-add-hover": t.hover,
                } as CSSProperties
              }
            >
              <span
                className="flex size-[calc(var(--u)*44)] items-center justify-center rounded-full"
                style={{ background: `${t.accent}1f` }}
              >
                <Plus className="size-[calc(var(--u)*20)]" strokeWidth={2.4} />
              </span>
              {lang("UI_KIWITTER_ADD_ACCOUNT")}
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
