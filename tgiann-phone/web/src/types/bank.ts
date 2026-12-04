export type BankAccountType = "player_main" | "player_shared" | "job" | "gang" | "ownable";
export type BankNotificationType = "ask" | "wants" | "bill";
export type BankHistoryType = "deposit" | "withdraw" | "outcome" | "income";
export type BankPeriod = "day" | "week" | "month" | "all";
export type BankPerm = "can_withdraw" | "can_deposit" | "can_transfer" | "can_ask" | "can_view_balance";

/** Money request row (tgiann_bank_notifications): "wants" = someone asks this account, "ask" = this account asked. */
export interface BankNotification {
  id: number;
  iban: string;
  targetIban: string;
  type: BankNotificationType;
  amount: number;
  targetName?: string | null;
  typeLabel?: string | null;
  /** Epoch seconds (server os.time) or a MySQL date. */
  timestamp: number | string;
}

/** Account as tgiann-bank ships it (GetClientData). */
export interface BankAccount {
  id: number;
  iban: string;
  type: BankAccountType;
  owner: string;
  name?: string | null;
  balance: number;
  notifications: BankNotification[];
  cardColor?: string | null;
  /** Viewer may not see the balance (job grade / business employee). */
  hideBalance?: boolean;
  /** Admin froze the account: no money can move. */
  frozen?: boolean;
  perms?: Partial<Record<BankPerm, boolean>>;
}

export interface BankHistory {
  id: number;
  accountid: number;
  type: BankHistoryType;
  amount: number;
  timestamp: number | string;
  targetIban?: string | null;
  name?: string | null;
  note?: string | null;
  /** citizenid of the player who made the movement. */
  actor?: string | null;
  /** Account balance right after the movement. */
  balance?: number | null;
  /** Readable name of the other account. */
  targetName?: string | null;
  channel?: string | null;
  /** ATM label for atm movements. */
  location?: string | null;
  fee?: number | null;
  /** Per-language name / note sent by scripts: JSON text from the database, a table from live deltas. */
  i18n?: string | BankHistoryI18n | null;
}

export type BankLocalizedText = string | Record<string, string>;

export interface BankHistoryI18n {
  name?: Record<string, string> | null;
  note?: Record<string, string> | null;
}

/** tgiann-bank history channel (configHistoryChannels.lua or RegisterHistoryChannel). */
export interface BankHistoryChannel {
  label: BankLocalizedText;
  icon?: string | null;
  color?: string | null;
}

export interface BankSharedUser {
  citizenid: string;
  name: string;
  perm: Partial<Record<BankPerm, boolean>>;
}

export interface BankDataPayload {
  ok: boolean;
  error?: string;
  /** No tgiann-bank: one card on the framework bank money, send by number only. */
  simple?: boolean;
  /** Simple bank with a movement history (ai-core's ledger): home shows the history and the expenses chart. */
  ledger?: boolean;
  citizenid?: string;
  myNumber?: string | null;
  accounts?: BankAccount[];
  historyChannels?: Record<string, BankHistoryChannel>;
}

/** Every bank action answers with the bank's lang key in `message`. */
export interface BankResult {
  ok: boolean;
  error?: string;
  message?: string;
  params?: (string | number)[];
  data?: { account?: BankAccount; targetIban?: string };
}

export interface BankHistoryResult {
  ok: boolean;
  error?: string;
  history?: BankHistory[];
}

export interface BankSharedUsersResult {
  ok: boolean;
  error?: string;
  users?: BankSharedUser[];
}

export interface BankResolveResult {
  ok: boolean;
  error?: string;
  iban?: string;
}

export type BankDelta =
  | { type: "balance"; iban: string; balance: number }
  | { type: "history"; iban: string; history: BankHistory }
  | { type: "notifAdded"; iban: string; notification: BankNotification }
  | { type: "notifRemoved"; iban: string; id: number }
  | { type: "accountAdded"; account: BankAccount }
  | { type: "accountRemoved"; iban: string }
  | { type: "accountRenamed"; iban: string; name: string }
  | { type: "accountColor"; iban: string; cardColor: string | false }
  | { type: "accountFrozen"; iban: string; frozen: boolean }
  | { type: "sharedUserAdded"; iban: string; user: BankSharedUser }
  | { type: "sharedUserRemoved"; iban: string; citizenid: string }
  | { type: "sharedUserPerm"; iban: string; citizenid: string; perm: BankPerm; value: boolean };
