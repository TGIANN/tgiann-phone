import type { ReactNode } from "react";
import { SearchX } from "lucide-react";
import { selectAppEntry } from "@/store/appsSelectors";
import { useAppSelector } from "@/app/hooks";
import { useLang } from "@/hooks/useLang";
import VirtualList from "@/components/VirtualList";
import type { StoreTheme } from "@/components/apps/appmarket/appMarketTheme";
import { useInstallState, useStoreActions } from "@/components/apps/appmarket/useStoreActions";
import PushedScreen from "@/components/apps/appmarket/screens/PushedScreen";
import InstallButton from "@/components/apps/appmarket/tiles/InstallButton";
import StoreEmpty from "@/components/apps/appmarket/tiles/StoreEmpty";
import DetailInfo from "@/components/apps/appmarket/detail/DetailInfo";
import DetailMenu from "@/components/apps/appmarket/detail/DetailMenu";
import RatingsSection from "@/components/apps/appmarket/detail/RatingsSection";
import ReviewCard from "@/components/apps/appmarket/detail/ReviewCard";
import { DetailAbout, DetailCarousel, DetailChips, DetailHead } from "@/components/apps/appmarket/detail/DetailParts";
import { useReviews } from "@/components/apps/appmarket/detail/useReviews";
import type { PhoneAppEntry } from "@/types/apps";

interface Block {
  key: string;
  top: number;
  node: ReactNode;
}

const PREVIEW_REVIEWS = 3;

/** Install row: the wide button, with Uninstall beside Open for removable installed apps. */
function ActionRow({ app, t }: { app: PhoneAppEntry; t: StoreTheme }) {
  const lang = useLang();
  const state = useInstallState(app);
  const actions = useStoreActions();
  if (state !== "open" || !app.removable) return <InstallButton app={app} variant="wide" />;
  return (
    <div className="flex gap-[calc(var(--u)*10)]">
      <button
        type="button"
        onClick={() => actions.askRemove(app.id)}
        className="h-[calc(var(--u)*38)] flex-1 cursor-pointer rounded-full border text-[calc(var(--u)*16)] font-medium transition duration-150 hover:opacity-80 active:scale-96"
        style={{ borderColor: t.border, color: "#ff453a" }}
      >
        {lang("UI_APPMARKET_UNINSTALL")}
      </button>
      <InstallButton app={app} variant="wide" className="w-auto flex-[2]" />
    </div>
  );
}

/** App page (Figma 249:11574 / 249:2529) plus ratings and the newest reviews. */
export default function AppDetailScreen({ id, t, bottomInset }: { id: string; t: StoreTheme; bottomInset: number }) {
  const lang = useLang();
  const app = useAppSelector(selectAppEntry(id));
  const { reviews } = useReviews(id);

  if (!app || !app.enabled) {
    return (
      <PushedScreen t={t}>
        <StoreEmpty t={t} icon={SearchX} title={lang("UI_APPMARKET_GONE")} desc={lang("UI_APPMARKET_GONE_HINT")} />
      </PushedScreen>
    );
  }

  const blocks: Block[] = [
    { key: "head", top: 8, node: <DetailHead app={app} t={t} /> },
    { key: "info", top: 22, node: <DetailInfo app={app} t={t} /> },
    { key: "action", top: 24, node: <ActionRow app={app} t={t} /> },
    { key: "carousel", top: 20, node: <DetailCarousel app={app} /> },
    { key: "about", top: 19, node: <DetailAbout app={app} t={t} /> },
    { key: "chips", top: 33, node: <DetailChips app={app} t={t} /> },
    { key: "ratings", top: 32, node: <RatingsSection app={app} t={t} /> },
    ...reviews.slice(0, PREVIEW_REVIEWS).map((review, i) => ({ key: `review-${i}-${review.time}`, top: i === 0 ? 16 : 12, node: <ReviewCard review={review} t={t} /> })),
  ];

  return (
    <PushedScreen t={t} right={<DetailMenu app={app} t={t} />}>
      <VirtualList
        items={blocks}
        estimateSize={80}
        paddingEnd={bottomInset}
        getItemKey={(block) => block.key}
        className="absolute inset-0 px-[calc(var(--u)*16)]"
        renderItem={(block) => <div style={{ paddingTop: `calc(var(--u) * ${block.top})` }}>{block.node}</div>}
      />
    </PushedScreen>
  );
}
