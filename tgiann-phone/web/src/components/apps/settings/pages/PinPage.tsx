import { useState } from "react";
import { fetchNui } from "@/lib/nui";
import { KeyRound, Lock, Trash2 } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { setPin } from "@/store/phoneSlice";
import { pushSettingsPage } from "@/store/settingsAppSlice";
import { useLang } from "@/hooks/useLang";
import { useSettingsTheme } from "@/components/apps/settings/theme";
import { Card, Row } from "@/components/apps/settings/parts";
import PinVerify from "@/components/apps/settings/PinVerify";

type Mode = "menu" | "verifyChange" | "verifyRemove";

export default function PinPage() {
  const dispatch = useAppDispatch();
  const t = useSettingsTheme();
  const lang = useLang();
  const pin = useAppSelector((s) => s.phone.pin);
  const [mode, setMode] = useState<Mode>("menu");

  if (mode !== "menu") {
    return (
      <PinVerify
        message={lang("UI_SET_PIN_VERIFY")}
        onSuccess={() => {
          if (mode === "verifyChange") {
            dispatch(pushSettingsPage("changePin"));
          } else {
            dispatch(setPin(null));
            fetchNui("updateSettings", { removePin: true }).catch(() => {});
          }
          setMode("menu");
        }}
        onCancel={() => setMode("menu")}
      />
    );
  }

  if (pin === null) {
    return (
      <div className="flex flex-col gap-[calc(var(--u)*16)] px-[calc(var(--u)*16)] pb-[calc(var(--u)*30)]">
        <p className="px-[calc(var(--u)*8)] text-[calc(var(--u)*13)] leading-[calc(var(--u)*18)]" style={{ color: t.muted }}>
          {lang("UI_SET_PIN_DESC")}
        </p>
        <Card>
          <Row
            icon={Lock}
            iconBg="#0089ff"
            label={lang("UI_SET_PIN_CREATE")}
            onPress={() => dispatch(pushSettingsPage("changePin"))}
            divider={false}
          />
        </Card>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-[calc(var(--u)*16)] px-[calc(var(--u)*16)] pb-[calc(var(--u)*30)]">
      <Card>
        <div className="flex h-[calc(var(--u)*76)] items-center justify-between">
          <span className="flex items-center gap-[calc(var(--u)*10)]">
            <span className="flex size-[calc(var(--u)*44)] items-center justify-center rounded-full" style={{ background: t.chipBg }}>
              <Lock className="w-[calc(var(--u)*20)]" strokeWidth={2} style={{ color: t.chipIcon }} />
            </span>
            <span className="text-[calc(var(--u)*20)] font-semibold tracking-[calc(var(--u)*3)]" style={{ color: t.text }}>
              ****
            </span>
          </span>
          <span className="text-[calc(var(--u)*14)] font-medium" style={{ color: t.muted }}>
            {lang("UI_SET_PIN_SYMBOLS")}
          </span>
        </div>
      </Card>
      <Card>
        <Row
          icon={KeyRound}
          iconBg="#0089ff"
          label={lang("UI_SET_PIN_CHANGE")}
          onPress={() => setMode("verifyChange")}
        />
        <Row
          icon={Trash2}
          iconBg="#ff453a"
          label={lang("UI_SET_PIN_REMOVE")}
          onPress={() => setMode("verifyRemove")}
          danger
          divider={false}
        />
      </Card>
      <p className="px-[calc(var(--u)*8)] text-[calc(var(--u)*13)] leading-[calc(var(--u)*18)]" style={{ color: t.muted }}>
        {lang("UI_SET_PIN_REMOVE_HINT")}
      </p>
    </div>
  );
}
