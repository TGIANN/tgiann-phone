import { useMemo } from "react";
import { Search } from "lucide-react";
import { useAppDispatch } from "@/app/hooks";
import { useLang } from "@/hooks/useLang";
import { pushSettingsPage } from "@/store/settingsAppSlice";
import { useSettingsTheme } from "@/components/apps/settings/theme";
import { Card, Row } from "@/components/apps/settings/parts";
import { SETTINGS_INDEX, searchForm } from "@/components/apps/settings/search/settingsIndex";
import { useFrameSettingHidden } from "@/lib/frameOverride";
import { useQuickToggles } from "@/components/apps/settings/search/useQuickToggles";

/** Settings search hits: rows whose name (or page name) holds the query, name matches first; toggles flip right here. */
export default function SettingsSearchResults({ query }: { query: string }) {
  const dispatch = useAppDispatch();
  const t = useSettingsTheme();
  const lang = useLang();
  const toggles = useQuickToggles();
  const frameHidden = useFrameSettingHidden();

  const hits = useMemo(() => {
    const q = searchForm(query);
    const scored = SETTINGS_INDEX.flatMap((entry) => {
      if (frameHidden && entry.page === "frame") return [];
      const name = searchForm(lang(entry.label));
      const parent = entry.parent ? searchForm(lang(entry.parent)) : "";
      const score = name.startsWith(q) ? 0 : name.includes(q) ? 1 : parent.includes(q) ? 2 : -1;
      return score < 0 ? [] : [{ entry, score }];
    });
    return scored.sort((a, b) => a.score - b.score).map((hit) => hit.entry);
  }, [query, lang, frameHidden]);

  if (hits.length === 0) {
    return (
      <div className="flex flex-col items-center gap-[calc(var(--u)*8)] pt-[calc(var(--u)*60)] text-center">
        <Search className="size-[calc(var(--u)*36)]" color={t.muted} strokeWidth={1.6} />
        <p className="text-[calc(var(--u)*17)] font-semibold" style={{ color: t.text }}>
          {lang("UI_SET_SEARCH_EMPTY")}
        </p>
        <p className="text-[calc(var(--u)*13)]" style={{ color: t.muted }}>
          {lang("UI_SET_SEARCH_EMPTY_DESC", query.trim())}
        </p>
      </div>
    );
  }

  return (
    <Card>
      {hits.map((entry, i) => (
        <Row
          key={entry.label}
          icon={entry.icon}
          iconBg={entry.iconBg}
          label={lang(entry.label)}
          description={entry.parent ? lang(entry.parent) : undefined}
          toggle={entry.toggle ? toggles[entry.toggle] : undefined}
          onPress={entry.page ? () => dispatch(pushSettingsPage(entry.page!)) : undefined}
          divider={i < hits.length - 1}
        />
      ))}
    </Card>
  );
}
