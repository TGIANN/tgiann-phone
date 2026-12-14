import { useState } from "react";
import { faArrowUpRightFromSquare, faChevronLeft, faCircleInfo, faCube, faRotateLeft, faVolumeHigh, faVolumeXmark } from "@fortawesome/free-solid-svg-icons";
import { FaIcon } from "@/components/ui/FaIcon";
import { cn } from "@/lib/utils";
import { ACCESSORIES_APPS, ACCESSORIES_STUDIO_URL, DEMO_PRODUCT, PACKAGES, PHONE_APPS, packageUrl, type DemoSection } from "@/demo/demoPackages";
import { PhoneAppsOfAccessories, PhoneAppsOfAddon, PhoneAppsOfPhone } from "@/demo/DemoAppGrid";
import { demoSoundsOn, setDemoSounds } from "@/demo/demoFlags";
import { clearDemoStorage } from "@/demo/demoStorage";
import { BUILTIN_APP_IDS } from "@/lib/apps";
import DemoTryList from "@/demo/DemoTryList";

const GREEN = "#32d17f";
/** Thin see-through scrollbar without arrow buttons (Chromium). */
const SCROLLBAR =
  "[&::-webkit-scrollbar]:w-[0.7vh] [&::-webkit-scrollbar-button]:hidden [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-white/15 [&::-webkit-scrollbar-thumb:hover]:bg-white/30";

const APP_COUNT: Record<DemoSection, number> = { phone: BUILTIN_APP_IDS.length, "phone-apps": PHONE_APPS.length, "phone-accessories": ACCESSORIES_APPS.length };

function Section({ product, current }: { product: DemoSection; current: boolean }) {
  const pkg = PACKAGES[product];
  const count = APP_COUNT[product];
  return (
    <section className={cn("flex flex-col gap-[1.4vh] rounded-[1.6vh] p-[1.6vh]", current ? "bg-white/[0.08] shadow-[inset_0_0_0_0.15vh_rgba(255,255,255,0.12)]" : "bg-white/[0.03]")}>
      <div className="flex items-start gap-[1vh]">
        <div className="min-w-0 flex-1">
          <p className="text-[1.7vh] leading-[2.2vh] font-bold text-white">{pkg.title}</p>
          <p className="mt-[0.3vh] text-[1.25vh] leading-[1.7vh] text-white/60">{pkg.pitch}</p>
        </div>
        <span className="shrink-0 rounded-full px-[1vh] py-[0.3vh] text-[1.1vh] font-semibold" style={current ? { background: GREEN, color: "#0d1a12" } : { background: "rgba(255,255,255,0.1)", color: "rgba(255,255,255,0.75)" }}>
          {current ? "This package" : product === "phone" ? "Sold separately" : "Add-on, sold separately"}
        </span>
      </div>
      <div className="flex items-center justify-between gap-[1vh]">
        <p className="text-[1.15vh] font-semibold tracking-[0.06em] text-white/45 uppercase">{count === 1 ? "1 app" : `${count} apps`}</p>
        {/* Inside the tgiann.com frame the store page replaces the page; opened alone it is a plain link */}
        <a
          href={packageUrl(product)}
          target="_top"
          className={cn(
            "flex h-[3vh] items-center gap-[0.7vh] rounded-full px-[1.2vh] text-[1.2vh] font-semibold transition",
            current ? "text-[#0d1a12] hover:brightness-110" : "bg-white/10 text-white hover:bg-white/20"
          )}
          style={current ? { background: GREEN } : undefined}
        >
          View package
          <FaIcon icon={faArrowUpRightFromSquare} className="size-[1.05vh]" />
        </a>
      </div>
      {product === "phone" ? <PhoneAppsOfPhone /> : product === "phone-apps" ? <PhoneAppsOfAddon /> : <PhoneAppsOfAccessories />}
      {product === "phone-accessories" && (
        <a
          href={ACCESSORIES_STUDIO_URL}
          target="_blank"
          rel="noreferrer"
          className="flex h-[3.6vh] items-center justify-center gap-[0.8vh] rounded-full bg-white/10 text-[1.3vh] font-semibold text-white transition hover:bg-white/20"
        >
          <FaIcon icon={faCube} className="size-[1.3vh]" />
          Try the 3D case studio
        </a>
      )}
    </section>
  );
}

