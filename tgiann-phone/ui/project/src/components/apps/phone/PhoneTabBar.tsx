import { Phone, SquareUser } from "lucide-react";
import contactSvg from "@/assets/phoneapp/contact.svg?raw";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { setPhoneTab, type PhoneAppTab } from "@/store/callsSlice";
import { useBlurFx } from "@/hooks/useBlurFx";
import { useSettingsTheme } from "@/components/apps/settings/theme";
import { cn } from "@/lib/utils";
import SvgIcon from "@/components/SvgIcon";
import { TgiGlass } from "@/components/glass/TgiGlass";

/** Bottom bar of the call app: Calls / Contacts tabs. */
export default function PhoneTabBar() {
  const dispatch = useAppDispatch();
  const t = useSettingsTheme();
  const dark = useAppSelector((s) => s.settings.theme) === "dark";
  const blurFx = useBlurFx();
  const tab = useAppSelector((s) => s.calls.tab);

  const tabButton = (
    id: PhoneAppTab,
    active: boolean,
    icon: React.ReactNode,
  ) => (
    <button
      onClick={() => dispatch(setPhoneTab(id))}
      className={cn(
        "flex size-[calc(var(--u)*44)] cursor-pointer items-center justify-center rounded-full transition duration-150 active:scale-92",
        active
          ? "bg-[rgba(0,137,255,0.1)] text-[#0089ff] hover:bg-[rgba(0,137,255,0.18)]"
          : "hover:opacity-60",
      )}
      style={active ? undefined : { color: t.text }}
    >
      {icon}
    </button>
  );

  return (
    <TgiGlass
      blur={6}
      className={cn(
        // Icons center in the upper 72u; the bottom 24u belongs to the home indicator
        "absolute inset-x-0 bottom-0 z-20 flex h-[calc(var(--u)*96)] items-center justify-center gap-[calc(var(--u)*150)] pb-[calc(var(--u)*24)]",
      )}
      style={{
        background: dark
          ? `rgba(31,34,40,${blurFx ? 0.7 : 0.97})`
          : `rgba(255,255,255,${blurFx ? 0.7 : 0.97})`,
      }}
    >
      {tabButton(
        "calls",
        tab === "calls",
        tab === "calls" ? (
          <Phone
            className="w-[calc(var(--u)*22)]"
            fill="currentColor"
            strokeWidth={0}
          />
        ) : (
          <Phone className="w-[calc(var(--u)*22)]" strokeWidth={1.8} />
        ),
      )}
      {tabButton(
        "contacts",
        tab === "contacts",
        tab === "contacts" ? (
          <SvgIcon svg={contactSvg} className="size-[calc(var(--u)*24)]" />
        ) : (
          <SquareUser className="w-[calc(var(--u)*23)]" strokeWidth={1.6} />
        ),
      )}
    </TgiGlass>
  );
}
