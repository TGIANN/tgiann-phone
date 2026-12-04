import { useState } from "react";
import { useLang } from "@/hooks/useLang";
import Dialog from "@/components/Dialog";
import { garageApi } from "@/components/apps/garage/garageApi";
import { openGarageSheet, patchVehicle, useGarage } from "@/components/apps/garage/garageStore";
import { garageError } from "@/components/apps/garage/useVehicleActions";
import { modelLabel } from "@/components/apps/garage/vehicleText";
import type { GarageTheme } from "@/components/apps/garage/garageTheme";

const NICKNAME_MAX = 30;

/** Nickname editor: prefilled, Enter saves, an empty name goes back to the model name. */
export default function RenameDialog({ t }: { t: GarageTheme }) {
  const lang = useLang();
  const sheet = useGarage((s) => s.sheet);
  const labels = useGarage((s) => s.labels);
  const open = sheet?.kind === "rename";
  const v = useGarage((s) => (open ? s.vehicles.find((x) => x.plate === sheet.plate) : undefined));
  const [draft, setDraft] = useState<{ plate: string; text: string } | null>(null);
  if (open && v && draft?.plate !== v.plate) setDraft({ plate: v.plate, text: v.nickname ?? "" });
  const text = draft?.text ?? "";
  const close = () => openGarageSheet(null);

  const save = async () => {
    if (!v) return;
    const nickname = text.trim().slice(0, NICKNAME_MAX);
    const before = v.nickname;
    close();
    setDraft(null);
    if ((before ?? "") === nickname) return;
    patchVehicle(v.plate, { nickname: nickname || undefined });
    const res = await garageApi.setMeta(v.plate, { nickname });
    if (!res.ok) {
      patchVehicle(v.plate, { nickname: before });
      garageError(res.error);
    }
  };

  const cancel = () => {
    close();
    setDraft(null);
  };

  return (
    <Dialog
      open={open && !!v}
      title={lang("UI_GARAGE_RENAME_TITLE")}
      message={lang("UI_GARAGE_RENAME_HINT")}
      theme="garage"
      onClose={cancel}
      actions={[
        { label: lang("UI_CANCEL"), onPress: cancel },
        { label: lang("UI_GARAGE_SAVE"), onPress: () => void save(), bold: true },
      ]}
    >
      <input
        autoFocus
        value={text}
        maxLength={NICKNAME_MAX}
        placeholder={v ? modelLabel(v, labels) : ""}
        spellCheck={false}
        onChange={(e) => draft && setDraft({ ...draft, text: e.target.value })}
        onKeyDown={(e) => {
          e.stopPropagation();
          if (e.key === "Enter") void save();
          if (e.key === "Escape") cancel();
        }}
        className="mt-[calc(var(--u)*4)] h-[calc(var(--u)*38)] w-full rounded-[calc(var(--u)*10)] border border-[var(--bd)] px-[calc(var(--u)*12)] text-[calc(var(--u)*15)] outline-none placeholder:text-[var(--ph)] focus:border-[var(--accent)]"
        style={{ background: t.field, color: t.text, "--bd": t.divider, "--ph": t.faint, "--accent": t.accent } as React.CSSProperties}
      />
    </Dialog>
  );
}
