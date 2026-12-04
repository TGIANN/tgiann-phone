import { useState, type RefObject } from "react";
import { ChevronLeft, Copy, Ellipsis, PencilLine, Star, Users } from "lucide-react";
import { useLang } from "@/hooks/useLang";
import { copyText } from "@/lib/clipboard";
import IconButton from "@/components/common/IconButton";
import GlassDropdown from "@/components/GlassDropdown";
import { useHomeEscape } from "@/components/home/useHomeEscape";
import { garageToast } from "@/components/apps/garage/useVehicleActions";
import type { GarageTheme } from "@/components/apps/garage/garageTheme";
import type { PhoneVehicle } from "@/components/apps/garage/garageTypes";

export const HEADER_H = 112;
const GLYPH = "size-[calc(var(--u)*16)]";

interface DetailHeaderProps {
  v: PhoneVehicle;
  name: string;
  t: GarageTheme;
  /** Solid bar + inline title, faded in by the scroll handler. */
  barRef: RefObject<HTMLDivElement | null>;
  canShare: boolean;
  onBack: () => void;
  onFavorite: () => void;
  onRename: () => void;
  onShare: () => void;
}

/** Floating nav bar: back, favourite, and a menu for the rarer actions. The bar surface and title appear once the hero scrolls under it. */
export default function DetailHeader({ v, name, t, barRef, canShare, onBack, onFavorite, onRename, onShare }: DetailHeaderProps) {
  const lang = useLang();
  const [menu, setMenu] = useState(false);
  const button = t.dark ? t.control : t.card;

  useHomeEscape(() => {
    if (!menu) return false;
    setMenu(false);
    return true;
  });

  const items = [
    { key: "rename", label: lang("UI_GARAGE_RENAME"), icon: <PencilLine className={GLYPH} strokeWidth={2} /> },
    ...(canShare ? [{ key: "share", label: lang("UI_GARAGE_SHARE_ACCESS"), icon: <Users className={GLYPH} strokeWidth={2} /> }] : []),
    { key: "copy", label: lang("UI_GARAGE_COPY_PLATE"), icon: <Copy className={GLYPH} strokeWidth={2} /> },
  ];

  const onSelect = (key: string) => {
    if (key === "rename") onRename();
    else if (key === "share") onShare();
    else {
      copyText(v.plate);
      garageToast(lang("UI_GARAGE_PLATE_COPIED", v.plate));
    }
  };

  return (
    <>
      <div className="pointer-events-none absolute inset-x-0 top-0 z-20" style={{ height: `calc(var(--u) * ${HEADER_H})` }}>
        <div ref={barRef} className="absolute inset-0 opacity-0" style={{ background: t.bg, boxShadow: `0 1px 0 ${t.divider}` }}>
          <p className="absolute inset-x-[calc(var(--u)*112)] top-[calc(var(--u)*69)] truncate text-center text-[calc(var(--u)*16)] leading-[calc(var(--u)*22)] font-semibold" style={{ color: t.text }}>
            {name}
          </p>
        </div>
        <div className="pointer-events-auto absolute top-[calc(var(--u)*62)] left-[calc(var(--u)*16)]">
          <IconButton label={lang("UI_GARAGE_BACK")} size={36} bg={button} color={t.text} onClick={onBack} style={{ boxShadow: t.cardShadow }}>
            <ChevronLeft className="size-[calc(var(--u)*22)]" strokeWidth={2.3} />
          </IconButton>
        </div>
        <div className="pointer-events-auto absolute top-[calc(var(--u)*62)] right-[calc(var(--u)*16)] flex gap-[calc(var(--u)*10)]">
          <IconButton label={lang(v.favorite ? "UI_GARAGE_UNFAVORITE" : "UI_GARAGE_FAVORITE")} size={36} bg={button} color={v.favorite ? "#ffb800" : t.text} onClick={onFavorite} aria-pressed={v.favorite} style={{ boxShadow: t.cardShadow }}>
            <Star className="size-[calc(var(--u)*18)]" strokeWidth={2.2} fill={v.favorite ? "#ffcc00" : "none"} />
          </IconButton>
          <IconButton label={lang("UI_GARAGE_MORE")} size={36} bg={button} color={t.text} onClick={() => setMenu(true)} aria-expanded={menu} style={{ boxShadow: t.cardShadow }}>
            <Ellipsis className="size-[calc(var(--u)*20)]" strokeWidth={2.4} />
          </IconButton>
        </div>
      </div>
      <GlassDropdown
        open={menu}
        onClose={() => setMenu(false)}
        items={items}
        onSelect={onSelect}
        variant={t.dark ? "glass" : "white"}
        origin="top right"
        className="top-[calc(var(--u)*106)] right-[calc(var(--u)*16)] w-[calc(var(--u)*200)]"
      />
    </>
  );
}
