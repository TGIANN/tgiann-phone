import { CardSim, Phone } from "lucide-react";
import { useAppSelector } from "@/app/hooks";
import { useLang } from "@/hooks/useLang";
import { formatPhoneNumber } from "@/lib/format";
import { usePageNav } from "@/components/setup/stepContext";
import SetupPage from "@/components/setup/SetupPage";
import NumberCard from "@/components/setup/number/NumberCard";
import SimList from "@/components/setup/number/SimList";
import { useSimPicker } from "@/components/setup/number/useSimPicker";

const GREEN = "#34c759";

/** SIM mode off: the account number. SIM in the phone: its card. No SIM: pick one from the inventory. */
export default function NumberStep() {
  const lang = useLang();
  const { next } = usePageNav();
  const simEnabled = useAppSelector((s) => s.phone.simEnabled);
  const phoneNumber = useAppSelector((s) => s.phone.phoneNumber);
  const sim = useAppSelector((s) => s.phone.sim);
  const operator = useAppSelector((s) => s.phone.simOperator);
  const picking = simEnabled && sim === null;
  const picker = useSimPicker(picking);
  const cont = { label: lang("UI_SETUP_CONTINUE"), onPress: next };

  if (!simEnabled) {
    return (
      <SetupPage icon={Phone} iconBg={GREEN} title={lang("UI_SETUP_NUMBER")} subtitle={lang("UI_SETUP_NUMBER_SUB")} primary={cont}>
        <NumberCard caption={lang("UI_SETUP_NUMBER_LABEL")} number={phoneNumber ? formatPhoneNumber(phoneNumber) : "-"} />
      </SetupPage>
    );
  }

  if (sim) {
    return (
      <SetupPage icon={CardSim} iconBg={GREEN} title={lang("UI_SETUP_SIM_READY")} subtitle={lang("UI_SETUP_SIM_READY_SUB")} primary={cont} note={sim.disabled ? lang("UI_SIM_DISABLED_DESC") : undefined}>
        <NumberCard
          caption={operator}
          number={formatPhoneNumber(sim.number)}
          status={sim.disabled ? { label: lang("UI_SIM_DISABLED_SHORT"), color: "#ff453a" } : { label: lang("UI_SETUP_SIM_CONNECTED"), color: GREEN }}
        />
      </SetupPage>
    );
  }

  return (
    <SetupPage
      icon={CardSim}
      iconBg="#ff9f0a"
      title={lang("UI_SETUP_SIM_INSERT")}
      subtitle={lang("UI_SETUP_SIM_INSERT_SUB")}
      note={lang("UI_SETUP_SIM_SHOP_HINT")}
      secondary={{ label: lang("UI_SETUP_SIM_SKIP"), onPress: next }}
      fill
    >
      <SimList sims={picker.sims} busySlot={picker.busySlot} onInsert={picker.insert} />
      {picker.error && (
        <p role="alert" className="shrink-0 pt-[calc(var(--u)*10)] text-center text-[calc(var(--u)*13)] leading-[calc(var(--u)*18)]" style={{ color: "#ff453a" }}>
          {lang(picker.error)}
        </p>
      )}
    </SetupPage>
  );
}
