import { fetchNui } from "@/lib/nui";
import type { AppCallView } from "@/store/appCallSlice";

/** Call state an app's resource hands the phone (client export SetAppCall). */
export interface AppCallInput {
  app: string;
  id: string | number;
  name?: string;
  avatarUrl?: string;
  status: "ringing" | "active";
  direction: "incoming" | "outgoing";
  /** Seconds since the call was answered. */
  elapsed?: number;
  muted?: boolean;
  speaker?: boolean;
  minimized?: boolean;
}

export function toAppCallView(
  input: AppCallInput,
  before: AppCallView | null,
): AppCallView {
  const same =
    before !== null && before.app === input.app && before.id === input.id;
  const since =
    input.status === "active"
      ? same && before.since !== null
        ? before.since
        : Date.now() - Math.max(0, input.elapsed ?? 0) * 1000
      : null;
  return {
    app: input.app,
    id: input.id,
    name: input.name || "",
    avatarUrl: input.avatarUrl || undefined,
    status: input.status,
    direction: input.direction,
    since,
    muted: input.muted === true,
    speaker: input.speaker === true,
    minimized: input.minimized === true,
  };
}

export type AppCallAction =
  "accept" | "decline" | "end" | "mute" | "speaker" | "open";

/** Pulse control of an app call: the app's resource does the work (local event tgiann-phone:appCallAction). */
export function appCallAction(action: AppCallAction, on?: boolean) {
  fetchNui("appCallAction", { action, on }).catch(() => {});
}
