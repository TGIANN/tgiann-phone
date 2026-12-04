import { useMemo } from "react";
import { useLang } from "@/hooks/useLang";
import { createSocialAuthApi } from "@/components/social/auth/authApi";
import type { SocialAuthBrand } from "@/components/social/auth/authTypes";
import KiwitterMark from "@/components/apps/kiwitter/KiwitterMark";
import { MOCK_KIWITTER_AUTH } from "@/dev/mockKiwitterAuth";

export const KIWITTER_AUTH_API = createSocialAuthApi(
  "kiwitter",
  __PHONE_MOCK__ ? MOCK_KIWITTER_AUTH : undefined,
);

/** Kiwitter branding of the shared e-mail sign-up, code and reset screens. */
export function useKiwitterAuthBrand(): SocialAuthBrand {
  const lang = useLang();
  const name = lang("UI_KIWITTER_TITLE");
  return useMemo(
    () => ({
      app: "kiwitter",
      name,
      Mark: KiwitterMark,
      api: KIWITTER_AUTH_API,
    }),
    [name],
  );
}
