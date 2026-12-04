import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { BankAccount, BankDelta, BankHistory, BankHistoryChannel, BankPeriod, BankSharedUser } from "@/types/bank";

export type BankTab = "home" | "transfer" | "billings" | "settings";
/** Who asked for the contacts picker: the field that receives the picked number. */
export type BankPickerTarget = "transfer" | "ask" | "sharedUser";

export interface BankState {
  loaded: boolean;
  /** No tgiann-bank on the server: home + transfer only. */
  simple: boolean;
  /** Simple bank with a history (ai-core): the full home page without the ATM shortcut. */
  ledger: boolean;
  citizenid: string | null;
  myNumber: string | null;
  accounts: BankAccount[];
  selectedIban: string | null;
  tab: BankTab;
  period: BankPeriod;
  /** History rows per "iban:period"; a delta lands in every cached period of its account. */
  history: Record<string, BankHistory[]>;
  sharedUsers: Record<string, BankSharedUser[]>;
  historyOpen: boolean;
  requestsOpen: boolean;
  /** Movement shown in the pushed detail screen. */
  historyDetail: BankHistory | null;
  historyChannels: Record<string, BankHistoryChannel>;
  picker: BankPickerTarget | null;
  /** Number picked in the contacts screen, consumed by the target field. */
  pickedNumber: { target: BankPickerTarget; number: string } | null;
}

const initialState: BankState = {
  loaded: false,
  simple: false,
  ledger: false,
  citizenid: null,
  myNumber: null,
  accounts: [],
  selectedIban: null,
  tab: "home",
  period: "month",
  history: {},
  sharedUsers: {},
  historyOpen: false,
  requestsOpen: false,
  historyDetail: null,
  historyChannels: {},
  picker: null,
  pickedNumber: null,
};

export const historyKey = (iban: string, period: BankPeriod) => `${iban}:${period}`;

const slice = createSlice({
  name: "bank",
  initialState,
  reducers: {
    setBankData: (s, a: PayloadAction<{ citizenid: string; myNumber: string | null; accounts: BankAccount[]; historyChannels?: Record<string, BankHistoryChannel>; simple?: boolean; ledger?: boolean }>) => {
      s.loaded = true;
      s.simple = a.payload.simple === true;
      s.ledger = s.simple && a.payload.ledger === true;
      if (s.simple && s.tab !== "home" && s.tab !== "transfer") s.tab = "home";
      s.historyChannels = a.payload.historyChannels ?? {};
      s.citizenid = a.payload.citizenid;
      s.myNumber = a.payload.myNumber;
      s.accounts = a.payload.accounts;
      if (!s.selectedIban || !s.accounts.some((acc) => acc.iban === s.selectedIban)) {
        s.selectedIban = s.accounts[0]?.iban ?? null;
      }
    },
    invalidateBank: (s) => {
      s.loaded = false;
      s.history = {};
      s.sharedUsers = {};
    },
    selectAccount: (s, a: PayloadAction<string>) => {
      s.selectedIban = a.payload;
    },
    setBankTab: (s, a: PayloadAction<BankTab>) => {
      s.tab = a.payload;
      s.historyOpen = false;
      s.requestsOpen = false;
      s.historyDetail = null;
      s.picker = null;
    },
    setBankPeriod: (s, a: PayloadAction<BankPeriod>) => {
      s.period = a.payload;
    },
    setHistory: (s, a: PayloadAction<{ iban: string; period: BankPeriod; rows: BankHistory[] }>) => {
      s.history[historyKey(a.payload.iban, a.payload.period)] = a.payload.rows;
    },
    setSharedUsers: (s, a: PayloadAction<{ iban: string; users: BankSharedUser[] }>) => {
      s.sharedUsers[a.payload.iban] = a.payload.users;
    },
    setHistoryOpen: (s, a: PayloadAction<boolean>) => {
      s.historyOpen = a.payload;
    },
    setHistoryDetail: (s, a: PayloadAction<BankHistory | null>) => {
      s.historyDetail = a.payload;
    },
    setRequestsOpen: (s, a: PayloadAction<boolean>) => {
      s.requestsOpen = a.payload;
    },
    openPicker: (s, a: PayloadAction<BankPickerTarget>) => {
      s.picker = a.payload;
    },
    closePicker: (s) => {
      s.picker = null;
    },
    pickNumber: (s, a: PayloadAction<string>) => {
      if (s.picker) s.pickedNumber = { target: s.picker, number: a.payload };
      s.picker = null;
    },
    consumePickedNumber: (s) => {
      s.pickedNumber = null;
    },
    applyBankDelta: (s, a: PayloadAction<BankDelta>) => {
      const d = a.payload;
      const account = "iban" in d ? s.accounts.find((acc) => acc.iban === d.iban) : undefined;
      switch (d.type) {
        case "balance":
          if (account) account.balance = d.balance;
          break;
        case "history":
          for (const key of Object.keys(s.history)) {
            if (key.startsWith(`${d.iban}:`) && !s.history[key].some((h) => h.id === d.history.id)) {
              s.history[key].unshift(d.history);
            }
          }
          break;
        case "notifAdded":
          if (account && !account.notifications.some((n) => n.id === d.notification.id)) account.notifications.unshift(d.notification);
          break;
        case "notifRemoved":
          if (account) account.notifications = account.notifications.filter((n) => n.id !== d.id);
          break;
        case "accountAdded":
          if (!s.accounts.some((acc) => acc.iban === d.account.iban)) s.accounts.push(d.account);
          if (!s.selectedIban) s.selectedIban = d.account.iban;
          break;
        case "accountRemoved":
          s.accounts = s.accounts.filter((acc) => acc.iban !== d.iban);
          if (s.selectedIban === d.iban) s.selectedIban = s.accounts[0]?.iban ?? null;
          break;
        case "accountRenamed":
          if (account) account.name = d.name;
          break;
        case "accountColor":
          if (account) account.cardColor = d.cardColor || null;
          break;
        case "accountFrozen":
          if (account) account.frozen = d.frozen;
          break;
        case "sharedUserAdded": {
          const list = s.sharedUsers[d.iban];
          if (list && !list.some((u) => u.citizenid === d.user.citizenid)) list.push(d.user);
          break;
        }
        case "sharedUserRemoved":
          if (s.sharedUsers[d.iban]) s.sharedUsers[d.iban] = s.sharedUsers[d.iban].filter((u) => u.citizenid !== d.citizenid);
          break;
        case "sharedUserPerm": {
          const user = s.sharedUsers[d.iban]?.find((u) => u.citizenid === d.citizenid);
          if (user) user.perm[d.perm] = d.value;
          break;
        }
      }
    },
  },
});

export const {
  setBankData,
  invalidateBank,
  selectAccount,
  setBankTab,
  setBankPeriod,
  setHistory,
  setSharedUsers,
  setHistoryOpen,
  setHistoryDetail,
  setRequestsOpen,
  openPicker,
  closePicker,
  pickNumber,
  consumePickedNumber,
  applyBankDelta,
} = slice.actions;
export default slice.reducer;
