import { useAppDispatch } from "@/app/hooks";
import SignupScreen from "@/components/social/auth/SignupScreen";
import { kiwitterNav } from "@/components/apps/kiwitter/kiwitterNav";
import { kiwitterSignin } from "@/components/apps/kiwitter/kiwitterSignin";
import { useKiwitterAuthBrand } from "@/components/apps/kiwitter/kiwitterAuth";
import {
  kiwitterSnapshot,
  useKiwitterState,
} from "@/components/apps/kiwitter/useKiwitterLoad";

/** Create a Kiwitter account: the shared e-mail sign-up in Kiwitter colors; the right code signs the new account in. */
export default function OnboardingScreen({ onBack }: { onBack?: () => void }) {
  const dispatch = useAppDispatch();
  const brand = useKiwitterAuthBrand();
  const limits = useKiwitterState()?.limits;
  return (
    <SignupScreen
      brand={brand}
      onBack={onBack}
      handleMin={limits?.handleMin}
      handleMax={limits?.handleMax}
      onDone={(res) => {
        if (!res.profile) return;
        kiwitterSignin.show("home", "");
        kiwitterNav.reset();
        dispatch(kiwitterSnapshot(res));
      }}
    />
  );
}
