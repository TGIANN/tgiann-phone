import { useCallback, useEffect, useRef, useState } from "react";
import { Users } from "lucide-react";
import { useAppDispatch } from "@/app/hooks";
import { setBusinessScreen } from "@/store/billingSlice";
import { useLang } from "@/hooks/useLang";
import VirtualList from "@/components/VirtualList";
import BankScreen, { SUB_SCREEN_TOP } from "@/components/apps/bank/BankScreen";
import { BANK_EMPTY } from "@/components/apps/bank/bankIcons";
import CommissionCard from "@/components/apps/billing/business/CommissionCard";
import MemberCard from "@/components/apps/billing/business/MemberCard";
import { useBusinessSave, useSelectedBusiness } from "@/components/apps/billing/business/useBusiness";
import type { BillingBusiness, BillingMember, BillingRoleEntry } from "@/types/billing";
import EmptyState from "@/components/common/EmptyState";

const SAVE_DELAY = 600;

type Row = { kind: "commission" } | { kind: "member"; member: BillingMember } | { kind: "empty" };

/** Saves the last value SAVE_DELAY after the latest change; leaving the screen within the delay still saves it. */
function useDebouncedCommit<T>(commit: (value: T) => void) {
  const timer = useRef<number | null>(null);
  const latest = useRef<{ value: T } | null>(null);
  const commitRef = useRef(commit);
  useEffect(() => {
    commitRef.current = commit;
  }, [commit]);

  useEffect(
    () => () => {
      if (timer.current === null || !latest.current) return;
      window.clearTimeout(timer.current);
      timer.current = null;
      commitRef.current(latest.current.value);
    },
    []
  );

  return useCallback((value: T) => {
    latest.current = { value };
    if (timer.current !== null) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      timer.current = null;
      commitRef.current(value);
    }, SAVE_DELAY);
  }, []);
}

function Editor({ business }: { business: BillingBusiness }) {
  const dispatch = useAppDispatch();
  const lang = useLang();
  const save = useBusinessSave();
  const [roles, setRoles] = useState<Record<string, BillingRoleEntry>>(business.roles);
  const [commission, setCommission] = useState(business.commission);
  const rolesRef = useRef(roles);

  const commitRoles = useCallback((map: Record<string, BillingRoleEntry>) => void save(business, "roles", map, true), [business, save]);
  const commitCommission = useCallback((value: number) => void save(business, "commission", value, true), [business, save]);
  const saveRoles = useDebouncedCommit(commitRoles);
  const saveCommission = useDebouncedCommit(commitCommission);

  const changeRole = (key: string, entry: BillingRoleEntry) => {
    const next = { ...rolesRef.current, [key]: entry };
    rolesRef.current = next;
    setRoles(next);
    saveRoles(next);
  };
  const changeCommission = (value: number) => {
    setCommission(value);
    saveCommission(value);
  };

  const rows: Row[] = [{ kind: "commission" }, ...(business.members.length > 0 ? business.members.map((member): Row => ({ kind: "member", member })) : [{ kind: "empty" } as const])];

  const renderRow = (row: Row) => {
    if (row.kind === "commission") return <CommissionCard value={commission} shared={business.commissionShared} max={business.commissionMax} onChange={changeCommission} />;
    if (row.kind === "member") return <MemberCard business={business} businessRate={commission} member={row.member} entry={roles[row.member.key]} onChange={(entry) => changeRole(row.member.key, entry)} />;
    return (
      <EmptyState icon={Users} theme={BANK_EMPTY} size="md" desc={lang("UI_BILLING_BIZ_STAFF_EMPTY")} className="pt-[calc(var(--u)*40)]" />
    );
  };

  return (
    <BankScreen title={lang("UI_BILLING_BIZ_STAFF")} onBack={() => dispatch(setBusinessScreen(null))}>
      {(onScroll) => (
        <VirtualList<Row>
          items={rows}
          getItemKey={(row) => (row.kind === "member" ? `m:${row.member.key}` : row.kind)}
          estimateSize={280}
          paddingStart={SUB_SCREEN_TOP}
          paddingEnd={40}
          onScroll={onScroll}
          className="absolute inset-0 px-[calc(var(--u)*12)]"
          renderItem={renderRow}
        />
      )}
    </BankScreen>
  );
}

/** Business commission, then per grade (job) or per employee (business): may bill, sees every invoice, cancels any invoice, custom commission. Saves itself. */
export default function RolesScreen() {
  const business = useSelectedBusiness();
  if (!business) return null;
  return <Editor key={`${business.type}:${business.id}`} business={business} />;
}
