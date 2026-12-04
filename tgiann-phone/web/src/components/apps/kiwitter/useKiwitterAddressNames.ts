import store from "@/app/store";
import { useAppSelector } from "@/app/hooks";
import { cacheProfiles } from "@/store/socialSlice";
import { deletedProfileSummary } from "@/store/socialDelta";
import { useLang } from "@/hooks/useLang";
import { kiwitterApi } from "@/components/apps/kiwitter/kiwitterApi";
import type { SocialProfileSummary } from "@/types/social";

/** Chat addresses of Kiwitter are `kiwitter:<profileId>`. */
export const kiwitterAddress = (id: number) => `kiwitter:${id}`;

export function kiwitterAddressId(address: string): number | null {
  const id = Number(address.replace(/^kiwitter:/, ""));
  return Number.isInteger(id) && id > 0 ? id : null;
}

const MAX_BATCH = 50;
const requested = new Set<number>();

function summaryOf(id: number | null): SocialProfileSummary | undefined {
  if (id === null) return undefined;
  const app = store.getState().social.apps.kiwitter;
  return app?.addressNames[id] ?? app?.profiles[id];
}

/** Profile behind an address: the chat name cache first, then any fetched profile. */
export function useKiwitterAddressProfile(
  address: string,
): SocialProfileSummary | undefined {
  const id = kiwitterAddressId(address);
  return useAppSelector((s) => {
    if (id === null) return undefined;
    const app = s.social.apps.kiwitter;
    return app?.addressNames[id] ?? app?.profiles[id];
  });
}

/** A deleted account keeps its chats under the "Deleted account" label (empty handle). */
export function useKiwitterAddressName(address: string): string {
  const lang = useLang();
  const profile = useKiwitterAddressProfile(address);
  if (!profile) return "";
  return profile.handle === ""
    ? lang("UI_SOCIAL_DELETED_ACCOUNT")
    : profile.displayName;
}

export const useKiwitterAddressAvatar = (address: string) =>
  useKiwitterAddressProfile(address)?.avatarUrl ?? undefined;

export function formatKiwitterAddress(address: string): string {
  const profile = summaryOf(kiwitterAddressId(address));
  return profile?.handle ? `@${profile.handle}` : "";
}

/** Chat kit asks for names it does not know; each id is fetched once per session (retried after a failure). */
export function resolveKiwitterAddresses(addresses: string[]) {
  const ids = [...new Set(addresses.map(kiwitterAddressId))].filter(
    (id): id is number => id !== null && !requested.has(id) && !summaryOf(id),
  );
  for (let i = 0; i < ids.length; i += MAX_BATCH) {
    const batch = ids.slice(i, i + MAX_BATCH);
    batch.forEach((id) => requested.add(id));
    kiwitterApi
      .profiles(batch)
      .then((res) => {
        if (!res?.ok) return batch.forEach((id) => requested.delete(id));
        const items = res.items ?? [];
        const found = new Set(items.map((p) => p.id));
        store.dispatch(
          cacheProfiles({
            app: "kiwitter",
            items: [
              ...items,
              ...batch
                .filter((id) => !found.has(id))
                .map(deletedProfileSummary),
            ],
          }),
        );
      })
      .catch(() => batch.forEach((id) => requested.delete(id)));
  }
}
