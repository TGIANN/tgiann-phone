import { useState } from "react";
import { ArrowDownAZ, ArrowUpDown, Clock3, Fuel } from "lucide-react";
import { useLang } from "@/hooks/useLang";
import IconButton from "@/components/common/IconButton";
import GlassDropdown from "@/components/GlassDropdown";
import { useHomeEscape } from "@/components/home/useHomeEscape";
import type { GarageTheme } from "@/components/apps/garage/garageTheme";
import type { GarageSort } from "@/components/apps/garage/garageTypes";

const GLYPH = "size-[calc(var(--u)*16)]";

/** Sort button pinned in the title bar (rendered at the list root so the menu layer covers the app); the menu grows out of it and marks the current order. */
export default function SortMenu({ value, onChange, t }: { value: GarageSort; onChange: (sort: GarageSort) => void; t: GarageTheme }) {
  const lang = useLang();
  const [open, setOpen] = useState(false);

  useHomeEscape(() => {
    if (!open) return false;
    setOpen(false);
    return true;
  });

  const items = [
    { key: "recent", label: lang("UI_GARAGE_SORT_RECENT"), icon: <Clock3 className={GLYPH} strokeWidth={2} /> },
    { key: "name", label: lang("UI_GARAGE_SORT_NAME"), icon: <ArrowDownAZ className={GLYPH} strokeWidth={2} /> },
    { key: "fuel", label: lang("UI_GARAGE_SORT_FUEL"), icon: <Fuel className={GLYPH} strokeWidth={2} /> },
  ];

  return (
    <>
      <div className="absolute top-[calc(var(--u)*58)] right-[calc(var(--u)*16)] z-20">
        <IconButton label={lang("UI_GARAGE_SORT")} size={36} bg={t.dark ? t.control : t.card} color={t.text} onClick={() => setOpen(true)} aria-expanded={open}>
          <ArrowUpDown className="size-[calc(var(--u)*17)]" strokeWidth={2.2} />
        </IconButton>
      </div>
      <GlassDropdown
        open={open}
        onClose={() => setOpen(false)}
        items={items}
        selected={value}
        onSelect={(key) => onChange(key as GarageSort)}
        variant={t.dark ? "glass" : "white"}
        origin="top right"
        className="top-[calc(var(--u)*98)] right-[calc(var(--u)*16)] w-[calc(var(--u)*190)]"
      />
    </>
  );
}
