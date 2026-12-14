import { useState, type UIEvent } from "react";
import { AnimatePresence, motion } from "motion/react";
import { RotateCw, Search } from "lucide-react";
import { useDebouncedValue } from "@tanstack/react-pacer/debouncer";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { setDraftRecipient } from "@/store/billingSlice";
import { useAnim } from "@/lib/anim";
import { useLang } from "@/hooks/useLang";
import Tooltip from "@/components/Tooltip";
import { PillAction, PillField } from "@/components/apps/bank/fields";
import { SettingsGroup } from "@/components/apps/bank/settingsParts";
import Segmented from "@/components/apps/billing/Segmented";
import SenderPicker from "@/components/apps/billing/create/SenderPicker";
import RecipientChip from "@/components/apps/billing/create/recipient/RecipientChip";
import RecipientList from "@/components/apps/billing/create/recipient/RecipientList";
import { useNearby } from "@/components/apps/billing/create/recipient/useNearby";
import { useRecipientRows, type RecipientSource } from "@/components/apps/billing/create/recipient/useRecipientRows";
import { WIZARD_FOOTER_H, WIZARD_HEADER_H } from "@/components/apps/billing/create/wizard";

/** Step 1: who sends (when there is a choice) and who pays, picked from contacts, nearby players or a typed number. */
export default function RecipientStep({ onScroll }: { onScroll?: (e: UIEvent<HTMLElement>) => void }) {
  const dispatch = useAppDispatch();
  const anim = useAnim();
  const lang = useLang();
  const multiSender = useAppSelector((s) => s.billing.senders.length > 1);
  const recipient = useAppSelector((s) => s.billing.draft.recipient);
  const [source, setSource] = useState<RecipientSource>("contacts");
  const [search, setSearch] = useState("");
  const [query] = useDebouncedValue(search, { wait: 200 });
  const nearby = useNearby(source === "nearby");
  const rows = useRecipientRows(source, query, nearby.players);

  const emptyText = source === "nearby" ? lang("UI_BILLING_NEARBY_EMPTY") : lang(query.trim() ? "UI_BANK_CONTACTS_NO_MATCH" : "UI_BANK_CONTACTS_EMPTY");

  return (
    <div className="absolute inset-0 flex flex-col">
      <div className="flex shrink-0 flex-col px-[calc(var(--u)*12)]" style={{ paddingTop: `calc(var(--u) * ${WIZARD_HEADER_H})` }}>
        {multiSender && (
          <div className="pb-[calc(var(--u)*16)]">
            <SettingsGroup title={lang("UI_BILLING_SEND_AS")}>
              <SenderPicker />
            </SettingsGroup>
          </div>
        )}
        <AnimatePresence initial={false}>
          {recipient && (
            <motion.div key="chip" {...anim.bankExpand} className="overflow-hidden">
              <div className="pb-[calc(var(--u)*12)]">
                <RecipientChip recipient={recipient} onClear={() => dispatch(setDraftRecipient(null))} />
              </div>
            </motion.div>
          )}
        </AnimatePresence>
        <Segmented<RecipientSource>
          value={source}
          onChange={setSource}
          options={[
            { value: "contacts", label: lang("UI_BILLING_CONTACTS") },
            { value: "nearby", label: lang("UI_BILLING_NEARBY") },
          ]}
        />
        <PillField
          icon={Search}
          className="mt-[calc(var(--u)*10)]"
          trailing={
            source === "nearby" && (
              <Tooltip label={lang("UI_BILLING_NEARBY_REFRESH")} side="left">
                <PillAction onPress={nearby.refresh}>
                  <RotateCw className="size-[calc(var(--u)*16)]" strokeWidth={2.2} />
                </PillAction>
              </Tooltip>
            )
          }
        >
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder={lang("UI_BILLING_RECIPIENT_SEARCH")} spellCheck={false} className="min-w-0 flex-1 bg-transparent text-[calc(var(--u)*15)] text-white outline-none placeholder:text-[rgba(255,255,255,0.4)]" />
        </PillField>
      </div>
      <RecipientList
        key={source}
        rows={rows}
        selected={recipient}
        loading={source === "nearby" && nearby.players === null}
        source={source}
        emptyText={emptyText}
        paddingEnd={WIZARD_FOOTER_H + 16}
        onPick={(next) => dispatch(setDraftRecipient(next))}
        onScroll={onScroll}
      />
    </div>
  );
}
