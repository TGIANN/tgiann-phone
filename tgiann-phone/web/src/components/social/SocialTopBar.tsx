import type { ReactNode } from "react";
import { ChevronLeft, Menu } from "lucide-react";
import { useSocialTheme } from "@/components/social/socialTheme";
import IconButton from "@/components/common/IconButton";

/** Bar height in u, status bar included. */
export const SOCIAL_TOPBAR_H = 104;

interface SocialTopBarProps {
  title: ReactNode;
  onBack?: () => void;
  backLabel?: string;
  onMenu?: () => void;
  menuLabel?: string;
  /** Right slot (avatar, action button). */
  right?: ReactNode;
  /** Extra row under the bar (segmented feed switch). */
  children?: ReactNode;
}

/** App bar: back or menu on the left, centered title, right slot; solid so lists scroll under it. */
export default function SocialTopBar({ title, onBack, backLabel = "", onMenu, menuLabel = "", right, children }: SocialTopBarProps) {
  const t = useSocialTheme();
  return (
    <header className="absolute inset-x-0 top-0 z-10" style={{ background: t.bg }}>
      <div className="relative flex items-center justify-between px-[calc(var(--u)*20)] pt-[calc(var(--u)*56)] pb-[calc(var(--u)*14)]">
        <div className="flex w-[calc(var(--u)*60)] justify-start">
          {onBack ? (
            <IconButton label={backLabel} size={34} bg={t.input} color={t.text} onClick={onBack}>
              <ChevronLeft className="size-[calc(var(--u)*20)]" strokeWidth={2.4} />
            </IconButton>
          ) : (
            onMenu && (
              <IconButton label={menuLabel} size={34} bg={t.input} color={t.text} onClick={onMenu}>
                <Menu className="size-[calc(var(--u)*19)]" strokeWidth={2.2} />
              </IconButton>
            )
          )}
        </div>
        <div className="min-w-0 flex-1 truncate text-center text-[calc(var(--u)*18)] leading-[calc(var(--u)*24)] font-bold" style={{ color: t.text }}>
          {title}
        </div>
        <div className="flex w-[calc(var(--u)*60)] justify-end">{right}</div>
      </div>
      {children}
    </header>
  );
}
