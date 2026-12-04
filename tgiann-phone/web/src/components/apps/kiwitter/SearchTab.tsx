import { useEffect } from "react";
import { useLang } from "@/hooks/useLang";
import SearchPill from "@/components/social/SearchPill";
import SocialSegmented from "@/components/social/Segmented";
import { SOCIAL_TABBAR_H } from "@/components/social/SocialTabBar";
import { SOCIAL_TOPBAR_H } from "@/components/social/SocialTopBar";
import { useSocialTheme } from "@/components/social/socialTheme";
import {
  kiwitterNav,
  useKiwitterNav,
  type KiwitterSearchMode,
} from "@/components/apps/kiwitter/kiwitterNav";
import ExploreTab from "@/components/apps/kiwitter/ExploreTab";
import SearchPeople from "@/components/apps/kiwitter/SearchPeople";
import SearchPosts from "@/components/apps/kiwitter/SearchPosts";

const PILL_AREA_H = 60;
const SWITCH_H = 46;
const LIST_END = SOCIAL_TABBAR_H + 80;

/** Search pill pinned under the top bar. Empty: explore; typed: People | Posts (a `#` query jumps to Posts). */
export default function SearchTab() {
  const lang = useLang();
  const t = useSocialTheme();
  const { searchQuery, searchMode } = useKiwitterNav();
  const query = searchQuery.trim();
  const tagQuery = query.startsWith("#");

  useEffect(() => {
    if (tagQuery) kiwitterNav.setSearchMode("posts");
  }, [tagQuery]);

  const top = SOCIAL_TOPBAR_H + PILL_AREA_H;

  return (
    <div className="absolute inset-0">
      {/* Results start under the search pill (and the switch): nothing scrolls under them */}
      <div
        className="absolute inset-x-0 bottom-0 overflow-hidden"
        style={{ top: `calc(var(--u) * ${query ? top + SWITCH_H : top})` }}
      >
        {!query ? (
          <ExploreTab paddingStart={6} paddingEnd={LIST_END} />
        ) : searchMode === "posts" ? (
          <SearchPosts query={query} paddingStart={6} paddingEnd={LIST_END} />
        ) : (
          <SearchPeople query={query} paddingStart={6} paddingEnd={LIST_END} />
        )}
      </div>
      <div
        className="absolute inset-x-0 z-10"
        style={{ top: `calc(var(--u) * ${SOCIAL_TOPBAR_H})`, background: t.bg }}
      >
        <div
          className="flex items-center px-[calc(var(--u)*16)]"
          style={{ height: `calc(var(--u) * ${PILL_AREA_H})` }}
        >
          <SearchPill
            value={searchQuery}
            onChange={kiwitterNav.setSearchQuery}
            placeholder={lang("UI_SOCIAL_SEARCH_PLACEHOLDER")}
            className="w-full"
          />
        </div>
        {query && (
          <SocialSegmented<KiwitterSearchMode>
            variant="underline"
            className="justify-center"
            value={searchMode}
            onChange={kiwitterNav.setSearchMode}
            options={[
              { value: "people", label: lang("UI_SOCIAL_SEARCH_PEOPLE") },
              { value: "posts", label: lang("UI_SOCIAL_SEARCH_POSTS") },
            ]}
          />
        )}
      </div>
    </div>
  );
}
