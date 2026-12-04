import { fetchNui } from "@/lib/nui";
import store from "@/app/store";
import { openApp } from "@/store/phoneSlice";
import { setMailActive, setMailStack } from "@/store/mailSlice";

/** Opens Mail on the inbox, of `address` when it is a full address signed in on this phone. */
export function openMailApp(address?: string) {
  const mail = store.getState().mail;
  const known = !!address && (!mail.boot || mail.boot.accounts.some((a) => a.address === address));
  if (known && address) store.dispatch(setMailActive(address));
  store.dispatch(setMailStack([{ name: "list", folder: "inbox" }]));
  store.dispatch(openApp("mail"));
  fetchNui("appOpened", { app: "mail" }).catch(() => {});
}
