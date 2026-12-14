import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { openTDrop, setTDropPrompt } from "@/store/tdropSlice";
import { setTDropEnabled } from "@/store/settingsSlice";
import { useSyncSettings } from "@/components/apps/settings/useSyncSettings";
import { useLang } from "@/hooks/useLang";
import Dialog from "@/components/Dialog";

/** Global "TDrop is off — turn it on?" dialog. Confirming enables the setting and continues into the share sheet. */
export default function TDropPrompt() {
  const dispatch = useAppDispatch();
  const sync = useSyncSettings();
  const lang = useLang();
  const prompt = useAppSelector((s) => s.tdrop.enablePrompt);

  const cancel = () => dispatch(setTDropPrompt(null));

  const turnOn = () => {
    if (!prompt) return;
    dispatch(setTDropEnabled(true));
    sync();
    dispatch(openTDrop(prompt));
  };

  return (
    <Dialog
      open={prompt !== null}
      title={lang("UI_TDROP_TITLE")}
      message={lang("UI_TDROP_ENABLE_ASK")}
      onClose={cancel}
      actions={[
        { label: lang("UI_CANCEL"), onPress: cancel },
        { label: lang("UI_TDROP_TURN_ON"), onPress: turnOn, bold: true },
      ]}
    />
  );
}
