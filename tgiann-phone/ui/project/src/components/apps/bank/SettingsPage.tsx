import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check, Copy, CreditCard, Eye, Landmark, LogOut, Palette, Tag, Trash2, Users } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { selectAccount } from "@/store/bankSlice";
import { useAnim } from "@/lib/anim";
import { useLang } from "@/hooks/useLang";
import { formatIban } from "@/lib/bankFormat";
import { copyText } from "@/lib/clipboard";
import Dialog from "@/components/Dialog";
import { BankSmallCard } from "@/components/apps/bank/BankCard";
import { useHideBalance } from "@/components/apps/bank/useHideBalance";
import { PillField, GreenButton } from "@/components/apps/bank/fields";
import { SettingsCard, SettingsGroup, SettingsRow } from "@/components/apps/bank/settingsParts";
import { BANK } from "@/components/apps/bank/bankIcons";
import SharedUsersSection from "@/components/apps/bank/SharedUsersSection";
import CardColorSection from "@/components/apps/bank/CardColorSection";
import { bankApi } from "@/components/apps/bank/bankApi";
import { useBankToast, useSelectedAccount, useSharedUsers } from "@/components/apps/bank/useBank";
import type { BankAccount } from "@/types/bank";

const TIER_KEY: Record<BankAccount["type"], string> = {
  player_main: "UI_BANK_TIER_MAIN",
  player_shared: "UI_BANK_TIER_SHARED",
  job: "UI_BANK_TIER_JOB",
  gang: "UI_BANK_TIER_GANG",
  ownable: "UI_BANK_TIER_OWNABLE",
};

