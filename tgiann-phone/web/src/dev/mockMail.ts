import type { Mail, MailBoot, MailFolder, MailListResult, MailResult, MailSummary } from "@/types/mail";
import { mockPhoto } from "@/dev/mockMedia";

/** Stateful browser-mode backend for the Mail app. Undefined in production builds. */
const DEV = __PHONE_MOCK__;

const DOMAIN = "tgi.mail";
const PRIMARY = `alex.rivera@${DOMAIN}`;
const PAGE = 12;
const MIN = 60_000;
const PHOTO = (seed: number) => mockPhoto(`mail${seed}`);

interface StoredMail {
  id: number;
  sender: string;
  senderName: string;
  to: string;
  subject: string;
  message: string;
  attachments: string[];
  actions: { label: string }[];
  time: number;
  /** Folder and read state per mailbox that holds it. */
  boxes: Record<string, { folder: MailFolder; read: boolean }>;
}

const accounts: { address: string; password: string; primary: boolean }[] = [
  { address: PRIMARY, password: "", primary: true },
  { address: `quinn.logistics@${DOMAIN}`, password: "123456", primary: false },
];
const registered = new Map<string, string>([[`dex.holloway@${DOMAIN}`, "123456"]]);
let signedIn = accounts.map((a) => a.address);
let active = PRIMARY;
let nextId = 1;

const BODY = "Hey,\n\nJust checking in about the plans for this weekend. Let me know if the pier still works for you, otherwise we can move it to the diner on Vespucci.\n\nSee you soon.";

function stored(partial: Partial<StoredMail> & Pick<StoredMail, "sender" | "subject" | "to">, box: string, folder: MailFolder, read: boolean, minutesAgo: number): StoredMail {
  return { id: nextId++, senderName: partial.sender, message: BODY, attachments: [], actions: [], time: Date.now() - minutesAgo * MIN, boxes: { [box]: { folder, read } }, ...partial };
}

function seed(): StoredMail[] {
  const list: StoredMail[] = [
    stored({ sender: "Los Santos Customs", subject: "Your vehicle is ready for pickup", to: PRIMARY, message: "Hello,\n\nThe work on your Sultan RS is done. Paint, suspension and a full tune.\nPick it up any time before 22:00.\n\nTotal: $4,250", attachments: [PHOTO(1), PHOTO(2), PHOTO(3)], actions: [{ label: "Set Waypoint" }, { label: "Pay Invoice" }] }, PRIMARY, "inbox", false, 4),
    stored({ sender: `dex.holloway@${DOMAIN}`, senderName: "Dex Holloway", subject: "Weekend plans", to: PRIMARY }, PRIMARY, "inbox", false, 38),
    stored({ sender: "Maze Bank", subject: "Monthly statement available", to: PRIMARY, message: "Your statement for this month is ready.\nOpen the Bank app to see the details." }, PRIMARY, "inbox", true, 190),
    stored({ sender: `ivy.hart@${DOMAIN}`, senderName: "Ivy Hart", subject: "Photos from the party", to: PRIMARY, message: "Here are the pictures I promised!", attachments: [PHOTO(4), PHOTO(5)] }, PRIMARY, "inbox", true, 60 * 26),
    stored({ sender: "Weazel News", subject: "Breaking: storm warning for Blaine County", to: PRIMARY, message: "Residents are advised to stay indoors tonight.\nMore updates will follow." }, PRIMARY, "inbox", true, 60 * 50),
  ];
  for (let i = 0; i < 16; i++) {
    list.push(stored({ sender: `store${i}@${DOMAIN}`, senderName: `Ammu-Nation ${i + 1}`, subject: `Order #${4810 + i} shipped`, to: PRIMARY, message: `Your order #${4810 + i} is on its way.` }, PRIMARY, "inbox", i % 3 !== 0, 60 * 24 * (3 + i)));
  }
  list.push(stored({ sender: PRIMARY, senderName: "Alex Rivera", subject: "Re: Weekend plans", to: `dex.holloway@${DOMAIN}`, message: "The pier works for me." }, PRIMARY, "sent", true, 30));
  list.push(stored({ sender: PRIMARY, senderName: "Alex Rivera", subject: "Invoice question", to: `billing@${DOMAIN}`, message: "Could you resend last month's invoice?" }, PRIMARY, "sent", true, 60 * 30));
  list.push(stored({ sender: "Lucky Plucker", subject: "20% off this week only", to: PRIMARY, message: "Show this mail at any Lucky Plucker." }, PRIMARY, "trash", true, 60 * 70));
  list.push(stored({ sender: "Post OP", subject: "Shift schedule", to: `quinn.logistics@${DOMAIN}`, message: "Your shifts for next week are attached." }, `quinn.logistics@${DOMAIN}`, "inbox", false, 90));
  return list;
}

