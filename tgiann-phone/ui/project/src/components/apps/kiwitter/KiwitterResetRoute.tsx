import { useLang } from "@/hooks/useLang";
import ResetScreen from "@/components/social/auth/ResetScreen";
import { kiwitterNav } from "@/components/apps/kiwitter/kiwitterNav";
import { kiwitterSignin } from "@/components/apps/kiwitter/kiwitterSignin";
import { useKiwitterAuthBrand } from "@/components/apps/kiwitter/kiwitterAuth";
import { useKiwitterToast } from "@/components/apps/kiwitter/useKiwitterLoad";

/** Reset mail opened while signed in: the same reset screens pushed over the app. */
export default function KiwitterResetRoute() {
  const lang = useLang();
  const brand = useKiwitterAuthBrand();
  const toast = useKiwitterToast();
  const leave = () => {
    kiwitterSignin.show("home");
    kiwitterNav.pop();
  };
  return (
    <ResetScreen
      brand={brand}
      onBack={leave}
      doneLabel={lang("UI_SOCIAL_AUTH_DONE")}
      onDone={() => {
        leave();
        toast({ ok: true, message: "UI_SOCIAL_AUTH_PASSWORD_CHANGED" });
      }}
    />
  );
}
