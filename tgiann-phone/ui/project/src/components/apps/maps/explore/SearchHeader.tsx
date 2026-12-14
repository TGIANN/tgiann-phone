import type { RefObject } from "react";
import { AnimatePresence, motion } from "motion/react";
import { X } from "lucide-react";
import { useAnim } from "@/lib/anim";
import { useLang } from "@/hooks/useLang";
import SearchField from "@/components/common/SearchField";
import IconButton from "@/components/common/IconButton";
import type { MapsTheme } from "@/components/apps/maps/mapsTheme";
import SettingsButton from "@/components/apps/maps/controls/SettingsButton";

interface SearchHeaderProps {
  t: MapsTheme;
  query: string;
  onQuery: (query: string) => void;
  searching: boolean;
  onFocus: () => void;
  onCancel: () => void;
  inputRef: RefObject<HTMLInputElement | null>;
}

/**
 * Search bar over the map. Idle: floating field + settings button. Searching: the field sits on the solid search
 * screen and the settings button turns into a close button in the same 44u slot (no layout shift, transform + opacity).
 */
export default function SearchHeader({ t, query, onQuery, searching, onFocus, onCancel, inputRef }: SearchHeaderProps) {
  const lang = useLang();
  const anim = useAnim();

  return (
    <motion.div
      {...anim.mapsTop}
      className="pointer-events-auto absolute inset-x-[calc(var(--u)*16)] top-[calc(var(--u)*60)] flex items-center gap-[calc(var(--u)*12)]"
      onKeyDownCapture={(e) => {
        if (e.key !== "Escape" || !searching) return;
        e.preventDefault();
        e.stopPropagation();
        onCancel();
      }}
    >
      <div className="min-w-0 flex-1 rounded-full transition-shadow duration-200" style={{ boxShadow: searching ? "none" : t.panelShadow }} onFocus={onFocus}>
        <SearchField
          value={query}
          onChange={onQuery}
          placeholder={lang("UI_MAPS_SEARCH")}
          theme={{ bg: searching ? t.field : t.panel, text: t.text, muted: t.muted, placeholder: t.muted, clear: "icon" }}
          clearLabel={lang("UI_MAPS_CLEAR_SEARCH")}
          inputRef={inputRef}
          className="h-[calc(var(--u)*44)] pl-[calc(var(--u)*14)] transition-colors duration-200"
        />
      </div>
      <div className="relative size-[calc(var(--u)*44)] shrink-0">
        <AnimatePresence initial={false}>
          {searching ? (
            <motion.div key="close" {...anim.mapsSwap} className="absolute inset-0">
              <IconButton label={lang("UI_CANCEL")} size={44} onClick={onCancel} style={{ background: t.field, color: t.text }}>
                <X className="size-[calc(var(--u)*20)]" strokeWidth={2} />
              </IconButton>
            </motion.div>
          ) : (
            <motion.div key="settings" {...anim.mapsSwap} className="absolute inset-0">
              <SettingsButton t={t} />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}
