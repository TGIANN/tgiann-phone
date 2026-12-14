import { useLang } from "@/hooks/useLang";
import Dialog from "@/components/Dialog";
import ContactPickSheet from "@/components/chat/ContactPickSheet";
import ShareDurationSheet from "@/components/apps/maps/find/ShareDurationSheet";
import type { ShareFlow } from "@/components/apps/maps/find/useShareFlow";

/** Contact picker, duration sheet and result dialogs of the share / request flows. */
export default function ShareFlowSheets({ flow }: { flow: ShareFlow }) {
  const lang = useLang();
  return (
    <>
      <ContactPickSheet
        open={flow.picker !== null}
        title={lang(flow.picker === "request" ? "UI_MAPS_REQUEST_FROM" : "UI_MAPS_SHARE_WITH_WHO")}
        onClose={flow.closePicker}
        onPick={(contact) => flow.picked(contact.number)}
        onNumber={(number) => flow.picked(number)}
      />
      <ShareDurationSheet target={flow.target} busy={flow.busy} onConfirm={flow.confirmDuration} onClose={flow.closeTarget} />
      <Dialog
        open={flow.error !== null}
        title={lang("UI_MAPS_ERR_TITLE")}
        message={flow.error ? lang(flow.error) : undefined}
        onClose={flow.clearError}
        actions={[{ label: lang("UI_OK"), onPress: flow.clearError, bold: true }]}
      />
      <Dialog
        open={flow.notice !== null}
        title={lang("UI_MAPS_FIND")}
        message={flow.notice ? lang(flow.notice) : undefined}
        onClose={flow.clearNotice}
        actions={[{ label: lang("UI_OK"), onPress: flow.clearNotice, bold: true }]}
      />
    </>
  );
}
