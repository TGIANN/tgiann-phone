import { maskEmail, useStreamerHides } from "@/lib/streamer";
import { useState } from "react";
import { useDebouncedValue } from "@tanstack/react-pacer/debouncer";
import { Inbox, SearchX, SquarePen } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { useLang } from "@/hooks/useLang";
import { useIsAppPreview } from "@/lib/appPreview";
import VirtualList from "@/components/VirtualList";
import Dialog from "@/components/Dialog";
import { openCompose, popMailView, pushMailView } from "@/store/mailSlice";
import type { MailFolder, MailSummary } from "@/types/mail";
import { useMailTheme } from "@/components/apps/mail/mailTheme";
import { useMailList } from "@/components/apps/mail/useMailData";
import { personName, useMailContacts } from "@/components/apps/mail/useMailContacts";
import { deleteMails } from "@/components/apps/mail/mailActions";
import MailScreen, { MAIL_TOP } from "@/components/apps/mail/MailScreen";
import MailListHeader, { MAIL_LIST_HEADER_H } from "@/components/apps/mail/list/MailListHeader";
import MailRow, { MAIL_ROW_H } from "@/components/apps/mail/list/MailRow";
import { RoundButton, Spinner, StateMessage } from "@/components/apps/mail/parts";

type Item = { kind: "header" } | { kind: "mail"; mail: MailSummary } | { kind: "state" };

const TITLE_KEYS: Record<MailFolder, string> = { inbox: "UI_MAIL_INBOX", sent: "UI_MAIL_SENT", trash: "UI_MAIL_TRASH" };
const EMPTY_KEYS: Record<MailFolder, string> = { inbox: "UI_MAIL_EMPTY_INBOX", sent: "UI_MAIL_EMPTY_SENT", trash: "UI_MAIL_EMPTY_TRASH" };

/** One folder of the active address: large title, server search, paged rows, floating compose. */
export default function MailListScreen({ folder }: { folder: MailFolder }) {
  const t = useMailTheme();
  const lang = useLang();
  const dispatch = useAppDispatch();
  const preview = useIsAppPreview();
  const active = useAppSelector((s) => s.mail.active);
  const query = useAppSelector((s) => s.mail.query);
  const unread = useAppSelector((s) => s.mail.boot?.accounts.find((a) => a.address === s.mail.active)?.unread ?? 0);
  const [debounced] = useDebouncedValue(query.trim(), { wait: 250 });
  const { list, loadMore, retry } = useMailList(active, folder, debounced);
  const people = useMailContacts();
  const [confirm, setConfirm] = useState<MailSummary | null>(null);
  const title = lang(TITLE_KEYS[folder]);
  const hideEmail = useStreamerHides("emails");
  const mails = list?.items ?? [];
  const items: Item[] = [{ kind: "header" }, ...(mails.length ? mails.map((mail) => ({ kind: "mail" as const, mail })) : [{ kind: "state" as const }])];

  const nameOf = (mail: MailSummary) => (folder === "sent" ? lang("UI_MAIL_TO_NAME", personName(people, mail.to)) : personName(people, mail.sender, mail.senderName));
  const compose = () => {
    if (active) dispatch(openCompose({ from: active, to: "", subject: "", message: "", attachments: [], replyTo: null }));
  };

  const renderState = () => {
    if (!list || (list.status === "loading" && mails.length === 0)) return <Spinner className="pt-[calc(var(--u)*60)]" />;
    if (list.status === "error") return <StateMessage title={lang("UI_MAIL_LOAD_FAILED")} desc={lang("UI_MAIL_ERR_FAILED")} onRetry={retry} />;
    if (debounced) return <StateMessage icon={SearchX} title={lang("UI_MAIL_SEARCH_EMPTY")} desc={lang("UI_MAIL_SEARCH_EMPTY_DESC", debounced)} />;
    return <StateMessage icon={Inbox} title={lang(EMPTY_KEYS[folder])} desc={lang("UI_MAIL_EMPTY_DESC")} />;
  };

  return (
    <MailScreen
      title={title}
      inlineTitle
      bg={t.page}
      resetKey={`${active}|${folder}`}
      onBack={() => dispatch(popMailView())}
      backLabel={lang("UI_MAIL_MAILBOXES")}
      right={
        active ? (
          <span className="max-w-[calc(var(--u)*150)] truncate text-[calc(var(--u)*13)] leading-[calc(var(--u)*19)] font-medium" style={{ color: t.muted }}>
            {hideEmail ? maskEmail(active) : active}
          </span>
        ) : null
      }
      overlay={
        <>
          {folder === "inbox" && unread > 0 && (
            <span className="pointer-events-none absolute inset-x-0 bottom-[calc(var(--u)*48)] z-20 mx-auto w-fit rounded-full px-[calc(var(--u)*12)] py-[calc(var(--u)*6)] text-[calc(var(--u)*12)] leading-none font-medium" style={{ background: t.button, color: t.muted, boxShadow: t.buttonShadow }}>
              {lang("UI_MAIL_UNREAD_COUNT", unread)}
            </span>
          )}
          <span className="absolute right-[calc(var(--u)*20)] bottom-[calc(var(--u)*34)] z-20">
            <RoundButton icon={SquarePen} label={lang("UI_MAIL_COMPOSE")} onPress={compose} size={52} accent side="left" disabled={!active} />
          </span>
        </>
      }
    >
      {(onScroll) => (
        <>
          <VirtualList<Item>
            items={items}
            getItemKey={(item) => (item.kind === "mail" ? item.mail.id : item.kind)}
            estimateSize={MAIL_ROW_H}
            paddingStart={MAIL_TOP + 8}
            paddingEnd={110}
            onScroll={onScroll}
            onLoadMore={loadMore}
            hasMore={list?.hasMore === true && mails.length > 0}
            loading={list?.status === "loading"}
            className="absolute inset-0 px-[calc(var(--u)*12)]"
            renderItem={(item, index) =>
              item.kind === "header" ? (
                <MailListHeader autoFocus={false} disabled={preview} height={MAIL_LIST_HEADER_H} />
              ) : item.kind === "state" ? (
                renderState()
              ) : (
                <MailRow mail={item.mail} address={active ?? ""} name={nameOf(item.mail)} divider={index < items.length - 1} onDeleteForever={setConfirm} onOpen={() => active && dispatch(pushMailView({ name: "mail", address: active, id: item.mail.id }))} />
              )
            }
          />
          <Dialog
            open={confirm !== null}
            theme="mail"
            title={lang("UI_MAIL_DELETE_FOREVER_TITLE")}
            message={lang("UI_MAIL_DELETE_FOREVER_MSG")}
            onClose={() => setConfirm(null)}
            actions={[
              { label: lang("UI_MAIL_CANCEL"), onPress: () => setConfirm(null) },
              {
                label: lang("UI_MAIL_DELETE"),
                danger: true,
                bold: true,
                onPress: () => {
                  if (confirm && active) deleteMails(dispatch, active, [confirm.id]);
                  setConfirm(null);
                },
              },
            ]}
          />
        </>
      )}
    </MailScreen>
  );
}
