import { useAppSelector } from "@/app/hooks";
import { useLang } from "@/hooks/useLang";
import AppIcon from "@/components/appIcons/AppIcon";
import Avatar from "@/components/Avatar";
import Tooltip from "@/components/Tooltip";
import { storeNav } from "@/components/apps/appmarket/appMarketNav";

/** Store logo and the player's avatar (Figma 249:2070). */
export default function StoreHeader() {
  const lang = useLang();
  const name = useAppSelector((s) => s.settings.profileName);
  const avatar = useAppSelector((s) => s.settings.avatarUrl);
  return (
    <div className="flex h-[calc(var(--u)*44)] items-center justify-between">
      <AppIcon appId="appmarket" className="size-[calc(var(--u)*44)] rounded-[calc(var(--u)*10)]" />
      <div className="flex items-center gap-[calc(var(--u)*12)]">
        <Tooltip label={lang("UI_APPMARKET_NAV_PROFILE")} side="bottom">
          <button type="button" aria-label={lang("UI_APPMARKET_NAV_PROFILE")} onClick={() => storeNav.section("profile")} className="cursor-pointer rounded-full transition duration-150 hover:opacity-85 active:scale-94">
            <Avatar src={avatar} name={name} initialSize={18} className="size-[calc(var(--u)*44)]" />
          </button>
        </Tooltip>
      </div>
    </div>
  );
}
