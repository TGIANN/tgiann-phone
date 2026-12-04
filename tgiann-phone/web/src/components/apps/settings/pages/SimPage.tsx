import { maskEmail, useStreamerHides } from "@/lib/streamer";
import { useCallback, useEffect, useState } from "react";
import { fetchNui } from "@/lib/nui";
import { Signal } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { setPhoneNumber, setSimState } from "@/store/phoneSlice";
import { invalidateContacts } from "@/store/contactsSlice";
import { invalidateChat } from "@/store/chatSlice";
import { usePhoneFormat } from "@/lib/usePhoneFormat";
import { useLang } from "@/hooks/useLang";
import { useSettingsTheme } from "@/components/apps/settings/theme";
import { Card, InfoRow, Row, Section } from "@/components/apps/settings/parts";
import Dialog from "@/components/Dialog";
import type { SimActionResult, SimItem, SimListResult } from "@/types/phone";
import { MOCK_SIM_INSERT, MOCK_SIM_LIST, MOCK_SIM_REMOVE } from "@/dev/mockNui";

export default function SimPage() {
  const formatPhoneNumber = usePhoneFormat();
  const dispatch = useAppDispatch();
  const lang = useLang();
  const t = useSettingsTheme();
  const phoneNumber = useAppSelector((s) => s.phone.phoneNumber);
  const rawEmail = useAppSelector((s) => s.phone.accountEmail);
  const hideEmail = useStreamerHides("emails");
  const email = rawEmail && hideEmail ? maskEmail(rawEmail) : rawEmail;
  const simOperator = useAppSelector((s) => s.phone.simOperator);
  const simEnabled = useAppSelector((s) => s.phone.simEnabled);
  const sim = useAppSelector((s) => s.phone.sim);
  const simDisabled = sim?.disabled === true;
  const [sims, setSims] = useState<SimItem[]>([]);
  const [busy, setBusy] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // A disabled (replaced) SIM still sits in the phone: shown, removable, no service
  const inserted = simEnabled && (!!phoneNumber || simDisabled);

  const refreshSims = useCallback(() => {
    fetchNui<SimListResult>("simList", {}, { mockData: MOCK_SIM_LIST, mockDelay: 200 })
      .then((res) => setSims(res?.ok ? (res.sims ?? []) : []))
      .catch(() => setSims([]));
  }, []);

  useEffect(() => {
    if (simEnabled && !inserted) refreshSims();
  }, [simEnabled, inserted, refreshSims]);

  const insertSim = async (slot: number) => {
    if (busy) return;
    setBusy(true);
    try {
      const res = await fetchNui<SimActionResult>("simInsert", { slot }, { mockData: MOCK_SIM_INSERT, mockDelay: 300 });
      if (res?.ok && res.number) {
        dispatch(setSimState(res.sim ?? { number: res.number, disabled: false }));
        dispatch(setPhoneNumber(res.sim?.disabled ? null : res.number));
        dispatch(invalidateContacts());
        dispatch(invalidateChat());
      } else {
        setError(lang(res?.error ?? "UI_SIM_INSERT_FAILED"));
        refreshSims();
      }
    } finally {
      setBusy(false);
    }
  };

  const removeSim = async () => {
    setConfirmRemove(false);
    if (busy) return;
    setBusy(true);
    try {
      const res = await fetchNui<SimActionResult>("simRemove", {}, { mockData: MOCK_SIM_REMOVE, mockDelay: 300 });
      if (res?.ok) {
        dispatch(setPhoneNumber(null));
        dispatch(setSimState(null));
        dispatch(invalidateContacts());
        dispatch(invalidateChat());
      } else {
        setError(lang(res?.error ?? "UI_SIM_REMOVE_FAILED"));
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-[calc(var(--u)*16)] px-[calc(var(--u)*16)] pb-[calc(var(--u)*30)]">
      {(!simEnabled || inserted) && (
        <Card>
          <InfoRow label={lang("UI_SET_INFO_SIM")} value={simOperator} />
          <InfoRow
            label={lang("UI_SET_INFO_NUMBER")}
            value={simDisabled && sim ? `${formatPhoneNumber(sim.number)} · ${lang("UI_SIM_DISABLED_BADGE")}` : phoneNumber ? formatPhoneNumber(phoneNumber) : "-"}
            copy={(simDisabled && sim ? sim.number : phoneNumber) || undefined}
          />
          <InfoRow label={lang("UI_SET_INFO_EMAIL")} value={email ?? "-"} copy={email || undefined} divider={false} />
        </Card>
      )}

      {simDisabled && (
        <Card className="flex items-start gap-[calc(var(--u)*10)] p-[calc(var(--u)*14)]">
          <span className="mt-[calc(var(--u)*1)] size-[calc(var(--u)*8)] shrink-0 rounded-full bg-[#ff453a]" />
          <div>
            <p className="text-[calc(var(--u)*14)] leading-[calc(var(--u)*18)] font-semibold text-[#ff453a]">{lang("UI_SIM_DISABLED")}</p>
            <p className="mt-[calc(var(--u)*2)] text-[calc(var(--u)*12)] leading-[calc(var(--u)*16)]" style={{ color: t.muted }}>
              {lang("UI_SIM_DISABLED_DESC")}
            </p>
          </div>
        </Card>
      )}

      {inserted && (
        <Card>
          <Row label={lang("UI_SIM_REMOVE")} danger chevron={false} divider={false} onPress={() => setConfirmRemove(true)} />
        </Card>
      )}

      {simEnabled && !inserted && (
        <>
          <Card className="flex flex-col items-center gap-[calc(var(--u)*8)] py-[calc(var(--u)*24)]">
            <span className="flex size-[calc(var(--u)*44)] items-center justify-center rounded-full" style={{ background: t.chipBg }}>
              <Signal className="w-[calc(var(--u)*20)]" style={{ color: t.chipIcon }} />
            </span>
            <p className="text-[calc(var(--u)*15)] font-semibold" style={{ color: t.text }}>
              {lang("UI_SIM_NONE_INSERTED")}
            </p>
            <p className="px-[calc(var(--u)*16)] text-center text-[calc(var(--u)*12)] leading-[calc(var(--u)*16)]" style={{ color: t.muted }}>
              {lang("UI_SIM_NONE_INSERTED_DESC")}
            </p>
          </Card>
          <Section title={lang("UI_SIM_AVAILABLE")}>
            <Card>
              {sims.length === 0 ? (
                <p className="py-[calc(var(--u)*16)] text-center text-[calc(var(--u)*13)]" style={{ color: t.muted }}>
                  {lang("UI_SIM_NO_ITEMS")}
                </p>
              ) : (
                sims.map((sim, i) => (
                  <Row
                    key={sim.slot}
                    label={sim.number ? formatPhoneNumber(sim.number) : lang("UI_SIM_EMPTY_ITEM")}
                    description={sim.number ? (sim.disabled ? lang("UI_SIM_DISABLED_ITEM") : undefined) : lang("UI_SIM_EMPTY_ITEM_DESC")}
                    value={lang("UI_SIM_INSERT")}
                    divider={i < sims.length - 1}
                    onPress={() => insertSim(sim.slot)}
                  />
                ))
              )}
            </Card>
          </Section>
        </>
      )}

      <Dialog
        open={confirmRemove}
        title={lang("UI_SIM_REMOVE_CONFIRM_TITLE")}
        message={lang("UI_SIM_REMOVE_CONFIRM_DESC")}
        onClose={() => setConfirmRemove(false)}
        actions={[
          { label: lang("UI_CANCEL"), onPress: () => setConfirmRemove(false) },
          { label: lang("UI_SIM_REMOVE_CONFIRM_ACTION"), onPress: removeSim, danger: true, bold: true },
        ]}
      />
      <Dialog
        open={error !== null}
        title={lang("UI_SIM_ERROR_TITLE")}
        message={error ?? ""}
        onClose={() => setError(null)}
        actions={[{ label: lang("UI_OK"), onPress: () => setError(null), bold: true }]}
      />
    </div>
  );
}
