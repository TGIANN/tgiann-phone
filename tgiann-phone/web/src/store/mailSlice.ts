import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { ComposeDraft, Mail, MailBoot, MailDelta, MailFolder, MailListState, MailSummary, MailView } from "@/types/mail";

export interface MailState {
  boot: MailBoot | null;
  bootError: boolean;
  /** Address on screen; kept across a boot refetch while it is still signed in. */
  active: string | null;
  /** Loaded pages by `mailListKey`. */
  lists: Record<string, MailListState>;
  /** Opened mails by `mailKey`. */
  mails: Record<string, Mail>;
  /** Pushed screens over the Mailboxes root; the app opens on the inbox. */
  stack: MailView[];
  query: string;
  compose: ComposeDraft | null;
  accountSheet: boolean;
}

const HOME: MailView[] = [{ name: "list", folder: "inbox" }];

const initialState: MailState = {
  boot: null,
  bootError: false,
  active: null,
  lists: {},
  mails: {},
  stack: HOME,
  query: "",
  compose: null,
  accountSheet: false,
};

export const mailListKey = (address: string, folder: MailFolder, query = "") => `${address}|${folder}|${query.trim().toLowerCase()}`;
export const mailKey = (address: string, id: number) => `${address}|${id}`;

const listsOf = (s: MailState, address: string) => Object.entries(s.lists).filter(([key]) => key.startsWith(`${address}|`));

function bumpUnread(s: MailState, address: string, delta: number) {
  const account = s.boot?.accounts.find((a) => a.address === address);
  if (account) account.unread = Math.max(0, account.unread + delta);
}

/** Unread inbox mails among `ids`, looked up in every loaded page and opened mail of the address. */
function unreadInbox(s: MailState, address: string, ids: number[]): Set<number> {
  const found = new Set<number>();
  const check = (m: MailSummary) => {
    if (ids.includes(m.id) && m.folder === "inbox" && !m.read) found.add(m.id);
  };
  for (const [, list] of listsOf(s, address)) list.items.forEach(check);
  for (const id of ids) {
    const mail = s.mails[mailKey(address, id)];
    if (mail) check(mail);
  }
  return found;
}

function setRead(s: MailState, address: string, ids: number[], read: boolean) {
  const flipped = new Set<number>();
  const visit = (m: MailSummary) => {
    if (!ids.includes(m.id)) return;
    if (m.folder === "inbox" && m.read !== read) flipped.add(m.id);
    m.read = read;
  };
  for (const [, list] of listsOf(s, address)) list.items.forEach(visit);
  for (const id of ids) {
    const mail = s.mails[mailKey(address, id)];
    if (mail) visit(mail);
  }
  bumpUnread(s, address, read ? -flipped.size : flipped.size);
}

/** Drops the mails from every page of the address; the pages of `stale` folders reload next time they show. */
function remove(s: MailState, address: string, ids: number[], stale: MailFolder[]) {
  bumpUnread(s, address, -unreadInbox(s, address, ids).size);
  for (const [key, list] of listsOf(s, address)) {
    list.items = list.items.filter((m) => !ids.includes(m.id));
    if (stale.some((folder) => key.includes(`|${folder}|`))) list.stale = true;
  }
  for (const id of ids) delete s.mails[mailKey(address, id)];
  s.stack = s.stack.filter((v) => !(v.name === "mail" && v.address === address && ids.includes(v.id)));
}

function addMail(s: MailState, address: string, mail: MailSummary) {
  const list = s.lists[mailListKey(address, mail.folder)];
  if (list?.items.some((m) => m.id === mail.id)) return;
  if (list) list.items.unshift(mail);
  if (mail.folder === "inbox" && !mail.read) bumpUnread(s, address, 1);
}

