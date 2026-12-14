export type MailFolder = "inbox" | "sent" | "trash";

export interface MailAccount {
  address: string;
  /** The phone account's own address: always present, cannot be signed out. */
  primary: boolean;
  unread: number;
}

export interface MailBoot {
  accounts: MailAccount[];
  active: string;
  domain: string;
  maxAttachments?: number;
  maxMessageLength?: number;
  allowExtraAccounts?: boolean;
  maxExtraAccounts?: number;
  /** Deleting moves to Trash first; false = deletes are permanent and Trash is hidden. */
  deleteToTrash?: boolean;
}

export interface MailSummary {
  id: number;
  sender: string;
  senderName: string;
  to: string;
  subject: string;
  preview: string;
  time: number;
  read: boolean;
  hasAttachments: boolean;
  hasActions: boolean;
  folder: MailFolder;
}

export interface MailActionButton {
  index: number;
  label: string;
}

export interface Mail extends MailSummary {
  message: string;
  attachments: string[];
  actions: MailActionButton[];
}

export interface MailListResult {
  mails: MailSummary[];
  hasMore: boolean;
}

export interface MailResult {
  ok: boolean;
  error?: string;
  mail?: MailSummary;
  boot?: MailBoot;
}

export type MailDelta =
  | { type: "new"; address: string; mail: MailSummary }
  | { type: "read"; address: string; ids: number[]; read?: boolean }
  | { type: "deleted"; address: string; ids: number[] };

export type MailView = { name: "list"; folder: MailFolder } | { name: "mail"; address: string; id: number };

export interface MailListState {
  items: MailSummary[];
  hasMore: boolean;
  status: "loading" | "ready" | "error";
  /** Shown as-is but refetched the next time the list is on screen. */
  stale: boolean;
}

export interface ComposeDraft {
  from: string;
  to: string;
  subject: string;
  message: string;
  attachments: string[];
  replyTo: number | null;
}
