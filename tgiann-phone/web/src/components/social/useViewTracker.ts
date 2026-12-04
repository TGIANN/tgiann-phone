import { useCallback, useEffect, useRef } from "react";
import { useAppSelector } from "@/app/hooks";
import { useSocial, type SocialApi } from "@/components/social/SocialContext";

const FLUSH_MS = 3000;
const BATCH = 50;

interface AppViews {
  api: SocialApi;
  /** Posts already counted this session. */
  seen: Set<number>;
  queue: number[];
  timer: ReturnType<typeof setTimeout> | null;
}

const apps = new Map<string, AppViews>();

function flush(app: string) {
  const entry = apps.get(app);
  if (!entry) return;
  entry.timer = null;
  const ids = entry.queue.splice(0, BATCH);
  if (ids.length > 0) void entry.api.viewed(ids).catch(() => {});
  if (entry.queue.length > 0) entry.timer = setTimeout(() => flush(app), FLUSH_MS);
}

function record(app: string, api: SocialApi, id: number) {
  let entry = apps.get(app);
  if (!entry) {
    entry = { api, seen: new Set(), queue: [], timer: null };
    apps.set(app, entry);
  }
  entry.api = api;
  if (entry.seen.has(id)) return;
  entry.seen.add(id);
  entry.queue.push(id);
  entry.timer ??= setTimeout(() => flush(app), FLUSH_MS);
}

/** Counts a post as viewed once per session when half of its card is on screen; ids go out in batches every 3 s.
 *  Put `observe` on `PostCard viewRef` (the card carries `data-post-id` / `data-author-id`); own posts are skipped. */
export function useViewTracker(appOverride?: string, apiOverride?: SocialApi) {
  const social = useSocial();
  const app = appOverride ?? social.app;
  const api = apiOverride ?? social.api;
  const ownId = useAppSelector((s) => s.social.apps[app]?.profile?.id);
  const observerRef = useRef<IntersectionObserver | null>(null);
  const ctx = useRef({ app, api, ownId });

  useEffect(() => {
    ctx.current = { app, api, ownId };
  }, [app, api, ownId]);

  useEffect(() => () => observerRef.current?.disconnect(), []);

  const observer = useCallback(() => {
    observerRef.current ??= new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const el = entry.target as HTMLElement;
          const id = Number(el.dataset.postId);
          const author = Number(el.dataset.authorId);
          const { app: current, api: currentApi, ownId: own } = ctx.current;
          if (id > 0 && author !== own) record(current, currentApi, id);
          observerRef.current?.unobserve(el);
        }
      },
      { threshold: 0.5 }
    );
    return observerRef.current;
  }, []);

  /** Ref callback with cleanup (React 19): watches the card while it is mounted. */
  const observe = useCallback(
    (el: HTMLDivElement | null) => {
      if (!el) return;
      const io = observer();
      io.observe(el);
      return () => io.unobserve(el);
    },
    [observer]
  );

  return { observe };
}
