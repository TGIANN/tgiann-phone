import { Gamepad2, LayoutGrid, type LucideIcon } from "lucide-react";
import { useLang } from "@/hooks/useLang";
import EmptyState from "@/components/common/EmptyState";
import type { StoreTheme } from "@/components/apps/appmarket/appMarketTheme";

interface StoreEmptyProps {
  t: StoreTheme;
  /** Picks the default glyph and text for an empty Games or Apps listing. */
  game?: boolean;
  icon?: LucideIcon;
  title?: string;
  desc?: string;
}

/** Empty listing placeholder in the store palette. */
export default function StoreEmpty({ t, game, icon, title, desc }: StoreEmptyProps) {
  const lang = useLang();
  return (
    <EmptyState
      icon={icon ?? (game ? Gamepad2 : LayoutGrid)}
      theme={{ chip: t.card, text: t.text, muted: t.muted }}
      title={title ?? lang(game ? "UI_APPMARKET_EMPTY_GAMES" : "UI_APPMARKET_EMPTY_APPS")}
      desc={desc ?? lang("UI_APPMARKET_EMPTY_HINT")}
      size="md"
      className="pt-[calc(var(--u)*80)]"
    />
  );
}
