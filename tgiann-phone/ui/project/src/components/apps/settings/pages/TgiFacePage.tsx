import { useState } from "react";
import { fetchNui } from "@/lib/nui";
import { Plus, Trash2 } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { setTgiFaces, type TgiFaceEntry } from "@/store/settingsSlice";
import { useLang } from "@/hooks/useLang";
import { useSettingsTheme } from "@/components/apps/settings/theme";
import { Card } from "@/components/apps/settings/parts";
import { MOCK_TGIFACE_ENROLL, MOCK_TGIFACE_REMOVE } from "@/dev/mockNui";
import type { TgiFaceCallbackResult } from "@/types/phone";
import TgiFaceEnroll from "@/components/TgiFaceEnroll";
import PinVerify from "@/components/apps/settings/PinVerify";
import Avatar from "@/components/Avatar";
import { calendarLocale } from "@/components/apps/calendar/calendarFormat";

const MAX_TGI_FACES = 5;

type Mode = "list" | "scan" | "remove";

export default function TgiFacePage() {
  const dispatch = useAppDispatch();
  const t = useSettingsTheme();
  const lang = useLang();
  const tgiFaces = useAppSelector((s) => s.settings.tgiFaces);
  const [mode, setMode] = useState<Mode>("list");
  const [removeTarget, setRemoveTarget] = useState<TgiFaceEntry | null>(null);

  const onScanComplete = () => {
    fetchNui<TgiFaceCallbackResult>("tgiFaceEnroll", {}, { mockData: MOCK_TGIFACE_ENROLL, mockDelay: 200 })
      .then((res) => {
        if (res?.tgiFaces) dispatch(setTgiFaces(res.tgiFaces));
      })
      .catch(() => {});
    setTimeout(() => setMode("list"), 900);
  };

  const removeFace = (verifiedPin: string) => {
    fetchNui<TgiFaceCallbackResult>(
      "tgiFaceRemove",
      { id: removeTarget?.id, pin: verifiedPin },
      { mockData: MOCK_TGIFACE_REMOVE, mockDelay: 200 }
    )
      .then((res) => {
        if (res?.ok === false) return;
        if (res?.tgiFaces) dispatch(setTgiFaces(res.tgiFaces));
        else if (removeTarget) dispatch(setTgiFaces(tgiFaces.filter((f) => f.id !== removeTarget.id)));
      })
      .catch(() => {});
    setRemoveTarget(null);
    setMode("list");
  };

  if (mode === "scan") {
    return (
      <div className="flex flex-col items-center gap-[calc(var(--u)*36)] px-[calc(var(--u)*16)] pb-[calc(var(--u)*30)] pt-[calc(var(--u)*30)]">
        <p
          className="px-[calc(var(--u)*24)] text-center text-[calc(var(--u)*14)] leading-[calc(var(--u)*20)]"
          style={{ color: t.muted }}
        >
          {lang("UI_TGIFACE_ENROLL_SUB")}
        </p>
        <div style={{ color: t.text }}>
          <TgiFaceEnroll scanning onComplete={onScanComplete} color={t.divider} />
        </div>
      </div>
    );
  }

  if (mode === "remove") {
    return (
      <PinVerify
        message={lang("UI_TGIFACE_CONFIRM_PIN", removeTarget?.name ?? "")}
        onSuccess={removeFace}
        onCancel={() => {
          setRemoveTarget(null);
          setMode("list");
        }}
      />
    );
  }

  return (
    <div className="flex flex-col gap-[calc(var(--u)*16)] px-[calc(var(--u)*16)] pb-[calc(var(--u)*30)]">
      {tgiFaces.length > 0 && (
        <Card>
          {tgiFaces.map((face, i) => (
            <div key={face.id} className="relative">
              <div className="flex h-[calc(var(--u)*64)] items-center gap-[calc(var(--u)*12)]">
                <Avatar name={face.name} className="size-[calc(var(--u)*40)] text-[calc(var(--u)*17)]" />
                <div className="flex min-w-0 flex-1 flex-col">
                  <span
                    className="truncate text-[calc(var(--u)*15)] font-medium"
                    style={{ color: t.text }}
                  >
                    {face.name}
                  </span>
                  <span className="text-[calc(var(--u)*12)]" style={{ color: t.muted }}>
                    {new Date(face.addedAt).toLocaleDateString(calendarLocale())}
                  </span>
                </div>
                <button
                  onClick={() => {
                    setRemoveTarget(face);
                    setMode("remove");
                  }}
                  className="flex size-[calc(var(--u)*34)] cursor-pointer items-center justify-center rounded-full bg-[rgba(255,69,58,0.15)] transition duration-150 hover:bg-[rgba(255,69,58,0.25)] active:opacity-60"
                >
                  <Trash2 className="w-[calc(var(--u)*16)] text-[#ff453a]" strokeWidth={2} />
                </button>
              </div>
              {i < tgiFaces.length - 1 && (
                <div
                  className="absolute bottom-0 left-[calc(var(--u)*52)] right-0 h-px"
                  style={{ background: t.divider }}
                />
              )}
            </div>
          ))}
        </Card>
      )}
      <p
        className="px-[calc(var(--u)*8)] text-[calc(var(--u)*13)] leading-[calc(var(--u)*18)]"
        style={{ color: t.muted }}
      >
        {lang("UI_TGIFACE_LIST_DESC")}
      </p>
      <button
        onClick={() => setMode("scan")}
        disabled={tgiFaces.length >= MAX_TGI_FACES}
        className="flex w-full cursor-pointer items-center justify-center gap-[calc(var(--u)*8)] rounded-full bg-[#0089ff] py-[calc(var(--u)*14)] text-[calc(var(--u)*16)] font-semibold text-white transition duration-150 hover:opacity-90 active:scale-97 disabled:cursor-default disabled:opacity-50"
      >
        <Plus className="w-[calc(var(--u)*18)]" strokeWidth={2.5} />
        {lang("UI_TGIFACE_ADD")}
      </button>
    </div>
  );
}
