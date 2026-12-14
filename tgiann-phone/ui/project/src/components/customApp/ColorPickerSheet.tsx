import { useState } from "react";
import { HexColorPicker } from "react-colorful";
import Sheet from "@/components/Sheet";
import { useAppTheme } from "@/components/appTheme";
import { useLang } from "@/hooks/useLang";
import { closeSheet, type HostSheet } from "@/components/customApp/hostStore";

type ColorRequest = Extract<HostSheet, { kind: "color" }>;

/** components.setColorPicker / colorPicker(): hex picker sheet; the final color goes back when it closes. */
export default function ColorPickerSheet({
  request,
}: {
  request: ColorRequest | null;
}) {
  const lang = useLang();
  const t = useAppTheme();
  const [color, setColor] = useState("#ffffff");
  const [shownFor, setShownFor] = useState<ColorRequest | null>(null);
  if (request && request !== shownFor) {
    setShownFor(request);
    setColor(
      /^#[0-9a-f]{3,8}$/i.test(request.initial) ? request.initial : "#ffffff",
    );
  }

  const close = () => {
    if (!request) return;
    closeSheet(request);
    request.onClose();
  };

  return (
    <Sheet
      open={request !== null}
      onClose={close}
      title={lang("UI_CUSTOMAPP_PICK_COLOR")}
    >
      <div className="flex flex-col gap-[calc(var(--u)*14)] px-[calc(var(--u)*16)] pb-[calc(var(--u)*34)]">
        <HexColorPicker
          className="!h-[calc(var(--u)*220)] !w-full [&>div:first-child]:mb-[calc(var(--u)*12)] [&>div:first-child]:rounded-[calc(var(--u)*12)] [&>div:last-child]:h-[calc(var(--u)*22)] [&>div:last-child]:rounded-[calc(var(--u)*11)] [&_[role=slider]>div]:size-[calc(var(--u)*24)]"
          color={color}
          onChange={(next) => {
            setColor(next);
            request?.onChange(next);
          }}
        />
        <div className="flex items-center justify-between">
          <span
            className="flex items-center gap-[calc(var(--u)*8)] text-[calc(var(--u)*15)] font-semibold tabular-nums"
            style={{ color: t.text }}
          >
            <span
              className="size-[calc(var(--u)*20)] rounded-[calc(var(--u)*6)] border border-[rgba(128,128,128,0.35)]"
              style={{ background: color }}
            />
            {color.toUpperCase()}
          </span>
          <button
            type="button"
            onClick={close}
            className="h-[calc(var(--u)*36)] cursor-pointer rounded-full px-[calc(var(--u)*18)] text-[calc(var(--u)*15)] font-semibold text-white transition duration-150 hover:opacity-85 active:scale-96"
            style={{ background: t.accent }}
          >
            {lang("UI_DONE")}
          </button>
        </div>
      </div>
    </Sheet>
  );
}