/** Settings tab, Settings-app grouped cards: account facts, name, privacy, card color, shared users, manage. */
export default function SettingsPage() {
  const dispatch = useAppDispatch();
  const anim = useAnim();
  const lang = useLang();
  const toast = useBankToast();
  const account = useSelectedAccount();
  const citizenid = useAppSelector((s) => s.bank.citizenid);
  const accountCount = useAppSelector((s) => s.bank.accounts.filter((a) => a.owner === citizenid && (a.type === "player_main" || a.type === "player_shared")).length);
  const [hidden, setHidden] = useHideBalance();
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState<"delete" | "leave" | null>(null);
  const [copied, setCopied] = useState(false);
  const [editingName, setEditingName] = useState(false);
  const [name, setName] = useState(account?.name ?? "");
  const { users } = useSharedUsers(account?.iban);
  useEffect(() => {
    if (!copied) return;
    const id = window.setTimeout(() => setCopied(false), 1500);
    return () => window.clearTimeout(id);
  }, [copied]);
  if (!account) return null;

  const isOwner = account.owner === citizenid;
  const isPlayerAccount = account.type === "player_main" || account.type === "player_shared";
  const canEdit = isOwner && isPlayerAccount;

  const run = async (action: () => Promise<Parameters<typeof toast>[0]>) => {
    if (busy) return;
    setBusy(true);
    try {
      const res = await action();
      toast(res);
      return res?.ok === true;
    } finally {
      setBusy(false);
    }
  };

  const saveName = async () => {
    const ok = await run(() => bankApi.rename(account.iban, name.trim()));
    if (ok) setEditingName(false);
  };

  const createAccount = () =>
    run(async () => {
      const res = await bankApi.createAccount();
      if (res?.ok && res.data?.account) dispatch(selectAccount(res.data.account.iban));
      return res;
    });

  const copyIban = () => {
    copyText(account.iban);
    setCopied(true);
  };

  return (
    <div className="flex flex-col gap-[calc(var(--u)*22)] px-[calc(var(--u)*12)] pb-[calc(var(--u)*24)]">
      <div>
        <BankSmallCard account={account} balanceLabel={lang("UI_BANK_BALANCE")} frozenLabel={lang("UI_BANK_FROZEN")} />
      </div>

      <div>
        <SettingsGroup title={lang("UI_BANK_SET_ACCOUNT")}>
          <SettingsCard>
            <SettingsRow
              icon={Landmark}
              label={lang("UI_BANK_SET_IBAN")}
              description={formatIban(account.iban)}
              value={copied ? <Check className="size-[calc(var(--u)*16)] text-[#36ff9f]" strokeWidth={2.4} /> : <Copy className="size-[calc(var(--u)*16)]" strokeWidth={2} />}
              chevron={false}
              onPress={copyIban}
            />
            <SettingsRow icon={CreditCard} label={lang("UI_BANK_SET_TYPE")} value={lang(TIER_KEY[account.type])} description={lang(isOwner ? "UI_BANK_SET_OWNER_YOU" : "UI_BANK_SET_OWNER_SHARED")} chevron={false} />
            {canEdit && <SettingsRow icon={Tag} label={lang("UI_BANK_SET_NAME")} value={account.name?.trim() || lang("UI_BANK_SET_NAME_PLACEHOLDER")} onPress={() => setEditingName((v) => !v)} />}
            <AnimatePresence initial={false}>
              {canEdit && editingName && (
                <motion.div key="name-editor" {...anim.bankExpand} className="overflow-hidden">
                  <div className="flex gap-[calc(var(--u)*8)] pb-[calc(var(--u)*12)]">
                    <PillField icon={Tag} className="flex-1">
                      <input
                        autoFocus
                        value={name}
                        onChange={(e) => setName(e.target.value.slice(0, 20))}
                        placeholder={lang("UI_BANK_SET_NAME_PLACEHOLDER")}
                        className="min-w-0 flex-1 bg-transparent text-[calc(var(--u)*15)] text-white outline-none placeholder:text-[rgba(255,255,255,0.4)]"
                      />
                    </PillField>
                    <GreenButton label={lang("UI_BANK_SAVE")} onPress={saveName} disabled={busy || name.trim().length < 3 || name.trim() === (account.name ?? "")} className="pr-[calc(var(--u)*16)] pl-[calc(var(--u)*44)]" />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
            <SettingsRow icon={Eye} label={lang("UI_BANK_SET_HIDE_BALANCE")} toggle={{ on: hidden, onChange: setHidden }} divider={false} />
          </SettingsCard>
        </SettingsGroup>
      </div>

      {canEdit && (
        <div>
          <SettingsGroup title={lang("UI_BANK_SET_CARD_COLOR")}>
            <SettingsCard className="py-[calc(var(--u)*12)]">
              <div className="flex items-center gap-[calc(var(--u)*12)] pb-[calc(var(--u)*10)]">
                <span className="flex size-[calc(var(--u)*34)] shrink-0 items-center justify-center rounded-full" style={{ background: "rgba(255,255,255,0.06)" }}>
                  <Palette className="size-[calc(var(--u)*17)] text-white" strokeWidth={2} />
                </span>
                <span className="text-[calc(var(--u)*15)] leading-none font-medium text-white">{lang("UI_BANK_SET_CARD_COLOR")}</span>
              </div>
              <CardColorSection account={account} bare />
            </SettingsCard>
          </SettingsGroup>
        </div>
      )}

      {canEdit && (
        <div>
          <SettingsGroup title={lang("UI_BANK_SHARED_TITLE")}>
            <SettingsCard className="py-[calc(var(--u)*12)]">
              <div className="flex items-center gap-[calc(var(--u)*12)] pb-[calc(var(--u)*10)]">
                <span className="flex size-[calc(var(--u)*34)] shrink-0 items-center justify-center rounded-full" style={{ background: "rgba(255,255,255,0.06)" }}>
                  <Users className="size-[calc(var(--u)*17)] text-white" strokeWidth={2} />
                </span>
                <span className="flex min-w-0 flex-1 flex-col gap-[calc(var(--u)*4)]">
                  <span className="text-[calc(var(--u)*15)] leading-none font-medium text-white">{lang("UI_BANK_SHARED_TITLE")}</span>
                  <span className="text-[calc(var(--u)*12)] leading-none" style={{ color: BANK.text50 }}>
                    {users.length > 0 ? lang("UI_BANK_SET_SHARED_COUNT", users.length) : lang("UI_BANK_SET_SHARED_NONE")}
                  </span>
                </span>
              </div>
              <SharedUsersSection account={account} bare />
            </SettingsCard>
          </SettingsGroup>
        </div>
      )}

      <div>
        <SettingsGroup title={lang("UI_BANK_SET_MANAGE")}>
          <SettingsCard>
            <SettingsRow icon={CreditCard} tone="green" label={lang("UI_BANK_SET_NEW_ACCOUNT")} value={`${accountCount}/3`} onPress={createAccount} disabled={busy} divider={account.type === "player_shared"} />
            {isOwner && account.type === "player_shared" && <SettingsRow icon={Trash2} tone="red" label={lang("UI_BANK_SET_DELETE")} danger onPress={() => setConfirm("delete")} disabled={busy} divider={false} />}
            {!isOwner && account.type === "player_shared" && <SettingsRow icon={LogOut} tone="red" label={lang("UI_BANK_SET_LEAVE")} danger onPress={() => setConfirm("leave")} disabled={busy} divider={false} />}
          </SettingsCard>
        </SettingsGroup>
      </div>

      <Dialog
        theme="bank"
        open={confirm !== null}
        title={lang(confirm === "delete" ? "UI_BANK_SET_DELETE_TITLE" : "UI_BANK_SET_LEAVE_TITLE")}
        message={lang(confirm === "delete" ? "UI_BANK_SET_DELETE_DESC" : "UI_BANK_SET_LEAVE_DESC")}
        onClose={() => setConfirm(null)}
        actions={[
          { label: lang("UI_CANCEL"), onPress: () => setConfirm(null) },
          {
            label: lang(confirm === "delete" ? "UI_BANK_SET_DELETE" : "UI_BANK_SET_LEAVE"),
            danger: true,
            bold: true,
            onPress: () => {
              const action = confirm;
              setConfirm(null);
              if (action === "delete") void run(() => bankApi.deleteAccount(account.iban));
              if (action === "leave") void run(() => bankApi.leaveAccount(account.iban));
            },
          },
        ]}
      />
    </div>
  );
}
