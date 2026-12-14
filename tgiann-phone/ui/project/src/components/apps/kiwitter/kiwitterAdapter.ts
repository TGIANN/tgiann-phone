import { useMemo } from "react";
import { useLang } from "@/hooks/useLang";
import type { SocialAdapter } from "@/components/social/SocialContext";
import type { SocialProfileSummary } from "@/types/social";
import { kiwitterApi } from "@/components/apps/kiwitter/kiwitterApi";
import { kiwitterNav } from "@/components/apps/kiwitter/kiwitterNav";
import { KIWITTER_ACCENT } from "@/components/apps/kiwitter/kiwitterTheme";
import { useKiwitterToast } from "@/components/apps/kiwitter/useKiwitterLoad";

export const KIWITTER_APP = "kiwitter";

/** Kiwitter wiring of the shared social kit: fetchNui api, blue accent, links push onto the Kiwitter nav stack, answers toast on the pulse. */
export function useKiwitterAdapter(): SocialAdapter {
  const lang = useLang();
  const appName = lang("UI_KIWITTER_TITLE");
  const toast = useKiwitterToast();
  return useMemo(
    () => ({
      app: KIWITTER_APP,
      accent: KIWITTER_ACCENT,
      api: kiwitterApi,
      texts: { appName },
      onToast: toast,
      onOpenProfile: (ref: number | string) =>
        kiwitterNav.push({ kind: "profile", ref }),
      onOpenPost: (id: number) => kiwitterNav.push({ kind: "post", id }),
      onOpenHashtag: (tag: string) =>
        kiwitterNav.push({ kind: "hashtag", tag: tag.toLowerCase() }),
      onReport: kiwitterNav.setReport,
      onBlock: (profile: SocialProfileSummary, on: boolean) =>
        kiwitterNav.setBlock({ profile, on }),
    }),
    [appName, toast],
  );
}
