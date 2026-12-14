import { useStreamerHides } from "@/lib/streamer";
import useLocalStorageState from "use-local-storage-state";

/** One switch for every card, remembered in the browser (never sent to the server). */
/** The card's own hide switch; streamer mode keeps balances hidden whatever it says. */
export function useHideBalance(): [boolean, (hidden: boolean) => void] {
  const [hidden, setHidden] = useLocalStorageState<boolean>("tgiann-phone.bankHideBalance", { defaultValue: false });
  const streamer = useStreamerHides("bank");
  return [hidden || streamer, setHidden];
}
