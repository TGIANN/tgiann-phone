import type { AppConfigPayload, PhoneAppEntry } from "@/types/apps";
import { demoAppInstalls, demoCustomApps } from "@/demo/demoCustomApps";

const DEV = __PHONE_MOCK__;

const svg = (body: string) => `data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">${body}</svg>`)}`;

/** Colorful full-bleed art, to see every icon look recolor it. */
const RACING_ICON = svg(
  '<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff5f6d"/><stop offset="1" stop-color="#ffc371"/></linearGradient></defs>' +
    '<rect width="120" height="120" fill="url(#g)"/><circle cx="60" cy="62" r="30" fill="#1b1f3b"/><path d="M60 38 L66 60 L60 86 L54 60 Z" fill="#ffffff"/>'
);

const GARAGE_ICON = svg(
  '<rect width="120" height="120" fill="#2563eb"/><path d="M20 58 L60 30 L100 58 V96 H20 Z" fill="#dbeafe"/><rect x="38" y="64" width="44" height="32" rx="4" fill="#1e3a8a"/>'
);

export const MOCK_APP_CONFIG: AppConfigPayload | undefined = DEV
  ? {
      messages: { enabled: true, defaultInstalled: true, category: "communication", size: 12400 },
      notes: { enabled: true, defaultInstalled: true, category: "productivity", size: 3100 },
      kiwitter: { enabled: true, defaultInstalled: true, category: "social", ageRating: 12, size: 48200 },
      bank: { enabled: true, defaultInstalled: true, category: "finance", size: 9800 },
      calculator: { enabled: true, defaultInstalled: true, category: "utilities", size: 800 },
      garage: { enabled: true, defaultInstalled: true, category: "utilities", size: 36000 },
      clock: { enabled: true, defaultInstalled: true, category: "utilities", size: 11240 },
      weather: { enabled: true, defaultInstalled: true, category: "utilities", size: 6420 },
    }
  : undefined;

const entry = (e: Partial<PhoneAppEntry> & Pick<PhoneAppEntry, "id" | "label">): PhoneAppEntry => ({
  source: "custom",
  removable: true,
  enabled: true,
  defaultInstalled: false,
  ...e,
});

// The website demo registers the real tgiann-phone-apps instead of the dev sample apps
export const MOCK_CUSTOM_APPS: PhoneAppEntry[] = import.meta.env.MODE === "demo"
  ? demoCustomApps()
  : DEV
  ? [
      entry({
        id: "dev_racing",
        label: "Racing",
        description: "Street races around the city.",
        developer: "Dev Studio",
        category: "games",
        game: true,
        iconUrl: RACING_ICON,
        ui: "https://cfx-nui-dev_racing/ui/index.html",
        resourceName: "dev_racing",
        size: 5400,
        addedAt: Date.now() - 86_400_000,
      }),
      entry({
        id: "dev_citymap",
        label: "City Map",
        description: "Marks the nearest services on the map.",
        source: "config",
        removable: false,
        defaultInstalled: true,
        category: "utilities",
        addedAt: Date.now() - 3_600_000,
      }),
      entry({
        id: "dev_garagepro",
        label: "Garage Pro",
        description: "Track and tune your cars.",
        developer: "Dev Studio",
        category: "utilities",
        price: 2500,
        iconUrl: GARAGE_ICON,
        ui: "https://cfx-nui-dev_garagepro/ui/index.html",
        resourceName: "dev_garagepro",
        size: 2100,
        addedAt: Date.now(),
      }),
    ]
  : [];

export const MOCK_CUSTOM_APPS_SYNC: { apps: PhoneAppEntry[] } | undefined = DEV ? { apps: MOCK_CUSTOM_APPS } : undefined;

export const MOCK_APP_INSTALLS: Record<string, boolean> | undefined = import.meta.env.MODE === "demo" ? demoAppInstalls() : DEV ? { dev_racing: true } : undefined;