/** Website demo side panel: what this page sells, which app comes with which package, sounds and reset. */
export default function DemoPanel() {
  const [open, setOpen] = useState(true);
  const [tab, setTab] = useState<"apps" | "try">("apps");
  const [sounds, setSounds] = useState(demoSoundsOn);
  const order: DemoSection[] = DEMO_PRODUCT === "phone" ? ["phone", "phone-apps", "phone-accessories"] : ["phone-apps", "phone", "phone-accessories"];

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="pointer-events-auto fixed top-[3vh] left-[3vh] flex h-[4.6vh] cursor-pointer items-center gap-[1vh] rounded-full bg-[rgba(16,16,22,0.88)] pr-[1.8vh] pl-[1.4vh] text-[1.4vh] font-semibold text-white shadow-[0_1vh_3vh_rgba(0,0,0,0.4)] backdrop-blur-md transition hover:bg-[rgba(28,28,36,0.92)]"
      >
        <FaIcon icon={faCircleInfo} className="size-[1.7vh]" style={{ color: GREEN }} />
        Which apps are in which package?
      </button>
    );
  }

  return (
    <aside className="pointer-events-auto fixed top-[3vh] bottom-[3vh] left-[3vh] flex w-[50vh] flex-col overflow-hidden rounded-[2.2vh] bg-[rgba(16,16,22,0.88)] text-white shadow-[0_2vh_6vh_rgba(0,0,0,0.45)] backdrop-blur-xl">
      <header className="flex items-center gap-[1.2vh] px-[2vh] pt-[2vh] pb-[1.2vh]">
        <div className="min-w-0 flex-1">
          <p className="text-[1.15vh] font-bold tracking-[0.12em] uppercase" style={{ color: GREEN }}>
            Live demo
          </p>
          <p className="text-[2.2vh] leading-[2.8vh] font-bold">{PACKAGES[DEMO_PRODUCT].title}</p>
        </div>
        <button type="button" aria-label="Hide" onClick={() => setOpen(false)} className="flex size-[3.4vh] cursor-pointer items-center justify-center rounded-full bg-white/10 transition hover:bg-white/20">
          <FaIcon icon={faChevronLeft} className="size-[1.4vh]" />
        </button>
      </header>
      <div role="tablist" className="mx-[2vh] mb-[1.2vh] flex h-[3.6vh] shrink-0 rounded-full bg-white/[0.07] p-[0.3vh]">
        {(
          [
            ["apps", "Apps and packages"],
            ["try", "Try screens"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            onClick={() => setTab(id)}
            className={cn(
              "flex-1 cursor-pointer rounded-full text-[1.3vh] font-semibold transition",
              tab === id ? "bg-white text-[#0d1a12]" : "text-white/70 hover:text-white"
            )}
          >
            {label}
          </button>
        ))}
      </div>
      <p className="px-[2vh] pb-[1.6vh] text-[1.3vh] leading-[1.8vh] text-white/65">
        {tab === "apps"
          ? "Every app below runs on the phone on the right with sample data, sorted by the package it comes with. Nothing leaves your browser; Reset demo starts over."
          : "Screens that come from the game world: the admin panel, a new phone's setup, the store counter, calls and more. Click one to see it."}
      </p>
      <div className={cn("flex min-h-0 flex-1 flex-col gap-[1.4vh] overflow-y-auto pr-[0.6vh] pb-[1.4vh] pl-[1.4vh]", SCROLLBAR)}>
        {tab === "apps" ? order.map((product) => <Section key={product} product={product} current={product === DEMO_PRODUCT} />) : <DemoTryList />}
      </div>
      <footer className="flex items-center gap-[1vh] border-t border-white/10 px-[1.6vh] py-[1.3vh]">
        <button
          type="button"
          onClick={() => {
            setDemoSounds(!sounds);
            setSounds(!sounds);
          }}
          className="flex h-[3.6vh] cursor-pointer items-center gap-[0.8vh] rounded-full bg-white/10 px-[1.4vh] text-[1.3vh] font-semibold transition hover:bg-white/20"
        >
          <FaIcon icon={sounds ? faVolumeHigh : faVolumeXmark} className="size-[1.4vh]" />
          {sounds ? "Sounds on" : "Sounds off"}
        </button>
        <button
          type="button"
          onClick={() => {
            clearDemoStorage();
            window.location.reload();
          }}
          className="flex h-[3.6vh] cursor-pointer items-center gap-[0.8vh] rounded-full bg-white/10 px-[1.4vh] text-[1.3vh] font-semibold transition hover:bg-white/20"
        >
          <FaIcon icon={faRotateLeft} className="size-[1.3vh]" />
          Reset demo
        </button>
        <span className="ml-auto text-[1.15vh] text-white/45">F1 opens / closes the phone</span>
      </footer>
    </aside>
  );
}
