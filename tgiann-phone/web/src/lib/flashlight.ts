import store from "@/app/store";
import { fetchNui } from "@/lib/nui";
import { setFlashlight } from "@/store/phoneSlice";

/** Lights or puts out the in-game phone flashlight; resolves with the state the game ended up in. */
export async function setPhoneFlashlight(on: boolean): Promise<boolean> {
  store.dispatch(setFlashlight(on));
  const lit = await fetchNui<boolean>("setFlashlight", { on }, { mockData: on }).catch(() => on);
  store.dispatch(setFlashlight(lit === true));
  return lit === true;
}

export const toggleFlashlight = () => setPhoneFlashlight(!store.getState().phone.flashlight);
