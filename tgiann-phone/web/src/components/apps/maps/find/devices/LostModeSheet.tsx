import { useState } from "react";
import { Lock } from "lucide-react";
import type { PhoneDevice } from "@/types/maps";
import { useAppSelector, usePhoneNumberCheck } from "@/app/hooks";

import { useLang } from "@/hooks/useLang";
import Sheet from "@/components/Sheet";
import { mapsDeviceLostMode } from "@/components/apps/maps/mapsApi";
import { useFindTheme } from "@/components/apps/maps/find/findTheme";
import { PillButton } from "@/components/apps/maps/find/buttons";

const MAX_NUMBER = 15;

interface LostModeSheetProps {
  device: PhoneDevice | null;
  onClose: () => void;
  onDone: (deviceId: string, lostMode: PhoneDevice["lostMode"]) => void;
  onError: (key: string) => void;
}

/** Mark a phone as lost: a message and an optional number shown on its lock screen. */
export default function LostModeSheet({ device, onClose, onDone, onError }: LostModeSheetProps) {
  const t = useFindTheme();
  return (
    <Sheet open={device !== null} onClose={onClose} background={t.sheet} className="px-[calc(var(--u)*18)] pt-[calc(var(--u)*22)] pb-[calc(var(--u)*30)]">
      {device && <Form key={device.deviceId} device={device} onDone={onDone} onError={onError} />}
    </Sheet>
  );
}

function Form({ device, onDone, onError }: { device: PhoneDevice; onDone: LostModeSheetProps["onDone"]; onError: LostModeSheetProps["onError"] }) {
  const t = useFindTheme();
  const lang = useLang();
  const myNumber = useAppSelector((s) => s.phone.phoneNumber);
  const isNumber = usePhoneNumberCheck();
  const messageMax = useAppSelector((s) => s.maps.lostModeMessageMax);
  const enabled = device.lostMode != null;
  const [message, setMessage] = useState(device.lostMode?.message ?? lang("UI_MAPS_LOST_DEFAULT_MSG"));
  const [number, setNumber] = useState(device.lostMode?.number ?? myNumber ?? "");
  const [busy, setBusy] = useState(false);
  const digits = number.replace(/\D/g, "");
  const valid = message.trim().length > 0 && (digits.length === 0 || isNumber(digits));

  const submit = async (on: boolean) => {
    if (busy || (on && !valid)) return;
    setBusy(true);
    const payload = on ? { deviceId: device.deviceId, enabled: true, message: message.trim().slice(0, messageMax), number: digits || undefined } : { deviceId: device.deviceId, enabled: false };
    const res = await mapsDeviceLostMode(payload).catch(() => undefined);
    setBusy(false);
    if (!res?.ok) return onError(res?.error ?? "UI_MAPS_ERR_FAILED");
    onDone(device.deviceId, on ? { message: payload.message ?? "", number: payload.number } : null);
  };

  const field = "w-full rounded-[calc(var(--u)*14)] px-[calc(var(--u)*14)] text-[calc(var(--u)*15)] outline-none transition duration-150 placeholder:opacity-50";

  return (
    <div className="flex flex-col">
      <div className="flex flex-col items-center text-center">
        <span className="flex size-[calc(var(--u)*56)] items-center justify-center rounded-full" style={{ background: "rgba(255,69,58,0.14)", color: t.danger }}>
          <Lock className="w-[calc(var(--u)*26)]" strokeWidth={2.1} />
        </span>
        <p className="mt-[calc(var(--u)*12)] text-[calc(var(--u)*19)] leading-[calc(var(--u)*24)] font-semibold" style={{ color: t.text }}>
          {lang("UI_MAPS_LOST_MODE")}
        </p>
        <p className="mt-[calc(var(--u)*6)] max-w-[calc(var(--u)*310)] text-[calc(var(--u)*14)] leading-[calc(var(--u)*19)]" style={{ color: t.muted }}>
          {lang("UI_MAPS_LOST_DESC", device.label)}
        </p>
      </div>

      <label className="mt-[calc(var(--u)*18)] mb-[calc(var(--u)*6)] flex justify-between px-[calc(var(--u)*4)] text-[calc(var(--u)*13)] font-semibold" style={{ color: t.muted }}>
        <span>{lang("UI_MAPS_LOST_MESSAGE")}</span>
        <span className="font-normal tabular-nums">
          {message.length}/{messageMax}
        </span>
      </label>
      <textarea
        value={message}
        maxLength={messageMax}
        rows={3}
        onChange={(e) => setMessage(e.target.value.replace(/\n/g, " "))}
        className={`${field} resize-none py-[calc(var(--u)*10)] leading-[calc(var(--u)*20)]`}
        style={{ background: t.card, color: t.text }}
      />
      <label className="mt-[calc(var(--u)*12)] mb-[calc(var(--u)*6)] px-[calc(var(--u)*4)] text-[calc(var(--u)*13)] font-semibold" style={{ color: t.muted }}>
        {lang("UI_MAPS_LOST_NUMBER")}
      </label>
      <input
        value={number}
        inputMode="numeric"
        maxLength={MAX_NUMBER}
        placeholder={lang("UI_MAPS_LOST_NUMBER_HINT")}
        onChange={(e) => setNumber(e.target.value.replace(/[^\d\s()+-]/g, ""))}
        className={`${field} h-[calc(var(--u)*44)] tabular-nums`}
        style={{ background: t.card, color: t.text }}
      />

      <PillButton onClick={() => void submit(true)} disabled={busy || !valid} className="mt-[calc(var(--u)*20)]">
        {lang(enabled ? "UI_MAPS_LOST_UPDATE" : "UI_MAPS_LOST_TURN_ON")}
      </PillButton>
      {enabled && (
        <PillButton variant="danger" onClick={() => void submit(false)} disabled={busy} className="mt-[calc(var(--u)*8)]">
          {lang("UI_MAPS_LOST_TURN_OFF")}
        </PillButton>
      )}
    </div>
  );
}
