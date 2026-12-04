import { useEffect, useMemo, useState, type RefObject, type UIEvent } from "react";
import { TrendingUp } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { setExplore } from "@/store/socialSlice";
import type { SocialProfileSummary, SocialTrend } from "@/types/social";
import VirtualList from "@/components/VirtualList";
import { useLang } from "@/hooks/useLang";
import { useSocial } from "@/components/social/SocialContext";
import { useSocialTheme } from "@/components/social/socialTheme";
import EmptyState from "@/components/social/EmptyState";
import TrendRow from "@/components/social/TrendRow";
import SuggestionRow from "@/components/social/SuggestionRow";

type Row =
  | { kind: "title"; key: string; label: string }
  | { kind: "trend"; trend: SocialTrend; rank: number }
  | { kind: "suggestion"; profile: SocialProfileSummary }
  | { kind: "gap" }
  | { kind: "empty" }
  | { kind: "spinner" };

interface ExploreListProps {
  /** Default: the adapter's `onOpenHashtag`. */
  onOpenTag?: (tag: string) => void;
  paddingStart?: number;
  paddingEnd?: number;
  onScroll?: (e: UIEvent<HTMLElement>) => void;
  scrollElRef?: RefObject<HTMLDivElement | null>;
  className?: string;
}

const keyOf = (row: Row, i: number) => {
  if (row.kind === "title") return `title:${row.key}`;
  if (row.kind === "trend") return `tag:${row.trend.tag}`;
  if (row.kind === "suggestion") return `p:${row.profile.id}`;
  return `${row.kind}:${i}`;
};

/** Search tab without a query: "Trends for you" + "Who to follow". Fetches `api.explore()` on mount; stored rows stay while it refreshes. */
export default function ExploreList({ onOpenTag, paddingStart = 0, paddingEnd = 0, onScroll, scrollElRef, className }: ExploreListProps) {
  const dispatch = useAppDispatch();
  const lang = useLang();
  const t = useSocialTheme();
  const { app, api, onOpenHashtag } = useSocial();
  const explore = useAppSelector((s) => s.social.apps[app]?.explore ?? null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let live = true;
    api
      .explore()
      .then((res) => {
        if (live && res?.ok) dispatch(setExplore({ app, explore: { trends: res.trends ?? [], suggestions: res.suggestions ?? [] } }));
      })
      .catch(() => {})
      .finally(() => {
        if (live) setLoading(false);
      });
    return () => {
      live = false;
    };
  }, [api, app, dispatch]);

  const rows = useMemo<Row[]>(() => {
    const list: Row[] = [];
    const trends = explore?.trends ?? [];
    const suggestions = explore?.suggestions ?? [];
    if (trends.length > 0) {
      list.push({ kind: "title", key: "trends", label: lang("UI_SOCIAL_TRENDS") });
      trends.forEach((trend, i) => list.push({ kind: "trend", trend, rank: i + 1 }));
    }
    if (suggestions.length > 0) {
      if (list.length > 0) list.push({ kind: "gap" });
      list.push({ kind: "title", key: "follow", label: lang("UI_SOCIAL_WHO_TO_FOLLOW") });
      for (const profile of suggestions) list.push({ kind: "suggestion", profile });
    }
    if (list.length === 0) list.push(loading && !explore ? { kind: "spinner" } : { kind: "empty" });
    return list;
  }, [explore, loading, lang]);

  const renderRow = (row: Row) => {
    if (row.kind === "title") {
      return (
        <p className="px-[calc(var(--u)*20)] pt-[calc(var(--u)*14)] pb-[calc(var(--u)*6)] text-[calc(var(--u)*20)] leading-[calc(var(--u)*26)] font-bold" style={{ color: t.text }}>
          {row.label}
        </p>
      );
    }
    if (row.kind === "trend") return <TrendRow trend={row.trend} rank={row.rank} onPress={() => (onOpenTag ?? onOpenHashtag)(row.trend.tag)} />;
    if (row.kind === "suggestion") return <SuggestionRow profile={row.profile} />;
    if (row.kind === "gap") return <div className="my-[calc(var(--u)*8)] h-[calc(var(--u)*6)]" style={{ background: t.divider }} />;
    if (row.kind === "empty") return <EmptyState icon={TrendingUp} title={lang("UI_SOCIAL_EXPLORE_EMPTY")} desc={lang("UI_SOCIAL_EXPLORE_EMPTY_DESC")} />;
    return (
      <div className="flex justify-center py-[calc(var(--u)*40)]">
        <span className="size-[calc(var(--u)*22)] animate-spin rounded-full border-[calc(var(--u)*2.5)]" style={{ borderColor: t.divider, borderTopColor: t.accent }} />
      </div>
    );
  };

  return (
    <VirtualList<Row>
      items={rows}
      estimateSize={68}
      paddingStart={paddingStart}
      paddingEnd={paddingEnd}
      onScroll={onScroll}
      scrollElRef={scrollElRef}
      getItemKey={keyOf}
      renderItem={renderRow}
      className={className}
    />
  );
}
