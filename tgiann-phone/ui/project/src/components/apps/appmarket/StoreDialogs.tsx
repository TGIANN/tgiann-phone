import { useState } from "react";
import { selectAppEntry } from "@/store/appsSelectors";
import { useAppSelector } from "@/app/hooks";
import { useLang } from "@/hooks/useLang";
import { formatMoney } from "@/lib/money";
import Dialog from "@/components/Dialog";
import { useInstallFlow, useStoreActions } from "@/components/apps/appmarket/useStoreActions";

/** Buy confirmation with the formatted price, and the uninstall confirmation. */
export default function StoreDialogs() {
  const lang = useLang();
  const flow = useInstallFlow();
  const actions = useStoreActions();
  // Texts stay while the dialog animates out
  const [last, setLast] = useState<{ buy: string | null; remove: string | null }>({ buy: null, remove: null });
  if ((flow.confirmBuy && flow.confirmBuy !== last.buy) || (flow.confirmRemove && flow.confirmRemove !== last.remove)) {
    setLast({ buy: flow.confirmBuy ?? last.buy, remove: flow.confirmRemove ?? last.remove });
  }
  const buyApp = useAppSelector((s) => (last.buy ? selectAppEntry(last.buy)(s) : undefined));
  const removeApp = useAppSelector((s) => (last.remove ? selectAppEntry(last.remove)(s) : undefined));

  return (
    <>
      <Dialog
        open={!!flow.confirmBuy && !!buyApp}
        theme="appmarket"
        title={lang("UI_APPMARKET_BUY_TITLE", buyApp?.label ?? "")}
        message={lang("UI_APPMARKET_BUY_MSG", formatMoney(buyApp?.price), buyApp?.label ?? "")}
        onClose={actions.closeConfirm}
        actions={[
          { label: lang("UI_CANCEL"), onPress: actions.closeConfirm },
          {
            label: lang("UI_APPMARKET_BUY"),
            bold: true,
            onPress: () => {
              actions.closeConfirm();
              if (buyApp) void actions.install(buyApp);
            },
          },
        ]}
      />
      <Dialog
        open={!!flow.confirmRemove && !!removeApp}
        theme="appmarket"
        title={lang("UI_APPMARKET_REMOVE_TITLE", removeApp?.label ?? "")}
        message={lang((removeApp?.price ?? 0) > 0 ? "UI_APPMARKET_REMOVE_MSG_PAID" : "UI_APPMARKET_REMOVE_MSG")}
        onClose={actions.closeConfirm}
        actions={[
          { label: lang("UI_CANCEL"), onPress: actions.closeConfirm },
          {
            label: lang("UI_APPMARKET_UNINSTALL"),
            danger: true,
            onPress: () => {
              actions.closeConfirm();
              if (removeApp) void actions.uninstall(removeApp);
            },
          },
        ]}
      />
    </>
  );
}
