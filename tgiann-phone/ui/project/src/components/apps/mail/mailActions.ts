import type { AppDispatch, RootState } from "@/app/store";
import {
  addNewMail,
  mailListFailed,
  mailListKey,
  mailListLoaded,
  mailListLoading,
  markMailsRead,
  removeMails,
  setMail,
  setMailActive,
  setMailBoot,
  setMailBootError,
  staleMailLists,
} from "@/store/mailSlice";
import type { MailFolder, MailResult, MailSummary } from "@/types/mail";
import { mailApi } from "@/components/apps/mail/mailApi";

const listsInFlight = new Set<string>();
let bootInFlight = false;

export function loadMailBoot(dispatch: AppDispatch) {
  if (bootInFlight) return;
  bootInFlight = true;
  mailApi
    .boot()
    .then((boot) => {
      if (boot && Array.isArray(boot.accounts)) dispatch(setMailBoot(boot));
      else dispatch(setMailBootError());
    })
    .catch(() => dispatch(setMailBootError()))
    .finally(() => {
      bootInFlight = false;
    });
}

/** First page (offset 0, replaces the page) or the next one (appends). */
export function loadMailList(dispatch: AppDispatch, p: { address: string; folder: MailFolder; query: string; offset: number }) {
  const key = mailListKey(p.address, p.folder, p.query);
  if (listsInFlight.has(key)) return;
  listsInFlight.add(key);
  dispatch(mailListLoading(key));
  mailApi
    .list({ address: p.address, folder: p.folder, offset: p.offset, query: p.query.trim() || undefined })
    .then((res) => {
      if (!res || !Array.isArray(res.mails)) return void dispatch(mailListFailed(key));
      dispatch(mailListLoaded({ key, mails: res.mails, hasMore: res.hasMore === true, append: p.offset > 0 }));
    })
    .catch(() => dispatch(mailListFailed(key)))
    .finally(() => listsInFlight.delete(key));
}

const knownIn = (state: RootState, address: string, id: number) => Object.entries(state.mail.lists).some(([key, list]) => key.startsWith(`${address}|`) && list.items.some((m) => m.id === id));

/** Opens a mail; the server marks it read. A mail from outside the loaded pages (notification) refreshes the unread counts. */
export function loadMail(address: string, id: number) {
  return (dispatch: AppDispatch, getState: () => RootState) =>
    mailApi.get(address, id).then((mail) => {
      if (!mail || typeof mail.id !== "number") return false;
      const known = knownIn(getState(), address, id);
      dispatch(setMail({ address, mail: { ...mail, attachments: mail.attachments ?? [], actions: mail.actions ?? [], read: true } }));
      if (!known) loadMailBoot(dispatch);
      return true;
    });
}

export function switchMailAccount(dispatch: AppDispatch, address: string) {
  dispatch(setMailActive(address));
  mailApi
    .setActive(address)
    .then((res) => {
      if (res?.ok && res.boot) dispatch(setMailBoot(res.boot));
    })
    .catch(() => {});
}

export function setMailsRead(dispatch: AppDispatch, address: string, ids: number[], read: boolean) {
  dispatch(markMailsRead({ address, ids, read }));
  mailApi.markRead(address, ids, read).catch(() => dispatch(staleMailLists(address)));
}

/** Inbox / Sent go to Trash (when enabled), Trash deletes for good. */
export function deleteMails(dispatch: AppDispatch, address: string, ids: number[]) {
  dispatch(removeMails({ address, ids, stale: ["trash"] }));
  mailApi.remove(address, ids).catch(() => dispatch(staleMailLists(address)));
}

export function restoreMails(dispatch: AppDispatch, address: string, ids: number[]) {
  dispatch(removeMails({ address, ids, stale: ["inbox", "sent"] }));
  mailApi
    .restore(address, ids)
    .then(() => loadMailBoot(dispatch))
    .catch(() => dispatch(staleMailLists(address)));
}

export function sendMail(dispatch: AppDispatch, p: { from: string; to: string; subject: string; message: string; attachments: string[]; replyTo: number | null }): Promise<MailResult> {
  return mailApi
    .send({ from: p.from, to: p.to.trim().toLowerCase(), subject: p.subject.trim(), message: p.message, attachments: p.attachments.length ? p.attachments : undefined, replyTo: p.replyTo ?? undefined })
    .then((res) => {
      if (res?.ok && res.mail) dispatch(addNewMail({ address: p.from, mail: { ...res.mail, folder: "sent" } as MailSummary }));
      return res ?? { ok: false };
    })
    .catch(() => ({ ok: false }));
}

/** Account calls that answer with a fresh boot on success. */
export function applyAccountResult(dispatch: AppDispatch, res: MailResult | undefined, activate: boolean): MailResult {
  if (!res?.ok) return res ?? { ok: false };
  if (res.boot) {
    if (activate) dispatch(setMailActive(res.boot.active));
    dispatch(setMailBoot(res.boot));
  }
  return res;
}
