import { useState } from "react";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { selectAppEntry } from "@/store/appsSelectors";
import { useLang } from "@/hooks/useLang";
import { setAppStats, setMyReview } from "@/store/appsSlice";
import Sheet, { SHEET_TITLE_H } from "@/components/Sheet";
import Tooltip from "@/components/Tooltip";
import { appMarketApi } from "@/components/apps/appmarket/appMarketApi";
import { storeNav } from "@/components/apps/appmarket/appMarketNav";
import { STORE_BLUE, type StoreTheme } from "@/components/apps/appmarket/appMarketTheme";
import { useStoreBoot } from "@/components/apps/appmarket/useAppMarketBoot";
import { useStoreActions } from "@/components/apps/appmarket/useStoreActions";
import { StarGlyph } from "@/components/apps/appmarket/tiles/Stars";
import { reloadReviews } from "@/components/apps/appmarket/detail/useReviews";

function ReviewForm({ id, t }: { id: string; t: StoreTheme }) {
  const lang = useLang();
  const dispatch = useAppDispatch();
  const { toast } = useStoreActions();
  const { reviewsEnabled, reviewMaxLength } = useStoreBoot();
  const mine = useAppSelector((s) => s.apps.myReviews[id]);
  const stats = useAppSelector((s) => s.apps.stats[id]);
  const [stars, setStars] = useState(mine?.stars ?? 0);
  const [text, setText] = useState(mine?.text ?? "");
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setBusy(true);
    const body = reviewsEnabled ? text.trim().slice(0, reviewMaxLength) || undefined : undefined;
    const res = await appMarketApi.rate(id, stars, body).catch(() => undefined);
    setBusy(false);
    if (!res?.ok) {
      toast(res?.error ?? "UI_APPMARKET_ERR_FAILED");
      return;
    }
    dispatch(setMyReview({ id, review: { stars, text: body } }));
    dispatch(setAppStats({ id, stats: { downloads: stats?.downloads ?? 0, rating: res.rating ?? stars, ratingCount: res.ratingCount ?? 1 } }));
    void reloadReviews(id);
    storeNav.reviewSheet(null);
  };

  return (
    <div className="flex flex-col items-center px-[calc(var(--u)*16)] pb-[calc(var(--u)*40)]" style={{ paddingTop: `calc(var(--u) * ${SHEET_TITLE_H + 4})` }}>
      <div className="flex gap-[calc(var(--u)*8)] pb-[calc(var(--u)*18)]">
        {[1, 2, 3, 4, 5].map((n) => (
          <Tooltip key={n} label={lang(n === 1 ? "UI_APPMARKET_STAR_ONE" : "UI_APPMARKET_STARS", n)}>
            <button type="button" aria-label={lang(n === 1 ? "UI_APPMARKET_STAR_ONE" : "UI_APPMARKET_STARS", n)} onClick={() => setStars(n)} className="cursor-pointer rounded-full p-[calc(var(--u)*4)] transition duration-150 hover:opacity-80 active:scale-88">
              <StarGlyph size={34} filled={n <= stars} color={t.muted} />
            </button>
          </Tooltip>
        ))}
      </div>
      {reviewsEnabled && (
        <>
          <textarea
            rows={4}
            maxLength={reviewMaxLength}
            value={text}
            onChange={(e) => setText(e.target.value.slice(0, reviewMaxLength))}
            onKeyDown={(e) => e.stopPropagation()}
            placeholder={lang("UI_APPMARKET_REVIEW_PLACEHOLDER")}
            className="ph-scroll w-full resize-none rounded-[calc(var(--u)*14)] border border-transparent px-[calc(var(--u)*14)] py-[calc(var(--u)*12)] text-[calc(var(--u)*15)] leading-[calc(var(--u)*20)] outline-none transition-colors duration-150 placeholder:text-[var(--ph)] focus:border-[#0089ff]"
            style={{ background: t.input, color: t.text, ["--ph" as string]: t.muted }}
          />
          <p className="self-end px-[calc(var(--u)*6)] pt-[calc(var(--u)*8)] text-[calc(var(--u)*12)] leading-none tabular-nums" style={{ color: t.muted }}>
            {text.length}/{reviewMaxLength}
          </p>
        </>
      )}
      <button
        type="button"
        disabled={busy || stars < 1}
        onClick={submit}
        className="mt-[calc(var(--u)*16)] h-[calc(var(--u)*44)] w-full cursor-pointer rounded-full text-[calc(var(--u)*16)] font-medium text-white transition duration-150 hover:opacity-90 active:scale-97 disabled:cursor-default disabled:opacity-40"
        style={{ background: STORE_BLUE }}
      >
        {lang(mine ? "UI_APPMARKET_UPDATE_REVIEW" : "UI_APPMARKET_SEND_REVIEW")}
      </button>
    </div>
  );
}

/** Own rating (1-5 stars) with optional short text; editing prefills the saved one. */
export default function ReviewSheet({ id, t }: { id: string | null; t: StoreTheme }) {
  const lang = useLang();
  // The closing sheet keeps showing the last app while it slides away
  const [shown, setShown] = useState(id);
  if (id && id !== shown) setShown(id);
  const app = useAppSelector((s) => (shown ? selectAppEntry(shown)(s) : undefined));
  return (
    <Sheet open={!!id && !!app} onClose={() => storeNav.reviewSheet(null)} title={app ? lang("UI_APPMARKET_RATE_TITLE", app.label) : ""} theme="appmarket" background={t.sheet} zClass="z-40">
      {shown && <ReviewForm key={shown} id={shown} t={t} />}
    </Sheet>
  );
}
