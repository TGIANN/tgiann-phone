import type { ReactNode } from "react";
import AppIcon from "@/components/appIcons/AppIcon";
import { BUILTIN_APP_IDS, getAppMeta } from "@/lib/apps";
import { ACCESSORIES_APPS, PHONE_APPS, phoneAppsIcon, type PhoneAppsApp } from "@/demo/demoPackages";

function Tile({ icon, name, title }: { icon: ReactNode; name: string; title?: string }) {
  return (
    <div className="flex min-w-0 flex-col items-center gap-[0.5vh]" title={title}>
      <span className="relative block size-[5vh]">{icon}</span>
      <span className="w-full truncate text-center text-[1.15vh] leading-[1.5vh] text-white/80">{name}</span>
    </div>
  );
}

/** The phone's own apps, drawn with the phone's icons. */
export function PhoneAppsOfPhone() {
  return (
    <div className="grid grid-cols-5 gap-x-[1.2vh] gap-y-[1.4vh]">
      {BUILTIN_APP_IDS.map((id) => (
        <Tile key={id} name={getAppMeta(id).label} icon={<AppIcon appId={id} className="size-full" />} />
      ))}
    </div>
  );
}

function AddonApps({ apps }: { apps: PhoneAppsApp[] }) {
  return (
    <div className="grid grid-cols-5 gap-x-[1.2vh] gap-y-[1.4vh]">
      {apps.map((app) => (
        <Tile
          key={app.id}
          name={app.name}
          title={app.desc}
          icon={<img src={phoneAppsIcon(app.id)} alt="" className="size-full rounded-[22.5%]" draggable={false} />}
        />
      ))}
    </div>
  );
}

/** The tgiann-phone-apps apps. */
export const PhoneAppsOfAddon = () => <AddonApps apps={PHONE_APPS} />;

/** The app tgiann-phone-accessories adds (Casely). */
export const PhoneAppsOfAccessories = () => <AddonApps apps={ACCESSORIES_APPS} />;
