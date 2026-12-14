import { useState } from "react";
import { LayoutGrid, RotateCcw, Trash2 } from "lucide-react";
import type { UnknownAction } from "@reduxjs/toolkit";
import store from "@/app/store";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { useLang } from "@/hooks/useLang";
import { fetchNui } from "@/lib/nui";
import { DOCK_APPS } from "@/lib/apps";
import {
  applyPhoneState,
  clearAccountActions,
  dispatchBatched,
} from "@/lib/phoneState";
import {
  resetSettingsState,
  setAppOrder,
  setDockApps,
  setHiddenApps,
  setHiddenWidgets,
  setHomeLayout,
} from "@/store/settingsSlice";
import { resumeSetup } from "@/store/setupSlice";
import { popSettingsPage } from "@/store/settingsAppSlice";
import type { PhoneStatePayload } from "@/types/phone";
import { useSettingsTheme } from "@/components/apps/settings/theme";
import { Card, Row } from "@/components/apps/settings/parts";
import PinVerify from "@/components/apps/settings/PinVerify";
import Dialog from "@/components/Dialog";

type ResetKind = "settings" | "home" | "erase";

interface ResetResult {
  ok: boolean;
  error?: string;
  state?: PhoneStatePayload;
}

const LABEL: Record<ResetKind, string> = {
  settings: "UI_RESET_SETTINGS",
  home: "UI_RESET_HOME",
  erase: "UI_RESET_ERASE",
};

const homeDefaults = (): UnknownAction[] => [
  setHomeLayout([]),
  setAppOrder([]),
  setHiddenApps([]),
  setHiddenWidgets([]),
  setDockApps(DOCK_APPS),
];

/** Settings > General > Reset: all settings, home screen layout, or erase everything and run setup again. */
export default function ResetPage() {
  const dispatch = useAppDispatch();
  const lang = useLang();
  const t = useSettingsTheme();
  const hasPin = useAppSelector((s) => s.phone.pin !== null);
  const [confirm, setConfirm] = useState<ResetKind | null>(null);
  const [verify, setVerify] = useState<ResetKind | null>(null);
  const [error, setError] = useState<string | null>(null);

  const apply = (kind: ResetKind, res: ResetResult) => {
    if (kind === "home") {
      dispatchBatched(dispatch, homeDefaults());
    } else {
      dispatchBatched(
        dispatch,
        kind === "erase"
          ? [...clearAccountActions(), resetSettingsState()]
          : [resetSettingsState()],
      );
      if (res.state) applyPhoneState(dispatch, store.getState(), res.state);
      if (kind === "erase" && !res.state) dispatch(resumeSetup());
    }
    if (kind !== "erase") dispatch(popSettingsPage());
  };

  const run = (kind: ResetKind, pin?: string) => {
    setVerify(null);
    fetchNui<ResetResult>(
      "resetPhone",
      { kind, pin },
      { mockData: { ok: true }, mockDelay: 300 },
    )
      .then((res) => {
        if (!res?.ok)
          return setError(lang(res?.error ?? "UI_RESET_FAILED_DESC"));
        apply(kind, res);
      })
      .catch(() => setError(lang("UI_RESET_FAILED_DESC")));
  };

  const onConfirm = (kind: ResetKind) => {
    setConfirm(null);
    if (hasPin) setVerify(kind);
    else run(kind);
  };

  if (verify) {
    return (
      <PinVerify
        message={lang("UI_RESET_ENTER_PIN")}
        onSuccess={(pin) => run(verify, pin)}
        onCancel={() => setVerify(null)}
      />
    );
  }

  return (
    <div className="flex flex-col gap-[calc(var(--u)*16)] px-[calc(var(--u)*16)] pb-[calc(var(--u)*30)]">
      <Card>
        <Row
          icon={RotateCcw}
          iconBg="#8e8e93"
          label={lang("UI_RESET_SETTINGS")}
          description={lang("UI_RESET_SETTINGS_DESC")}
          onPress={() => setConfirm("settings")}
          chevron={false}
        />
        <Row
          icon={LayoutGrid}
          iconBg="#007aff"
          label={lang("UI_RESET_HOME")}
          description={lang("UI_RESET_HOME_DESC")}
          onPress={() => setConfirm("home")}
          chevron={false}
          divider={false}
        />
      </Card>
      <Card>
        <Row
          icon={Trash2}
          iconBg="#ff3b30"
          label={lang("UI_RESET_ERASE")}
          description={lang("UI_RESET_ERASE_DESC")}
          onPress={() => setConfirm("erase")}
          chevron={false}
          divider={false}
          danger
        />
      </Card>
      <p
        className="px-[calc(var(--u)*8)] text-[calc(var(--u)*13)] leading-[calc(var(--u)*18)]"
        style={{ color: t.muted }}
      >
        {lang("UI_RESET_FOOTER")}
      </p>

      <Dialog
        open={confirm !== null}
        title={confirm ? lang(LABEL[confirm]) : ""}
        message={confirm ? lang(`${LABEL[confirm]}_CONFIRM`) : ""}
        onClose={() => setConfirm(null)}
        actions={[
          { label: lang("UI_CANCEL"), onPress: () => setConfirm(null) },
          {
            label: lang("UI_RESET_ACTION"),
            onPress: () => confirm && onConfirm(confirm),
            danger: true,
            bold: true,
          },
        ]}
      />
      <Dialog
        open={error !== null}
        title={lang("UI_RESET_FAILED")}
        message={error ?? ""}
        onClose={() => setError(null)}
        actions={[
          { label: lang("UI_OK"), onPress: () => setError(null), bold: true },
        ]}
      />
    </div>
  );
}
