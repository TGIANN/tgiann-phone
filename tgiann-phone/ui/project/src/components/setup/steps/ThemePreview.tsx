import type { PhoneTheme } from "@/store/settingsSlice";

const LOOK = {
  dark: {
    frame: "#2b2e35",
    wall: "linear-gradient(165deg, #1b2440 0%, #2a1a48 55%, #0f1115 100%)",
    icon: "rgba(255,255,255,0.2)",
    dock: "rgba(255,255,255,0.12)",
    text: "#ffffff",
  },
  light: {
    frame: "#d5d9e0",
    wall: "linear-gradient(165deg, #cfe3ff 0%, #f3dcef 55%, #f5f6f8 100%)",
    icon: "rgba(255,255,255,0.85)",
    dock: "rgba(255,255,255,0.6)",
    text: "#1a1a1a",
  },
} satisfies Record<PhoneTheme, Record<string, string>>;

/** Tiny home screen mock for the appearance choice. */
export default function ThemePreview({ theme }: { theme: PhoneTheme }) {
  const look = LOOK[theme];
  return (
    <span
      aria-hidden
      className="relative flex h-[calc(var(--u)*196)] w-[calc(var(--u)*96)] flex-col overflow-hidden rounded-[calc(var(--u)*18)] border-[calc(var(--u)*3)] border-solid shadow-[0_calc(var(--u)*8)_calc(var(--u)*20)_rgba(0,0,0,0.18)]"
      style={{ borderColor: look.frame, background: look.wall }}
    >
      <span className="mx-auto mt-[calc(var(--u)*6)] h-[calc(var(--u)*7)] w-[calc(var(--u)*28)] rounded-full bg-black" />
      <span className="mt-[calc(var(--u)*10)] text-center text-[calc(var(--u)*15)] leading-none font-semibold" style={{ color: look.text }}>
        9:41
      </span>
      <span className="mt-[calc(var(--u)*14)] grid grid-cols-4 gap-[calc(var(--u)*6)] px-[calc(var(--u)*9)]">
        {Array.from({ length: 12 }, (_, i) => (
          <span key={i} className="aspect-square rounded-[calc(var(--u)*4)]" style={{ background: look.icon }} />
        ))}
      </span>
      <span className="mx-[calc(var(--u)*6)] mt-auto mb-[calc(var(--u)*6)] flex h-[calc(var(--u)*22)] items-center justify-around rounded-[calc(var(--u)*8)] px-[calc(var(--u)*4)]" style={{ background: look.dock }}>
        {Array.from({ length: 4 }, (_, i) => (
          <span key={i} className="size-[calc(var(--u)*13)] rounded-[calc(var(--u)*4)]" style={{ background: look.icon }} />
        ))}
      </span>
    </span>
  );
}
