import { fetchNui as rawFetchNui, type FetchNuiOptions } from "fivem-nui-react";
import { whenLaunchIdle } from "@/lib/launchGate";

/** fetchNui whose answer lands after a running app-open zoom (see launchGate). */
export async function fetchNui<T = unknown, D = unknown>(eventName: string, data?: D, options?: FetchNuiOptions<T>): Promise<T> {
  const result = await rawFetchNui<T, D>(eventName, data, options);
  await whenLaunchIdle();
  return result;
}
