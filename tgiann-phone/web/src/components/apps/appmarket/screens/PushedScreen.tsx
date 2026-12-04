import type { ReactNode } from "react";
import { ChevronLeft } from "lucide-react";
import { useLang } from "@/hooks/useLang";
import { storeNav } from "@/components/apps/appmarket/appMarketNav";
import type { StoreTheme } from "@/components/apps/appmarket/appMarketTheme";
import RoundButton from "@/components/apps/appmarket/tiles/RoundButton";

export const SCREEN_TOP = 60;
export const SCREEN_BODY_TOP = 116;

interface PushedScreenProps {
  t: StoreTheme;
  title?: string;
  /** Right side of the header row (more menu). */
  right?: ReactNode;
  children: ReactNode;
}

/** Pushed store page: round back button (Figma 249:20584), optional centered title, body filling the rest. */
export default function PushedScreen({ t, title, right, children }: PushedScreenProps) {
  const lang = useLang();
  return (
    <div className="absolute inset-0 overflow-hidden" style={{ background: t.bg }}>
      <div className="absolute inset-x-0 bottom-0" style={{ top: `calc(var(--u) * ${SCREEN_BODY_TOP})` }}>
        {children}
      </div>
      <div className="absolute inset-x-0 z-10 flex h-[calc(var(--u)*44)] items-center justify-between px-[calc(var(--u)*16)]" style={{ top: `calc(var(--u) * ${SCREEN_TOP})` }}>
        <RoundButton label={lang("UI_APPMARKET_BACK")} t={t} onPress={storeNav.pop}>
          <ChevronLeft className="size-[calc(var(--u)*24)]" strokeWidth={1.8} />
        </RoundButton>
        {title && (
          <p className="absolute inset-x-[calc(var(--u)*76)] truncate text-center text-[calc(var(--u)*17)] leading-[calc(var(--u)*22)] font-semibold" style={{ color: t.text }}>
            {title}
          </p>
        )}
        {right ?? <span className="size-[calc(var(--u)*44)]" />}
      </div>
    </div>
  );
}
