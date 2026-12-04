import { useCallback, useEffect, useState } from "react";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { historyKey, setBankData, setHistory, setSharedUsers } from "@/store/bankSlice";
import { addNotification } from "@/store/notifSlice";
import { useLang } from "@/hooks/useLang";
import { useSlowFetch } from "@/hooks/useSlowFetch";
import { formatMoney } from "@/lib/money";
import { bankApi } from "@/components/apps/bank/bankApi";
import type { BankAccount, BankHistory, BankPeriod, BankResult } from "@/types/bank";

/** Snapshot once per session; deltas keep it fresh afterwards. The simple bank reads the framework money again on
 *  every open (other scripts change it without telling the phone). */
export function useBankLoad() {
  const dispatch = useAppDispatch();
  const loaded = useAppSelector((s) => s.bank.loaded);
  const simple = useAppSelector((s) => s.bank.simple);
  const [opened] = useState(() => simple);
  useEffect(() => {
    if (loaded && !opened) return;
    bankApi
      .data()
      .then((res) => {
        if (res?.ok && res.accounts && res.citizenid) dispatch(setBankData({ citizenid: res.citizenid, myNumber: res.myNumber ?? null, accounts: res.accounts, historyChannels: res.historyChannels, simple: res.simple, ledger: res.ledger }));
      })
      .catch(() => {});
  }, [loaded, opened, dispatch]);
}

export function useSelectedAccount(): BankAccount | undefined {
  return useAppSelector((s) => s.bank.accounts.find((acc) => acc.iban === s.bank.selectedIban));
}

/**
 * History rows of an account for a period, fetched on first use. Another period keeps the account's last rows on screen
 * until its own land; `firstLoad` is only true before the account has any.
 */
export function useBankHistory(iban: string | undefined, period: BankPeriod) {
  const dispatch = useAppDispatch();
  const rows = useAppSelector((s) => (iban ? s.bank.history[historyKey(iban, period)] : undefined));
  const [shown, setShown] = useState<{ iban: string; period: BankPeriod; rows: BankHistory[] } | null>(null);
  if (iban && rows && (shown?.iban !== iban || shown.period !== period || shown.rows !== rows)) setShown({ iban, period, rows });
  const kept = shown && shown.iban === iban ? shown : null;
  const dim = useSlowFetch(!rows && kept !== null, `${iban}:${period}`);
  useEffect(() => {
    if (!iban || rows) return;
    bankApi
      .history(iban, period)
      .then((res) => {
        if (res?.ok && res.history) dispatch(setHistory({ iban, period, rows: res.history }));
      })
      .catch(() => {});
  }, [iban, period, rows, dispatch]);
  return { rows: rows ?? kept?.rows ?? [], loading: !rows, firstLoad: !rows && !kept, shownPeriod: rows ? period : (kept?.period ?? period), dim };
}

export function useSharedUsers(iban: string | undefined) {
  const dispatch = useAppDispatch();
  const users = useAppSelector((s) => (iban ? s.bank.sharedUsers[iban] : undefined));
  useEffect(() => {
    if (!iban || users) return;
    bankApi
      .sharedUsers(iban)
      .then((res) => {
        if (res?.ok && res.users) dispatch(setSharedUsers({ iban, users: res.users }));
      })
      .catch(() => {});
  }, [iban, users, dispatch]);
  return { users: users ?? [], loading: !users };
}

/** Bank answers with its own lang keys: shown as a bank notification on the pulse. */
export function useBankToast() {
  const dispatch = useAppDispatch();
  const lang = useLang();
  return useCallback(
    (result: BankResult | undefined) => {
      const raw = result?.message ?? result?.error ?? "UI_BANK_FAILED";
      const key = raw.startsWith("UI_") ? raw : `UI_BANK_MSG_${raw}`;
      // tgiann-bank sends amounts as plain numbers: shown in the server currency
      const text = lang(key, ...(result?.params ?? []).map((p) => (typeof p === "number" ? formatMoney(p) : p)));
      dispatch(addNotification({ app: "bank", title: lang("UI_BANK_TITLE"), message: text }));
      return result?.ok === true;
    },
    [dispatch, lang]
  );
}
