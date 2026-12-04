import { useState, type UIEvent } from "react";
import { CalendarDays, Layers, NotebookPen, PenLine } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { setDraftTerms } from "@/store/billingSlice";
import { useLang } from "@/hooks/useLang";
import { SettingsCard, SettingsGroup, SettingsRow } from "@/components/apps/bank/settingsParts";
import { WIZARD_FOOTER_H, WIZARD_HEADER_H } from "@/components/apps/billing/create/wizard";
import PhotoAttach from "@/components/apps/billing/create/PhotoAttach";
import DueSheet from "@/components/apps/billing/create/details/DueSheet";
import InstallmentsSheet from "@/components/apps/billing/create/details/InstallmentsSheet";
import NoteSheet from "@/components/apps/billing/create/details/NoteSheet";

type DetailsSheet = "due" | "installments" | "note";

/** Step 3: terms and extras as settings rows; every value is edited in its own sheet. */
export default function DetailsStep({ onScroll }: { onScroll?: (e: UIEvent) => void }) {
  const dispatch = useAppDispatch();
  const lang = useLang();
  const limits = useAppSelector((s) => s.billing.limits);
  const terms = useAppSelector((s) => s.billing.draft.terms);
  const note = useAppSelector((s) => s.billing.draft.note);
  const [sheet, setSheet] = useState<DetailsSheet | null>(null);
  const close = () => setSheet(null);

  const showDue = (limits.maxDueDays ?? 0) > 0;
  const showInstallments = (limits.installmentsMax ?? 1) > 1;
  const showSignature = limits.signatures === true;

  const dueValue = terms.dueDays <= 0 ? lang("UI_BILLING_DUE_NONE") : lang(terms.dueDays === 1 ? "UI_BILLING_DUE_DAY" : "UI_BILLING_DUE_DAYS_SHORT", terms.dueDays);
  const installmentsValue = terms.installmentCount > 1 ? `${lang("UI_BILLING_INSTALLMENTS_COUNT", terms.installmentCount)}, ${lang("UI_BILLING_INSTALLMENTS_EVERY", terms.installmentDays)}` : lang("UI_BILLING_INSTALLMENTS_OFF");
  const noteValue = note.trim() || lang("UI_BILLING_NONE");

  return (
    <div onScroll={onScroll} className="ph-scroll absolute inset-0 overflow-y-auto px-[calc(var(--u)*16)]" style={{ paddingTop: `calc(var(--u) * ${WIZARD_HEADER_H})` }}>
      <div className="flex flex-col gap-[calc(var(--u)*24)]" style={{ paddingBottom: `calc(var(--u) * ${WIZARD_FOOTER_H + 16})` }}>
        {(showDue || showInstallments || showSignature) && (
          <SettingsGroup title={lang("UI_BILLING_TERMS")}>
            <SettingsCard>
              {showDue && <SettingsRow icon={CalendarDays} label={lang("UI_BILLING_DUE_AT")} value={dueValue} onPress={() => setSheet("due")} divider={showInstallments || showSignature} />}
              {showInstallments && <SettingsRow icon={Layers} label={lang("UI_BILLING_INSTALLMENTS")} value={installmentsValue} onPress={() => setSheet("installments")} divider={showSignature} />}
              {showSignature && (
                <SettingsRow
                  icon={PenLine}
                  label={lang("UI_BILLING_SIGNATURE_REQUIRE")}
                  description={lang("UI_BILLING_SIGNATURE_REQUIRE_HINT")}
                  toggle={{
                    on: terms.requireSignature,
                    onChange: (on) => dispatch(setDraftTerms({ requireSignature: on })),
                  }}
                  divider={false}
                />
              )}
            </SettingsCard>
          </SettingsGroup>
        )}

        <SettingsGroup title={lang("UI_BILLING_DETAILS_EXTRA")}>
          <SettingsCard>
            <SettingsRow icon={NotebookPen} label={lang("UI_BILLING_NOTE")} value={noteValue} onPress={() => setSheet("note")} />
            <PhotoAttach />
          </SettingsCard>
        </SettingsGroup>
      </div>

      <DueSheet open={sheet === "due"} onClose={close} />
      <InstallmentsSheet open={sheet === "installments"} onClose={close} />
      <NoteSheet open={sheet === "note"} onClose={close} />
    </div>
  );
}
