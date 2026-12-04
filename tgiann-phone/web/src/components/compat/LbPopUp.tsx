import { useState } from "react";
import { fetchNui } from "@/lib/nui";
import Dialog from "@/components/Dialog";
import { useAppTheme } from "@/components/appTheme";
import { useLang } from "@/hooks/useLang";
import { setLbCompat } from "@/components/compat/lbCompatStore";
import type { LbButton, LbPopUpData } from "@/components/compat/lbTypes";

/** exports["lb-phone"]:SetPopUp: an alert with optional text inputs; the pressed button goes back to Lua. */
export default function LbPopUp({ popUp }: { popUp: LbPopUpData | null }) {
  const t = useAppTheme();
  const lang = useLang();
  const [values, setValues] = useState<string[]>([]);
  const [valuesFor, setValuesFor] = useState<number | null>(null);
  if (popUp && popUp.id !== valuesFor) {
    setValuesFor(popUp.id);
    setValues(popUp.inputs.map((input) => input.value ?? ""));
  }

  const tooShort = popUp?.inputs.some((input, i) => (values[i] ?? "").length < (input.minCharacters ?? 0)) ?? false;
  const buttons: LbButton[] = popUp && popUp.buttons.length > 0 ? popUp.buttons : [{ title: lang("UI_OK"), bold: true }];

  const press = (index: number) => {
    if (!popUp) return;
    setLbCompat({ popUp: null });
    if (popUp.onResult) popUp.onResult(index);
    else fetchNui("lbPopUpResult", { id: popUp.id, index: index + 1, values }).catch(() => {});
  };

  return (
    <Dialog
      open={popUp !== null}
      title={popUp?.title ?? ""}
      message={popUp?.description}
      vertical={popUp?.vertical === true || buttons.length > 2}
      actions={buttons.map((button, i) => ({
        label: button.title,
        onPress: () => press(i),
        bold: button.bold,
        danger: button.color === "red",
        disabled: button.disabled === true || (tooShort && button.color !== "red"),
      }))}
    >
      {popUp && popUp.inputs.length > 0 && (
        <div className="flex w-full flex-col gap-[calc(var(--u)*8)] pt-[calc(var(--u)*4)]">
          {popUp.inputs.map((input, i) => (
            <input
              key={i}
              type={input.type ?? "text"}
              value={values[i] ?? ""}
              onChange={(e) => {
                const next = e.target.value;
                setValues((prev) => prev.map((v, j) => (j === i ? next : v)));
                input.onChange?.(next);
              }}
              maxLength={input.maxCharacters}
              placeholder={input.placeholder}
              autoFocus={i === 0}
              className="w-full rounded-[calc(var(--u)*8)] px-[calc(var(--u)*10)] py-[calc(var(--u)*8)] text-[calc(var(--u)*13)] font-medium outline-none placeholder:opacity-40"
              style={{ background: t.button, color: t.text }}
            />
          ))}
        </div>
      )}
    </Dialog>
  );
}
