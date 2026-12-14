import { useAppSelector } from "@/app/hooks";
import NavStack, { type NavScreen } from "@/components/nav/NavStack";
import type { MailView as MailViewRoute } from "@/types/mail";
import { useMailTheme } from "@/components/apps/mail/mailTheme";
import { useMailBoot } from "@/components/apps/mail/useMailData";
import MailboxesScreen from "@/components/apps/mail/mailboxes/MailboxesScreen";
import MailListScreen from "@/components/apps/mail/list/MailListScreen";
import MailView from "@/components/apps/mail/view/MailView";
import ComposeSheet from "@/components/apps/mail/compose/ComposeSheet";
import AddAccountSheet from "@/components/apps/mail/account/AddAccountSheet";

const viewKey = (view: MailViewRoute, i: number) => (view.name === "list" ? `${i}:list:${view.folder}` : `${i}:mail:${view.address}:${view.id}`);

/** Mail: Mailboxes root, the active address's folders and mails pushed over it, compose as a page sheet, add-account as a bottom sheet. */
export default function MailApp() {
  const t = useMailTheme();
  useMailBoot();
  const stack = useAppSelector((s) => s.mail.stack);
  const composing = useAppSelector((s) => s.mail.compose !== null);
  const screens: NavScreen[] = stack.map((view, i) => ({
    key: viewKey(view, i),
    node: view.name === "list" ? <MailListScreen folder={view.folder} /> : <MailView address={view.address} id={view.id} />,
  }));

  return (
    <div className="absolute inset-0 overflow-hidden" style={{ background: t.bg }}>
      <NavStack screens={screens} modal={composing ? <ComposeSheet /> : null} modalKey="compose" modalBg="#000000">
        <MailboxesScreen />
      </NavStack>
      <AddAccountSheet />
    </div>
  );
}
