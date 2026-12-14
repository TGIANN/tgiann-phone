import { useState, type ReactNode } from "react";
import { motion } from "motion/react";
import { useAnim } from "@/lib/anim";
import { useLang } from "@/hooks/useLang";
import Tooltip from "@/components/Tooltip";
import { useFindTheme } from "@/components/apps/maps/find/findTheme";

/** Visible strip of a collapsed panel: grabber + header. */
const PEEK_H = 80;
export const PANEL_H = 440;

interface MapsPanelProps {
  header: ReactNode;
  children: ReactNode;
  height?: number;
}

/**
 * Floating card over the map (Figma place card language, drawn solid): a
 * grabber that folds the card down to its header so the map is free, a
 * header row and a body that owns its own scrolling.
 */
export default function MapsPanel({
  header,
  children,
  height = PANEL_H,
}: MapsPanelProps) {
  const t = useFindTheme();
  const lang = useLang();
  const anim = useAnim();
  const [collapsed, setCollapsed] = useState(false);

  return (
    <div
      className="pointer-events-none absolute inset-x-0 bottom-0 overflow-hidden px-[calc(var(--u)*12)]"
      style={{ height: `calc(var(--u) * ${height + 12})` }}
    >
      <motion.div
        initial={false}
        animate={{
          transform: `translateY(calc(var(--u) * ${collapsed ? height - PEEK_H + 12 : 0}))`,
        }}
        transition={anim.sheetUp.transition}
        className="pointer-events-auto relative flex flex-col overflow-hidden rounded-[calc(var(--u)*28)]"
        style={{
          height: `calc(var(--u) * ${height})`,
          background: t.sheet,
          boxShadow: t.shadow,
        }}
      >
        <Tooltip
          label={lang(collapsed ? "UI_MAPS_EXPAND" : "UI_MAPS_COLLAPSE")}
          className="flex justify-center"
        >
          <button
            type="button"
            aria-label={lang(collapsed ? "UI_MAPS_EXPAND" : "UI_MAPS_COLLAPSE")}
            onClick={() => setCollapsed((c) => !c)}
            className="group flex h-[calc(var(--u)*22)] w-[calc(var(--u)*80)] cursor-pointer items-center justify-center outline-none"
          >
            <span
              className="h-[calc(var(--u)*5)] w-[calc(var(--u)*38)] rounded-full transition duration-150 group-hover:opacity-100 group-active:scale-90"
              style={{ background: t.muted, opacity: 0.45 }}
            />
          </button>
        </Tooltip>
        <div className="shrink-0 px-[calc(var(--u)*14)] pb-[calc(var(--u)*12)]">
          {header}
        </div>
        <div className="relative min-h-0 flex-1">{children}</div>
      </motion.div>
    </div>
  );
}
