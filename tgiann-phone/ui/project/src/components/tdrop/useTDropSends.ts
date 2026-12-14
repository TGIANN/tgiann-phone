import { useEffect } from "react";
import { useStore } from "react-redux";
import { fetchNui } from "@/lib/nui";
import type { AppDispatch, RootState } from "@/app/store";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import {
  tDropSendAcked,
  tDropSendFailed,
  tDropSendStarted,
  tDropSendsCancelled,
  tDropSendsExpired,
  closeTDrop,
  isTDropOpen,
  type TDropPayload,
  type TDropTarget,
} from "@/store/tdropSlice";
import { mockTDropSend } from "@/dev/mockNui";

const DEFAULT_TIMEOUT_S = 15;
const GRACE_S = 5;
const EXPIRE_CHECK_MS = 1000;
const CLOSE_AFTER_SENT_MS = 1400;
const CLOSE_AFTER_FAIL_MS = 2600;

interface SendResult {
  ok?: boolean;
  requestId?: number;
  timeout?: number;
}

let tokenSeq = 0;
const nextToken = () => ++tokenSeq;

const sendPayload = (share: TDropPayload, target: number) =>
  share.kind === "note"
    ? { kind: "note", target, noteId: share.noteId }
    : share.kind === "location"
      ? { kind: "location", target, x: share.x, y: share.y, label: share.label }
      : share.kind === "media"
        ? { kind: "media", target, url: share.url, mediaType: share.mediaType, orientation: share.orientation }
        : share.kind === "app"
          ? { kind: "app", target, app: share.app, appName: share.appName, title: share.title, image: share.image, message: share.message }
          : { kind: "number", target, number: share.number, name: share.name };

const cancelOnServer = (requestIds: number[]) => {
  if (requestIds.length > 0) fetchNui("tdropCancel", { requestIds }, { mockData: { ok: true } }).catch(() => {});
};

/** Cancels the open requests of the share sheet (all, or one recipient's) on the server and locally. */
export function cancelOpenTDrops(state: RootState, dispatch: AppDispatch, src?: number) {
  const open = state.tdrop.sends.filter((x) => isTDropOpen(x.status) && (src === undefined || x.src === src));
  if (open.length === 0) return;
  cancelOnServer(open.flatMap((x) => (x.requestId === null ? [] : [x.requestId])));
  dispatch(tDropSendsCancelled(open.map((x) => x.token)));
}

/**
 * Sender side of the share sheet: one request per recipient, each with its own state.
 * Cancel one or all, closing cancels whatever is still open, a local expiry backs up the
 * server timer, and the sheet closes itself a moment after every recipient finished.
 */
export function useTDropSends() {
  const dispatch = useAppDispatch();
  const store = useStore<RootState>();
  const sends = useAppSelector((s) => s.tdrop.sends);
  const openCount = sends.filter((send) => isTDropOpen(send.status)).length;
  const allDone = sends.length > 0 && openCount === 0;
  const anyAccepted = sends.some((send) => send.status === "accepted");

  const send = async (target: TDropTarget) => {
    const { share, sends: current } = store.getState().tdrop;
    if (!share) return;
    const existing = current.find((x) => x.src === target.src);
    if (existing && isTDropOpen(existing.status)) return;
    const token = nextToken();
    dispatch(tDropSendStarted({ src: target.src, name: target.name, token, expiresAt: Date.now() + (DEFAULT_TIMEOUT_S + GRACE_S) * 1000 }));
    const res = await fetchNui<SendResult>("tdropSend", sendPayload(share, target.src), {
      mockData: mockTDropSend(),
      mockDelay: 300,
    }).catch(() => null);
    const latest = store.getState().tdrop.sends.find((x) => x.token === token);
    if (res?.ok && typeof res.requestId === "number") {
      if (latest?.status !== "sending") {
        cancelOnServer([res.requestId]);
        return;
      }
      const timeout = typeof res.timeout === "number" && res.timeout > 0 ? res.timeout : DEFAULT_TIMEOUT_S;
      dispatch(tDropSendAcked({ token, requestId: res.requestId, expiresAt: Date.now() + (timeout + GRACE_S) * 1000 }));
    } else if (latest) {
      dispatch(tDropSendFailed(token));
    }
  };

  const cancel = (src?: number) => cancelOpenTDrops(store.getState(), dispatch, src);

  const close = () => {
    cancel();
    dispatch(closeTDrop());
  };

  useEffect(() => {
    if (openCount === 0) return;
    const interval = window.setInterval(() => dispatch(tDropSendsExpired(Date.now())), EXPIRE_CHECK_MS);
    return () => window.clearInterval(interval);
  }, [openCount, dispatch]);

  useEffect(() => {
    if (!allDone) return;
    const timeout = window.setTimeout(() => dispatch(closeTDrop()), anyAccepted ? CLOSE_AFTER_SENT_MS : CLOSE_AFTER_FAIL_MS);
    return () => window.clearTimeout(timeout);
  }, [allDone, anyAccepted, dispatch]);

  return { sends, openCount, send, cancel, close };
}
