import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { config, type IconDefinition } from "@fortawesome/fontawesome-svg-core";
import type { CSSProperties } from "react";

config.autoAddCss = false;

/** Font Awesome glyph sized by the className (size-[calc(var(--u)*N)]) or 1em. */
export function FaIcon({ icon, className, style }: { icon: IconDefinition; className?: string; style?: CSSProperties }) {
  return <FontAwesomeIcon icon={icon} className={className} style={style as Record<string, never>} />;
}