let mails: StoredMail[] = DEV ? seed() : [];

const summary = (m: StoredMail, box: string): MailSummary => ({
  id: m.id,
  sender: m.sender,
  senderName: m.senderName,
  to: m.to,
  subject: m.subject,
  preview: m.message.replace(/\s+/g, " ").slice(0, 140),
  time: m.time,
  read: m.boxes[box].read,
  hasAttachments: m.attachments.length > 0,
  hasActions: m.actions.length > 0,
  folder: m.boxes[box].folder,
});

const isReal = (address: string) => address === PRIMARY || accounts.some((a) => a.address === address) || registered.has(address);
const unread = (box: string) => mails.filter((m) => m.boxes[box]?.folder === "inbox" && !m.boxes[box].read).length;

function boot(): MailBoot {
  return {
    accounts: signedIn.map((address) => ({ address, primary: address === PRIMARY, unread: unread(address) })),
    active,
    domain: DOMAIN,
    maxAttachments: 4,
    maxMessageLength: 2000,
    allowExtraAccounts: true,
    maxExtraAccounts: 3,
    deleteToTrash: true,
  };
}

function deliver(data: { from: string; senderName?: string; to: string; subject: string; message: string; attachments?: string[]; actions?: { label: string }[] }): StoredMail {
  const mail: StoredMail = { id: nextId++, sender: data.from, senderName: data.senderName ?? data.from, to: data.to, subject: data.subject, message: data.message, attachments: data.attachments ?? [], actions: data.actions ?? [], time: Date.now(), boxes: { [data.to]: { folder: "inbox", read: false } } };
  if (isReal(data.from) && data.from !== data.to) mail.boxes[data.from] = { folder: "sent", read: true };
  mails.push(mail);
  return mail;
}

const withBox = (box: string, ids: number[], fn: (m: StoredMail) => void) => mails.filter((m) => ids.includes(m.id) && m.boxes[box]).forEach(fn);

