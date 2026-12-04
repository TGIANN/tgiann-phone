import type { ReactNode } from "react";
import { faMagnifyingGlass } from "@fortawesome/free-solid-svg-icons";
import { FaIcon } from "@/components/ui/FaIcon";
import type { PanelColors } from "@/components/emojiPanel/panelColors";

/** Input classes shared by every tab's search field. */
export const PANEL_SEARCH_INPUT = "min-w-0 flex-1 bg-transparent text-[1.4vh] outline-none placeholder:opacity-50";

/** Search pill of the emoji panel, the same on every tab; the tab passes its own input. */
export function PanelSearch({ colors, children }: { colors: PanelColors; children: ReactNode }) {
  return (
    <div className="flex h-[3.6vh] min-w-0 flex-1 items-center gap-[0.8vh] rounded-full px-[1.2vh]" style={{ background: colors.field }}>
      <span className="flex shrink-0" style={{ color: colors.muted }}>
        <FaIcon icon={faMagnifyingGlass} className="size-[1.5vh]" />
      </span>
      {children}
    </div>
  );
}
