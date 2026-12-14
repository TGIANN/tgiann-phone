import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { setHomeSearch } from "@/store/phoneSlice";
import { useAnim } from "@/lib/anim";
import { useLang } from "@/hooks/useLang";
import { useBlurFx } from "@/hooks/useBlurFx";
import SearchField from "@/components/common/SearchField";
import HomeSearchSuggestions from "@/components/home/homeSearch/HomeSearchSuggestions";
import HomeSearchResults from "@/components/home/homeSearch/HomeSearchResults";
import {
  useHomeSearchApps,
  useHomeSearchLaunch,
} from "@/components/home/homeSearch/useHomeSearchApps";
import { HOME_SEARCH_SEARCH } from "@/components/home/homeSearch/homeSearchTheme";
import { TgiGlass } from "@/components/glass/TgiGlass";

/** Home screen app search, opened from the Search pill. */
export default function HomeSearch() {
  const open = useAppSelector((s) => s.phone.homeSearchOpen);
  return (
    <AnimatePresence>
      {open && <HomeSearchLayer key="homeSearch" />}
    </AnimatePresence>
  );
}

function HomeSearchLayer() {
  const dispatch = useAppDispatch();
  const anim = useAnim();
  const t = useLang();
  const blurFx = useBlurFx();
  const [query, setQuery] = useState("");
  const { results, suggestions, searching } = useHomeSearchApps(query);
  const launch = useHomeSearchLaunch();
  const close = () => dispatch(setHomeSearch(false));

  return (
    <div
      className="absolute inset-0 z-40"
      onPointerDown={(e) => e.stopPropagation()}
    >
      {blurFx && (
        <TgiGlass
          blur={26}
          className="absolute inset-0 rounded-[var(--screen-r)] [--bb-r:var(--screen-r)]"
        />
      )}
      <motion.div
        {...anim.scrim}
        className="absolute inset-0"
        style={{
          background: blurFx ? "rgba(0,0,0,0.3)" : "rgba(14,15,19,0.86)",
        }}
        onClick={close}
      />
      <motion.div
        {...anim.fade}
        className="pointer-events-none absolute inset-x-[calc(var(--u)*16)] top-[calc(var(--u)*64)] bottom-[calc(var(--u)*186)] flex flex-col gap-[calc(var(--u)*22)]"
      >
        {!searching && suggestions.length > 0 && (
          <div className="pointer-events-auto">
            <HomeSearchSuggestions
              title={t("UI_HOME_SEARCH_SUGGESTIONS")}
              apps={suggestions}
              onOpen={launch}
            />
          </div>
        )}
        <div className="flex min-h-0 flex-1 flex-col">
          <HomeSearchResults
            apps={results}
            searching={searching}
            onOpen={launch}
          />
        </div>
      </motion.div>
      <motion.div
        {...anim.menuPop}
        className="absolute inset-x-[calc(var(--u)*16)] top-[calc(var(--u)*675)]"
        style={{ transformOrigin: "50% 50%" }}
        onKeyDownCapture={(e) => {
          if (e.key === "Escape") close();
        }}
      >
        <SearchField
          value={query}
          onChange={setQuery}
          placeholder={t("UI_SEARCH")}
          clearLabel={t("UI_HOME_SEARCH_CLEAR")}
          theme={HOME_SEARCH_SEARCH}
          autoFocus
          onSubmit={() => {
            if (searching && results[0]) launch(results[0].id);
          }}
          className="h-[calc(var(--u)*44)] shadow-[inset_0_0_0_calc(var(--u)*0.5)_rgba(255,255,255,0.24)]"
        />
      </motion.div>
    </div>
  );
}
