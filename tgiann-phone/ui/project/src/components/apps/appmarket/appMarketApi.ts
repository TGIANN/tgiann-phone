import { fetchNui } from "@/lib/nui";
import type { AppReview, AppMarketBootPayload } from "@/types/apps";
import { mockStoreBoot, mockStoreInstall, mockStoreRate, mockStoreReviews, mockStoreUninstall } from "@/dev/mockAppMarket";

/** Boot answer plus the review settings (config.appMarket). */
export interface StoreBoot extends AppMarketBootPayload {
  config?: { reviewsEnabled?: boolean; reviewMaxLength?: number };
}

export interface AppMarketInstallResult {
  ok: boolean;
  error?: string;
  installedState?: Record<string, boolean>;
  charged?: number;
}

export interface AppMarketReviewsResult {
  reviews: AppReview[];
  hasMore: boolean;
}

export interface AppMarketRateResult {
  ok: boolean;
  error?: string;
  rating?: number;
  ratingCount?: number;
}

/** Lua sends empty tables as `{}`: lists and maps are normalised here. */
const asList = <T>(value: unknown): T[] => (Array.isArray(value) ? (value as T[]) : []);
const asMap = <T>(value: unknown): Record<string, T> => (value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, T>) : {});

export const appMarketApi = {
  boot: async (): Promise<StoreBoot | undefined> => {
    const res = await fetchNui<StoreBoot>("appMarketBoot", {}, { mockData: mockStoreBoot(), mockDelay: 250 });
    if (!res) return undefined;
    return { ...res, stats: asMap(res.stats), installed: asMap(res.installed), purchased: asList(res.purchased), myReviews: asMap(res.myReviews) };
  },
  install: (id: string, price: number) => fetchNui<AppMarketInstallResult>("appMarketInstall", { id }, { mockData: mockStoreInstall(id, price), mockDelay: 400 }),
  uninstall: (id: string) => fetchNui<AppMarketInstallResult>("appMarketUninstall", { id }, { mockData: mockStoreUninstall(id), mockDelay: 250 }),
  reviews: async (id: string, offset: number): Promise<AppMarketReviewsResult> => {
    const res = await fetchNui<AppMarketReviewsResult>("appMarketReviews", { id, offset }, { mockData: mockStoreReviews(id, offset), mockDelay: 300 });
    return { reviews: asList(res?.reviews), hasMore: res?.hasMore === true };
  },
  rate: (id: string, stars: number, text?: string) => fetchNui<AppMarketRateResult>("appMarketRate", { id, stars, text }, { mockData: mockStoreRate(id, stars, text), mockDelay: 300 }),
};
