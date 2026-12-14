import type { ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Search, X } from "lucide-react";
import { useLang } from "@/hooks/useLang";
import { useSettingsTheme } from "@/components/apps/settings/theme";
import { useAnim } from "@/lib/anim";
import { RoundButton } from "@/components/apps/voice/VoiceMenus";

export type VoiceHeaderMode = "normal" | "search" | "select";

interface VoiceHeaderProps {
  mode: VoiceHeaderMode;
  count: number;
  saving: boolean;
  search: string;
  onSearch: (value: string) => void;
  onOpenSearch: () => void;
  onCloseSearch: () => void;
  selectedCount: number;
  allSelected: boolean;
  onCancelSelect: () => void;
  onToggleAll: () => void;
  /** The "…" dropdown, trigger included. */
  moreMenu: ReactNode;
}

/** Title block: list title + disc buttons (Figma 36:1093), the search pill, or
 *  the selection header with Cancel / Select all and the count (56:610). */
export default function VoiceHeader({ mode, count, saving, search, onSearch, onOpenSearch, onCloseSearch, selectedCount, allSelected, onCancelSelect, onToggleAll, moreMenu }: VoiceHeaderProps) {
  const lang = useLang();
  const t = useSettingsTheme();
  const anim = useAnim();

  return (
    <AnimatePresence initial={false}>
      {mode === "select" ? (
        <motion.div key="hdr-select" {...anim.crossfade} className="absolute inset-x-[calc(var(--u)*16)] top-[calc(var(--u)*60)] z-20">
          <div className="flex h-[calc(var(--u)*20)] items-center justify-between text-[calc(var(--u)*14)] leading-[calc(var(--u)*20)]">
            <button onClick={onCancelSelect} className="cursor-pointer text-[#0089ff] transition duration-150 hover:opacity-70 active:opacity-50">
              {lang("UI_CANCEL")}
            </button>
            <button onClick={onToggleAll} className="cursor-pointer transition duration-150 hover:opacity-70 active:opacity-50" style={{ color: t.text }}>
              {allSelected ? lang("UI_VR_DESELECT_ALL") : lang("UI_VR_SELECT_ALL")}
            </button>
          </div>
          <p className="mt-[calc(var(--u)*20)] text-[calc(var(--u)*18)] leading-[calc(var(--u)*24)] font-semibold" style={{ color: t.text }}>
            {lang("UI_VR_SELECTED", selectedCount)}
          </p>
        </motion.div>
      ) : mode === "search" ? (
        <motion.div key="hdr-search" {...anim.crossfade} className="absolute inset-x-[calc(var(--u)*16)] top-[calc(var(--u)*60)] z-20">
          <div className="flex h-[calc(var(--u)*44)] items-center gap-[calc(var(--u)*8)] rounded-full px-[calc(var(--u)*16)]" style={{ background: t.card, color: t.muted }}>
            <Search className="w-[calc(var(--u)*18)] shrink-0" strokeWidth={2} />
            <input
              value={search}
              onChange={(e) => onSearch(e.target.value)}
              placeholder={lang("UI_VR_SEARCH")}
              autoFocus
              className="w-full bg-transparent text-[calc(var(--u)*14)] outline-none placeholder:opacity-70"
              style={{ color: t.text }}
            />
            <button
              onClick={onCloseSearch}
              className="flex size-[calc(var(--u)*22)] shrink-0 cursor-pointer items-center justify-center rounded-full transition duration-150 hover:opacity-70 active:opacity-50"
              style={{ background: t.divider, color: t.muted }}
            >
              <X className="w-[calc(var(--u)*14)]" strokeWidth={2.5} />
            </button>
          </div>
        </motion.div>
      ) : (
        <motion.div key="hdr-normal" {...anim.crossfade} className="absolute inset-x-[calc(var(--u)*16)] top-[calc(var(--u)*60)] z-20">
          <div className="flex h-[calc(var(--u)*44)] items-center justify-between">
            <p className="truncate text-[calc(var(--u)*18)] leading-[calc(var(--u)*24)] font-semibold" style={{ color: t.text }}>
              {lang("UI_VR_LIST_TITLE")}
            </p>
            <div className="flex shrink-0 items-center gap-[calc(var(--u)*12)]">
              <RoundButton icon={Search} onPress={onOpenSearch} />
              {moreMenu}
            </div>
          </div>
          <p className="text-[calc(var(--u)*14)] leading-[calc(var(--u)*20)]" style={{ color: t.muted }}>
            {saving ? lang("UI_VR_SAVING") : lang("UI_VR_COUNT", count)}
          </p>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
