import { useState } from "react";
import { UserMinus } from "lucide-react";
import { useLang } from "@/hooks/useLang";
import { cn } from "@/lib/utils";
import { BankSection, GreenButton, TargetField } from "@/components/apps/bank/fields";
import { BANK } from "@/components/apps/bank/bankIcons";
import { bankApi } from "@/components/apps/bank/bankApi";
import { useBankToast, useSharedUsers } from "@/components/apps/bank/useBank";
import { useTargetField } from "@/components/apps/bank/useTargetField";
import type { BankAccount, BankPerm, BankSharedUser } from "@/types/bank";

const PERMS: { id: BankPerm; langKey: string }[] = [
  { id: "can_withdraw", langKey: "UI_BANK_PERM_WITHDRAW" },
  { id: "can_deposit", langKey: "UI_BANK_PERM_DEPOSIT" },
  { id: "can_transfer", langKey: "UI_BANK_PERM_TRANSFER" },
  { id: "can_ask", langKey: "UI_BANK_PERM_ASK" },
];

/** Owner tools: add a shared user by IBAN or number, toggle each permission, remove. */
export default function SharedUsersSection({ account, bare = false }: { account: BankAccount; bare?: boolean }) {
  const lang = useLang();
  const toast = useBankToast();
  const { users, loading } = useSharedUsers(account.iban);
  const target = useTargetField("sharedUser");
  const [busy, setBusy] = useState(false);

  const add = async () => {
    if (busy || !target.value.trim()) return;
    setBusy(true);
    try {
      if (toast(await bankApi.addSharedUser(account.iban, target.value.trim()))) target.setValue("");
    } finally {
      setBusy(false);
    }
  };

  const body = (
    <>
      <div className="flex flex-col gap-[calc(var(--u)*10)]">
        <TargetField value={target.value} onChange={target.setValue} placeholder={lang("UI_BANK_TARGET_PLACEHOLDER")} onPick={target.pick} />
        <div className="flex justify-end">
          <GreenButton label={lang("UI_BANK_SHARED_ADD")} onPress={add} disabled={busy || !target.value.trim()} />
        </div>
      </div>
      <div className="flex flex-col gap-[calc(var(--u)*10)]">
        {!loading && users.length === 0 && (
          <p className="text-[calc(var(--u)*15)]" style={{ color: BANK.text50 }}>
            {lang("UI_BANK_SHARED_EMPTY")}
          </p>
        )}
        {users.map((user) => (
          <SharedUserCard key={user.citizenid} account={account} user={user} />
        ))}
      </div>
    </>
  );
  if (bare) return <div className="flex flex-col gap-[calc(var(--u)*10)]">{body}</div>;
  return (
    <BankSection title={lang("UI_BANK_SHARED_TITLE")} description={lang("UI_BANK_SHARED_DESC")}>
      {body}
    </BankSection>
  );
}

function SharedUserCard({ account, user }: { account: BankAccount; user: BankSharedUser }) {
  const lang = useLang();
  const toast = useBankToast();
  const [busy, setBusy] = useState(false);

  const setPerm = async (perm: BankPerm, value: boolean) => {
    if (busy) return;
    setBusy(true);
    try {
      const res = await bankApi.setPerm(account.iban, user.citizenid, perm, value);
      if (!res?.ok) toast(res);
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (busy) return;
    setBusy(true);
    try {
      toast(await bankApi.removeSharedUser(account.iban, user.citizenid));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-[calc(var(--u)*10)] rounded-[calc(var(--u)*12)] p-[calc(var(--u)*12)]" style={{ background: "rgba(255,255,255,0.04)" }}>
      <div className="flex items-center gap-[calc(var(--u)*8)]">
        <p className="truncate text-[calc(var(--u)*15)] leading-[1.3] font-semibold text-white">{user.name}</p>
        <button type="button" onClick={remove} disabled={busy} className="ml-auto flex size-[calc(var(--u)*28)] cursor-pointer items-center justify-center rounded-full bg-[#2c2c2c] text-[#e52323] transition duration-150 hover:bg-[#363636] active:scale-92 disabled:opacity-50">
          <UserMinus className="size-[calc(var(--u)*14)]" strokeWidth={2.2} />
        </button>
      </div>
      <div className="flex flex-wrap gap-[calc(var(--u)*6)]">
        {PERMS.map((perm) => {
          const on = user.perm?.[perm.id] === true;
          return (
            <button
              key={perm.id}
              type="button"
              onClick={() => setPerm(perm.id, !on)}
              disabled={busy}
              className={cn(
                "h-[calc(var(--u)*28)] cursor-pointer rounded-full px-[calc(var(--u)*12)] text-[calc(var(--u)*12)] leading-none font-medium transition duration-150 active:scale-96 disabled:opacity-60",
                on ? "bg-[#36ff9f] text-[#262626]" : "bg-[#2c2c2c] text-white hover:bg-[#363636]"
              )}
            >
              {lang(perm.langKey)}
            </button>
          );
        })}
      </div>
    </div>
  );
}