const slice = createSlice({
  name: "mail",
  initialState,
  reducers: {
    setMailBoot: (s, a: PayloadAction<MailBoot>) => {
      const boot = a.payload;
      s.boot = boot;
      s.bootError = false;
      if (!s.active || !boot.accounts.some((acc) => acc.address === s.active)) s.active = boot.active;
    },
    setMailBootError: (s) => {
      s.bootError = true;
    },
    setMailActive: (s, a: PayloadAction<string>) => {
      s.active = a.payload;
      s.query = "";
    },
    /** Search pages of other queries on the same folder are dropped: only the typed one is kept. */
    mailListLoading: (s, a: PayloadAction<string>) => {
      const key = a.payload;
      const [address, folder, query] = key.split("|");
      if (query) for (const other of Object.keys(s.lists)) if (other !== key && other.startsWith(`${address}|${folder}|`) && !other.endsWith("|")) delete s.lists[other];
      const cur = s.lists[key];
      s.lists[key] = { items: cur?.items ?? [], hasMore: cur?.hasMore ?? false, status: "loading", stale: false };
    },
    mailListLoaded: (s, a: PayloadAction<{ key: string; mails: MailSummary[]; hasMore: boolean; append: boolean }>) => {
      const { key, mails, hasMore, append } = a.payload;
      const prev = append ? (s.lists[key]?.items ?? []) : [];
      const ids = new Set(prev.map((m) => m.id));
      s.lists[key] = { items: [...prev, ...mails.filter((m) => !ids.has(m.id))], hasMore, status: "ready", stale: false };
    },
    mailListFailed: (s, a: PayloadAction<string>) => {
      const cur = s.lists[a.payload];
      s.lists[a.payload] = { items: cur?.items ?? [], hasMore: cur?.hasMore ?? false, status: "error", stale: false };
    },
    staleMailLists: (s, a: PayloadAction<string>) => {
      for (const [, list] of listsOf(s, a.payload)) list.stale = true;
    },
    setMail: (s, a: PayloadAction<{ address: string; mail: Mail }>) => {
      const { address, mail } = a.payload;
      setRead(s, address, [mail.id], mail.read);
      s.mails[mailKey(address, mail.id)] = mail;
    },
    markMailsRead: (s, a: PayloadAction<{ address: string; ids: number[]; read: boolean }>) => {
      setRead(s, a.payload.address, a.payload.ids, a.payload.read);
    },
    removeMails: (s, a: PayloadAction<{ address: string; ids: number[]; stale: MailFolder[] }>) => {
      remove(s, a.payload.address, a.payload.ids, a.payload.stale);
    },
    addNewMail: (s, a: PayloadAction<{ address: string; mail: MailSummary }>) => {
      addMail(s, a.payload.address, a.payload.mail);
    },
    applyMailDelta: (s, a: PayloadAction<MailDelta>) => {
      const d = a.payload;
      if (!s.boot?.accounts.some((acc) => acc.address === d.address)) return;
      if (d.type === "new") addMail(s, d.address, d.mail);
      else if (d.type === "read") setRead(s, d.address, d.ids, d.read !== false);
      else remove(s, d.address, d.ids, ["trash"]);
    },
    pushMailView: (s, a: PayloadAction<MailView>) => {
      s.stack.push(a.payload);
    },
    popMailView: (s) => {
      if (s.stack.length > 0) s.stack.pop();
      s.query = "";
    },
    setMailStack: (s, a: PayloadAction<MailView[]>) => {
      s.stack = a.payload;
      s.query = "";
    },
    setMailQuery: (s, a: PayloadAction<string>) => {
      s.query = a.payload;
    },
    openCompose: (s, a: PayloadAction<ComposeDraft>) => {
      s.compose = a.payload;
    },
    updateCompose: (s, a: PayloadAction<Partial<ComposeDraft>>) => {
      if (s.compose) s.compose = { ...s.compose, ...a.payload };
    },
    closeCompose: (s) => {
      s.compose = null;
    },
    setMailAccountSheet: (s, a: PayloadAction<boolean>) => {
      s.accountSheet = a.payload;
    },
    /** Notification tap: that address becomes active and the mail opens over its inbox. */
    openMailFromNotification: (s, a: PayloadAction<{ address: string; id: number }>) => {
      s.active = a.payload.address;
      s.stack = [...HOME, { name: "mail", address: a.payload.address, id: a.payload.id }];
      s.query = "";
      s.accountSheet = false;
    },
    /** Phone reopened: boot and every list reload when next shown, what is on screen stays until then. */
    staleMail: (s) => {
      s.boot = null;
      s.bootError = false;
      s.mails = {};
      for (const list of Object.values(s.lists)) list.stale = true;
    },
    invalidateMail: () => initialState,
  },
});

export const {
  setMailBoot,
  setMailBootError,
  setMailActive,
  mailListLoading,
  mailListLoaded,
  mailListFailed,
  staleMailLists,
  setMail,
  markMailsRead,
  removeMails,
  addNewMail,
  applyMailDelta,
  pushMailView,
  popMailView,
  setMailStack,
  setMailQuery,
  openCompose,
  updateCompose,
  closeCompose,
  setMailAccountSheet,
  openMailFromNotification,
  staleMail,
  invalidateMail,
} = slice.actions;
export default slice.reducer;
