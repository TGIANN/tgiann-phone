import { useEffect, useState } from "react";
import { useAppSelector } from "@/app/hooks";
import { foldBlocked, selectUnfolded } from "@/store/foldSelectors";
import { useLang } from "@/hooks/useLang";
import { keyLabel } from "@/hooks/useLookHoldKey";
import { keyIcon } from "@/lib/keyIcons";
import { fetchNui } from "@/lib/nui";

interface PhoneKeys {
  open?: string;
  look?: string;
  fold?: string;
}

const MOCK_KEYS: PhoneKeys = { open: "F1", look: "LMENU", fold: "F7" };

function KeyCap({ name }: { name: string }) {
  const icon = keyIcon(name);
  if (icon) return <img src={icon} alt="" draggable={false} className="size-[calc(var(--u)*20)] shrink-0" />;
  return <span className="shrink-0 text-[calc(var(--u)*11)] font-semibold text-white">{keyLabel(name)}</span>;
}

/** Phone keys beside the phone, on the side facing the middle of the game window. */
export default function KeyHints({ onLeftOfScreen }: { onLeftOfScreen: boolean }) {
  const t = useLang();
  const open = useAppSelector((s) => s.phone.open);
  const unfolded = useAppSelector(selectUnfolded);
  const canFold = useAppSelector((s) => !foldBlocked(s));
  const [keys, setKeys] = useState<PhoneKeys>({});

  // Asked on every open: the player can rebind them in the game settings
  useEffect(() => {
    if (!open) return;
    let alive = true;
    fetchNui<PhoneKeys>("phoneKeys", {}, { mockData: MOCK_KEYS })
      .then((res) => {
        if (alive && res) setKeys(res);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [open]);

  const rows = [
    { key: keys.open, label: t("UI_KEY_HINT_PHONE") },
    { key: keys.look, label: t("UI_KEY_HINT_LOOK") },
    { key: canFold ? keys.fold : undefined, label: t(unfolded ? "UI_KEY_HINT_FOLD" : "UI_KEY_HINT_UNFOLD") },
  ].filter((row) => row.key);
  if (rows.length === 0) return null;

  return (
    <div
      className="pointer-events-none absolute bottom-0 flex w-max items-center gap-[calc(var(--u)*14)] rounded-full bg-[rgba(0,0,0,0.38)] px-[calc(var(--u)*12)] py-[calc(var(--u)*6)]"
      style={onLeftOfScreen ? { left: "calc(100% + var(--u) * 30)" } : { right: "calc(100% + var(--u) * 30)" }}
    >
      {rows.map((row) => (
        <div key={row.label} className="flex shrink-0 items-center gap-[calc(var(--u)*6)] whitespace-nowrap">
          <KeyCap name={row.key as string} />
          <span className="shrink-0 text-[calc(var(--u)*12)] font-medium text-[rgba(255,255,255,0.72)]">{row.label}</span>
        </div>
      ))}
    </div>
  );
}