export const MOCK_MAIL = DEV
  ? {
      primary: PRIMARY,
      boot,
      list(p: { address: string; folder: MailFolder; offset: number; query?: string }): MailListResult {
        const q = (p.query ?? "").trim().toLowerCase();
        const found = mails
          .filter((m) => m.boxes[p.address]?.folder === p.folder)
          .filter((m) => !q || [m.subject, m.senderName, m.sender, m.message].some((t) => t.toLowerCase().includes(q)))
          .sort((a, b) => b.time - a.time);
        return { mails: found.slice(p.offset, p.offset + PAGE).map((m) => summary(m, p.address)), hasMore: found.length > p.offset + PAGE };
      },
      get(address: string, id: number): Mail | undefined {
        const m = mails.find((x) => x.id === id && x.boxes[address]);
        if (!m) return undefined;
        m.boxes[address].read = true;
        return { ...summary(m, address), message: m.message, attachments: m.attachments, actions: m.actions.map((a, index) => ({ index, label: a.label })) };
      },
      send(p: { from: string; to: string; subject: string; message: string; attachments?: string[] }): MailResult {
        if (!isReal(p.to)) return { ok: false, error: "UI_MAIL_ERR_NO_RECIPIENT" };
        const mail = deliver({ ...p, senderName: "Alex Rivera" });
        return { ok: true, mail: summary(mail, p.from) };
      },
      remove(address: string, ids: number[]) {
        withBox(address, ids, (m) => {
          if (m.boxes[address].folder === "trash") delete m.boxes[address];
          else m.boxes[address].folder = "trash";
        });
        mails = mails.filter((m) => Object.keys(m.boxes).length > 0);
        return { ok: true };
      },
      restore(address: string, ids: number[]) {
        withBox(address, ids, (m) => {
          m.boxes[address].folder = m.sender === address ? "sent" : "inbox";
        });
        return { ok: true };
      },
      markRead(address: string, ids: number[], read: boolean) {
        withBox(address, ids, (m) => {
          m.boxes[address].read = read;
        });
        return { ok: true };
      },
      account(kind: "create" | "login" | "logout" | "active", address: string, password = ""): MailResult {
        const full = address.includes("@") ? address.toLowerCase() : `${address.toLowerCase()}@${DOMAIN}`;
        if (kind === "create") {
          if (isReal(full)) return { ok: false, error: "UI_MAIL_ERR_TAKEN" };
          registered.set(full, password);
        } else if (kind === "login") {
          const known = registered.get(full) ?? accounts.find((a) => a.address === full && !a.primary)?.password;
          if (known === undefined || known !== password) return { ok: false, error: "UI_MAIL_ERR_WRONG_CREDENTIALS" };
        } else if (kind === "logout") {
          signedIn = signedIn.filter((a) => a !== full);
          if (active === full) active = PRIMARY;
          return { ok: true, boot: boot() };
        } else {
          if (!signedIn.includes(full)) return { ok: false, error: "UI_MAIL_ERR_FAILED" };
          active = full;
          return { ok: true, boot: boot() };
        }
        if (!signedIn.includes(full)) signedIn.push(full);
        active = full;
        return { ok: true, boot: boot() };
      },
      exists: isReal,
      /** Mailboxes signed in on this phone, primary first. */
      signedIn: () => [...signedIn].sort((a, b) => Number(b === PRIMARY) - Number(a === PRIMARY)),
      /** A script mail (sender name only) to any mailbox, e.g. the Kiwitter code mails. */
      system(to: string, senderName: string, subject: string, message: string, actions: string[] = []): { address: string; mail: MailSummary } | undefined {
        if (!isReal(to)) return undefined;
        const mail = deliver({ from: senderName, to, subject, message, actions: actions.map((label) => ({ label })) });
        return { address: to, mail: summary(mail, to) };
      },
      /** A mail from another player to the active address (dev button). */
      incoming(): { address: string; mail: MailSummary } {
        const mail = deliver({ from: `ivy.hart@${DOMAIN}`, senderName: "Ivy Hart", to: active, subject: "Quick question", message: "Are you free tomorrow around noon?\nI want to show you something." });
        return { address: active, mail: summary(mail, active) };
      },
      /** A script mail (sender name only) with photos and action buttons (dev button). */
      scripted(): { address: string; mail: MailSummary } {
        const mail = deliver({ from: "Los Santos Police Department", to: active, subject: "Impound notice", message: "Your vehicle was towed to the Mission Row impound lot.\n\nPlate: 46EEK572\nFee: $750\n\nUse the buttons below to pay the fee or mark the lot on your map.", attachments: [PHOTO(7), PHOTO(8), PHOTO(9), PHOTO(10), PHOTO(11)], actions: [{ label: "Pay Fee" }, { label: "Set Waypoint" }, { label: "Call Dispatch" }] });
        return { address: active, mail: summary(mail, active) };
      },
    }
  : undefined;
