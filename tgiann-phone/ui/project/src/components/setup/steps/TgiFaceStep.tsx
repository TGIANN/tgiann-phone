import { useState } from "react";
import { fetchNui } from "@/lib/nui";
import { useAppDispatch } from "@/app/hooks";
import { setTgiFaces } from "@/store/settingsSlice";
import { useLang } from "@/hooks/useLang";
import { MOCK_TGIFACE_ENROLL } from "@/dev/mockNui";
import type { TgiFaceCallbackResult } from "@/types/phone";
import TgiFaceEnroll from "@/components/TgiFaceEnroll";
import { useSettingsTheme } from "@/components/apps/settings/theme";
import { usePageNav } from "@/components/setup/stepContext";
import SetupPage from "@/components/setup/SetupPage";

type Phase = "idle" | "scanning" | "saving" | "done";

export default function TgiFaceStep() {
  const dispatch = useAppDispatch();
  const t = useSettingsTheme();
  const lang = useLang();
  const { next } = usePageNav();
  const [phase, setPhase] = useState<Phase>("idle");
  const [failed, setFailed] = useState(false);

  const onScanned = () => {
    setPhase("saving");
    fetchNui<TgiFaceCallbackResult>("tgiFaceEnroll", {}, { mockData: MOCK_TGIFACE_ENROLL, mockDelay: 300 })
      .then((res) => {
        if (!res?.ok) throw new Error();
        if (res.tgiFaces) dispatch(setTgiFaces(res.tgiFaces));
        setPhase("done");
      })
      .catch(() => {
        setFailed(true);
        setPhase("idle");
      });
  };

  const start = () => {
    setFailed(false);
    setPhase("scanning");
  };

  const done = phase === "done";

  return (
    <SetupPage
      title={lang("UI_TGIFACE_ENROLL_TITLE")}
      subtitle={done ? lang("UI_TGIFACE_READY") : lang("UI_SETUP_TGIFACE_SUB")}
      note={failed ? <span style={{ color: "#ff453a" }}>{lang("UI_SETUP_TGIFACE_FAILED")}</span> : undefined}
      primary={done ? { label: lang("UI_SETUP_CONTINUE"), onPress: next } : { label: lang("UI_TGIFACE_SCAN"), onPress: start, busy: phase === "scanning" || phase === "saving" }}
      secondary={done ? undefined : { label: lang("UI_SETUP_TGIFACE_LATER"), onPress: next }}
    >
      <div className="flex justify-center pt-[calc(var(--u)*20)]" style={{ color: t.text }}>
        <TgiFaceEnroll scanning={phase !== "idle"} onComplete={onScanned} color={t.divider} />
      </div>
    </SetupPage>
  );
}
