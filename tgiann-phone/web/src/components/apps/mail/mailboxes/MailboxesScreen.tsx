import { useState } from "react";
import { Inbox, MailX, Plus, Send, Trash2 } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { useLang } from "@/hooks/useLang";
import { InsetCard, InsetGroup, ListSection } from "@/components/common/InsetGroup";
import ListRow from "@/components/common/ListRow";
import { LIST_INSET } from "@/components/common/listTheme";
import VirtualList from "@/components/VirtualList";
import Dialog from "@/components/Dialog";
import { loadMailBoot, switchMailAccount } from "@/components/apps/mail/mailActions";
import { mailApi } from "@/components/apps/mail/mailApi";
import { applyAccountResult } from "@/components/apps/mail/mailActions";
import { mailListTheme, useMailTheme } from "@/components/apps/mail/mailTheme";
import { useMailLimits } from "@/components/apps/mail/useMailData";
import MailScreen, { MAIL_TOP } from "@/components/apps/mail/MailScreen";
import AccountRow from "@/components/apps/mail/mailboxes/AccountRow";
import { Spinner, StateMessage } from "@/components/apps/mail/parts";
import { pushMailView, setMailAccountSheet, setMailStack } from "@/store/mailSlice";
import type { MailFolder } from "@/types/mail";

type Section = "title" | "accounts" | "boxes";

const FOLDERS: { folder: MailFolder; icon: typeof Inbox; key: string }[] = [
  { folder: "inbox", icon: Inbox, key: "UI_MAIL_INBOX" },
  { folder: "sent", icon: Send, key: "UI_MAIL_SENT" },
  { folder: "trash", icon: Trash2, key: "UI_MAIL_TRASH" },
];

/** Root screen: signed-in addresses (switch, sign out, add) and the folders of the active one. */
export default function MailboxesScreen() {
  const t = useMailTheme();
  const lang = useLang();
  const dispatch = useAppDispatch();
  const boot = useAppSelector((s) => s.mail.boot);
  const failed = useAppSelector((s) => s.mail.bootError);
  const active = useAppSelector((s) => s.mail.active);
  const limits = useMailLimits();
  const [signOut, setSignOut] = useState<string | null>(null);
  const list = mailListTheme(t);
  const accounts = boot?.accounts ?? [];
  const current = accounts.find((a) => a.address === active);

  const openFolder = (folder: MailFolder) => dispatch(pushMailView({ name: "list", folder }));
  const selectAccount = (address: string) => {
    if (address !== active) switchMailAccount(dispatch, address);
    dispatch(setMailStack([{ name: "list", folder: "inbox" }]));
  };
  const confirmSignOut = () => {
    const address = signOut;
    setSignOut(null);
    if (!address) return;
    mailApi
      .logout(address)
      .then((res) => applyAccountResult(dispatch, res, false))
      .catch(() => {});
  };

  const renderSection = (section: Section) => {
    if (section === "title") {
      return (
        <h1 className="px-[calc(var(--u)*4)] pb-[calc(var(--u)*4)] text-[calc(var(--u)*34)] leading-[1.1] font-bold tracking-[-0.02em]" style={{ color: t.text }}>
          {lang("UI_MAIL_MAILBOXES")}
        </h1>
      );
    }
    if (section === "accounts") {
      return (
        <ListSection title={lang("UI_MAIL_ACCOUNTS")} theme={list} metrics={LIST_INSET}>
          <InsetCard theme={list} metrics={LIST_INSET}>
            {accounts.map((account, i) => (
              <AccountRow key={account.address} account={account} active={account.address === active} onSelect={() => selectAccount(account.address)} onSignOut={() => setSignOut(account.address)} divider={i < accounts.length - 1 || limits.canAddAccount} />
            ))}
            {limits.canAddAccount && <ListRow theme={list} metrics={LIST_INSET} icon={Plus} iconBg={t.field} iconColor={t.accent} title={lang("UI_MAIL_ADD_ACCOUNT")} onPress={() => dispatch(setMailAccountSheet(true))} />}
          </InsetCard>
        </ListSection>
      );
    }
    return (
      <InsetGroup caption={current?.address ?? ""} theme={list} metrics={LIST_INSET}>
        {FOLDERS.filter((f) => f.folder !== "trash" || limits.trash).map(({ folder, icon, key }) => (
          <ListRow key={folder} theme={list} metrics={LIST_INSET} icon={icon} iconBg={t.field} iconColor={t.accent} title={lang(key)} value={folder === "inbox" && current?.unread ? current.unread : undefined} onPress={() => openFolder(folder)} />
        ))}
      </InsetGroup>
    );
  };

  const ready = boot !== null && accounts.length > 0;
  const sections: Section[] = ready ? ["title", "accounts", "boxes"] : ["title"];

  return (
    <MailScreen title={lang("UI_MAIL_MAILBOXES")} bg={t.bg}>
      {(onScroll) => (
        <>
          <VirtualList
            items={sections}
            renderItem={renderSection}
            getItemKey={(s) => s}
            estimateSize={200}
            gap={22}
            paddingStart={MAIL_TOP}
            paddingEnd={40}
            onScroll={onScroll}
            className="absolute inset-0 px-[calc(var(--u)*16)]"
          />
          {!ready && (
            <div className="absolute inset-x-0 top-[calc(var(--u)*170)]">
              {failed ? (
                <StateMessage title={lang("UI_MAIL_LOAD_FAILED")} desc={lang("UI_MAIL_ERR_FAILED")} onRetry={() => loadMailBoot(dispatch)} />
              ) : boot ? (
                <StateMessage icon={MailX} title={lang("UI_MAIL_NOT_READY")} desc={lang("UI_MAIL_NOT_READY_DESC")} />
              ) : (
                <Spinner className="pt-[calc(var(--u)*60)]" />
              )}
            </div>
          )}
          <Dialog
            open={signOut !== null}
            theme="mail"
            title={lang("UI_MAIL_SIGN_OUT_TITLE")}
            message={lang("UI_MAIL_SIGN_OUT_MSG", signOut ?? "")}
            onClose={() => setSignOut(null)}
            actions={[
              { label: lang("UI_MAIL_CANCEL"), onPress: () => setSignOut(null) },
              { label: lang("UI_MAIL_SIGN_OUT"), onPress: confirmSignOut, danger: true, bold: true },
            ]}
          />
        </>
      )}
    </MailScreen>
  );
}
