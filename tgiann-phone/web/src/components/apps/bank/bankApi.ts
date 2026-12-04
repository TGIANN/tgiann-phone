import { fetchNui } from "@/lib/nui";
import type { BankDataPayload, BankHistoryResult, BankPeriod, BankPerm, BankResolveResult, BankResult, BankSharedUsersResult } from "@/types/bank";
import { MOCK_BANK_DATA, MOCK_BANK_HISTORY, MOCK_BANK_SHARED_USERS, mockBankResult } from "@/dev/mockNui";

const ok = (mock?: BankResult) => ({ mockData: mock ?? mockBankResult("TRANSFER_SUCCESS"), mockDelay: 300 });

export const bankApi = {
  data: () => fetchNui<BankDataPayload>("bankData", {}, { mockData: MOCK_BANK_DATA, mockDelay: 300 }),
  history: (iban: string, period: BankPeriod) =>
    fetchNui<BankHistoryResult>("bankHistory", { iban, period }, { mockData: MOCK_BANK_HISTORY, mockDelay: 250 }),
  transfer: (iban: string, target: string, amount: number, note?: string) => fetchNui<BankResult>("bankTransfer", { iban, target, amount, note }, ok()),
  ask: (iban: string, target: string, amount: number) => fetchNui<BankResult>("bankAsk", { iban, target, amount }, ok(mockBankResult("ASK_MONEY_ASKED"))),
  notification: (id: number, action: "cancelAsk" | "cancelWantsMoneyRequest" | "sendMoney") =>
    fetchNui<BankResult>("bankNotification", { id, action }, ok(mockBankResult("NOTIFICATIONS_HANDLE_CANCEL_ASK"))),
  createAccount: () => fetchNui<BankResult>("bankCreateAccount", {}, ok(mockBankResult("CARD_CREATED"))),
  deleteAccount: (iban: string) => fetchNui<BankResult>("bankDeleteAccount", { iban }, ok(mockBankResult("DELETE_ACCOUNT_SUCCESS"))),
  leaveAccount: (iban: string) => fetchNui<BankResult>("bankLeaveAccount", { iban }, ok(mockBankResult("DELETE_CARD_SHARED_SUCCESS"))),
  rename: (iban: string, name: string) => fetchNui<BankResult>("bankRename", { iban, name }, ok(mockBankResult("CARD_CHANGE_NAME_SUCCESS"))),
  setCardColor: (iban: string, color: string) => fetchNui<BankResult>("bankSetCardColor", { iban, color }, ok(mockBankResult("CARD_COLOR_SUCCESS"))),
  sharedUsers: (iban: string) => fetchNui<BankSharedUsersResult>("bankSharedUsers", { iban }, { mockData: MOCK_BANK_SHARED_USERS, mockDelay: 250 }),
  addSharedUser: (iban: string, target: string) => fetchNui<BankResult>("bankAddSharedUser", { iban, target }, ok(mockBankResult("SHARED_SUCCESS_USER_ADD"))),
  removeSharedUser: (iban: string, citizenid: string) =>
    fetchNui<BankResult>("bankRemoveSharedUser", { iban, citizenid }, ok(mockBankResult("SHARED_USER_SUCCESS_DELETE"))),
  setPerm: (iban: string, citizenid: string, perm: BankPerm, value: boolean) =>
    fetchNui<BankResult>("bankSetPerm", { iban, citizenid, perm, value }, ok(mockBankResult())),
  resolveTarget: (target: string) => fetchNui<BankResolveResult>("bankResolveTarget", { target }, { mockData: { ok: true, iban: "00000074123412341234" }, mockDelay: 200 }),
  markAtm: () => fetchNui<{ ok: boolean; distance?: number }>("bankMarkAtm", {}, { mockData: { ok: true, distance: 240 }, mockDelay: 200 }),
};
