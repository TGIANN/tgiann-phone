import { useLbCompatState } from "@/components/compat/lbCompatStore";
import LbPopUp from "@/components/compat/LbPopUp";
import LbContextMenu from "@/components/compat/LbContextMenu";

/** lb-phone popups and context menus, rendered inside the phone screen (events: useLbCompatEvents in App). */
export default function LbCompatLayer() {
  const { popUp, menu } = useLbCompatState();
  return (
    <>
      <LbContextMenu menu={menu} />
      <LbPopUp popUp={popUp} />
    </>
  );
}
