import type { ContactSaveResult, ContactsListResult, TgiFaceCallbackResult, LoadUiDataPayload, PhoneStatePayload, SimActionResult, SimListResult } from "@/types/phone";
import { DEV_LANG_EN } from "@/lib/devLang";
import type { ShopData } from "@/types/shop";
import type { BankDataPayload, BankHistoryResult, BankResult, BankSharedUsersResult } from "@/types/bank";
import { MOCK_APP_CONFIG, MOCK_APP_INSTALLS } from "@/dev/mockApps";
import type { BillingBusiness, BillingCitizen, BillingCitizenDebtsPayload, BillingDataPayload, BillingInvoice, BillingNearbyPlayer, BillingPayOption, BillingResult, BillingSender, BillingStats } from "@/types/billing";
import { mockAvatar, mockClip, mockPhoto } from "@/dev/mockMedia";

/** Browser-mode payloads fed to useNuiEvent mockData. Undefined in production builds. */
const DEV = __PHONE_MOCK__;

export const MOCK_LOAD_UI_DATA: LoadUiDataPayload | undefined = DEV
  ? {
      lang: DEV_LANG_EN,
      currentLang: "en",
      languages: ["en", "tr"],
      emailDomain: "tgi.mail",
      ringtones: [
        { id: "ringing", label: "Classic" },
        { id: "night", label: "Night" },
        { id: "blup", label: "Blup" },
      ],
      version: "1.0.0",
      simOperator: "TgiCell",
      simEnabled: true,
      textTones: [
        { id: "blup", label: "Blup" },
        { id: "night", label: "Night" },
      ],
      avatarUrlBlacklist: ["blocked.com"],
      fixedLines: [
        { number: "911", label: "Police" },
        { number: "311", label: "Ambulance" },
      ],
      voiceMaxSeconds: 600,
      itemImageUrl: "",
      unavailableApps: [],
      appConfig: MOCK_APP_CONFIG,
      videoCalls: { active: true, maxParticipants: 4, effects: { active: true, fps: 10 }, quality: { width: 640, height: 360, fps: 20, maxBitrate: 800000 } },
    }
  : undefined;

export const MOCK_PHONE_STATE: PhoneStatePayload | undefined = DEV
  ? {
      status: "ready",
      email: "alex.rivera@tgi.mail",
      phoneNumber: "5551230142",
      tgiFaceMatch: true,
      appInstalls: MOCK_APP_INSTALLS,
      settings: {
        pin: "1234",
        theme: "dark",
        profileName: "Alex Rivera",
        avatarUrl: "",
        // Shows off the pulse pet in the demo from the first second
        pulsePet: { id: "", name: "" },
        tgiFaces: [
          { id: "DEV00001", name: "Alex Rivera", addedAt: Date.now() - 86_400_000 },
          { id: "DEV00002", name: "Lumi Vega", addedAt: Date.now() - 3_600_000 },
        ],
      },
      notifications: [
        { id: -101, app: "messages", title: "Lumi", message: "Are you online?", time: Date.now() - 60_000 },
        { id: -102, app: "phone", title: "Lumi", message: "2 missed calls", time: Date.now() - 300_000 },
      ],
    }
  : undefined;

export const MOCK_TGIFACE_ENROLL: TgiFaceCallbackResult | undefined = DEV
  ? {
      ok: true,
      tgiFaces: [
        { id: "DEV00001", name: "Alex Rivera", addedAt: Date.now() - 86_400_000 },
        { id: "DEV00002", name: "Lumi Vega", addedAt: Date.now() - 3_600_000 },
        { id: "DEV00003", name: "New Face", addedAt: Date.now() },
      ],
    }
  : undefined;

/** tgiFaces omitted — the page falls back to removing the target locally. */
export const MOCK_TGIFACE_REMOVE: TgiFaceCallbackResult | undefined = DEV ? { ok: true } : undefined;

export const MOCK_SIM_LIST: SimListResult | undefined = DEV
  ? {
      ok: true,
      sims: [
        { slot: 3, number: "2129984471" },
        { slot: 5, number: "3105550199", generation: 1, disabled: true },
        { slot: 7 },
      ],
    }
  : undefined;

export const MOCK_SIM_INSERT: SimActionResult | undefined = DEV ? { ok: true, number: "2129984471" } : undefined;

export const MOCK_SIM_REMOVE: SimActionResult | undefined = DEV ? { ok: true } : undefined;

export const MOCK_SHOP_DATA: ShopData | undefined = DEV
  ? {
      ok: true,
      money: { cash: 12450, bank: 87200 },
      simEnabled: true,
      simPrice: 250,
      simReplacePrice: 500,
      phones: [
        { itemName: "phone", label: "TGIANN Slate", price: 1500 },
        { itemName: "phone_pro", label: "TGIANN Slate Pro", price: 2400 },
      ],
      sims: [
        { number: "5551230142", generation: 1, inUse: true, holderName: "Alex Rivera", lastUsedAt: Date.now() - 60_000 },
        { number: "2129984471", generation: 2, inUse: false, holderName: "Lumi Vega", lastUsedAt: Date.now() - 86_400_000 },
      ],
    }
  : undefined;

export const MOCK_CONTACTS_LIST: ContactsListResult | undefined = DEV
  ? {
      ok: true,
      contacts: [
        { id: 1, store: "sim", name: "Marlo Keats", number: "2125550101", favorite: true, avatarUrl: mockAvatar(9) },
        { id: 2, store: "sim", name: "Juno Vale", number: "3105550102", favorite: true, avatarUrl: mockAvatar(11), customAvatar: true },
        { id: 3, store: "phone", name: "Dex Holloway", number: "4045550103", favorite: true, avatarUrl: mockAvatar(1) },
        { id: 4, store: "account", name: "Rue Castell", number: "5555550104", favorite: true, avatarUrl: mockAvatar(3) },
        { id: 5, store: "sim", name: "Sage Morrow", number: "7025550105", favorite: false, company: "Strawberry Murals", avatarUrl: mockAvatar(12) },
        { id: 6, store: "sim", name: "Rico Vance", number: "2125550106", favorite: false },
        { id: 7, store: "phone", name: "Ivy Hart", number: "3105550107", favorite: false, avatarUrl: mockAvatar(13) },
        { id: 8, store: "account", name: "Theo Marsh", number: "4045550108", favorite: false, birthday: "12.03.1995" },
        { id: 9, store: "sim", name: "Lumi Vega", number: "5555550109", favorite: false, avatarUrl: mockAvatar(7) },
        { id: 10, store: "sim", name: "Montu", number: "7025550110", favorite: false },
        { id: 11, store: "phone", name: "Mila Ortega", number: "2125550111", favorite: false, avatarUrl: mockAvatar(8) },
      ],
    }
  : undefined;

export const MOCK_CONTACT_SAVE: ContactSaveResult | undefined = DEV
  ? { ok: true, contact: { id: 90, store: "sim", name: "Saved Contact", number: "5550001122", favorite: false } }
  : undefined;

export const MOCK_CONTACT_DELETE = DEV ? { ok: true } : undefined;

/** Shared profile photos of people outside the mock contact list (numbers and emails). */
export const MOCK_PROFILE_PHOTOS: Record<string, string> = DEV
  ? {
      "2129984471": mockAvatar(15),
      "5550021475": mockAvatar(5),
    }
  : {};

export const MOCK_TDROP_NEARBY = DEV
  ? {
      ok: true,
      targets: [
        { src: 2, name: "Marlo Keats" },
        { src: 3, name: "Nia Brooks" },
        { src: 4, name: "Marcus Reed" },
      ],
    }
  : undefined;

let mockTDropRequestId = 2000000;
export const mockTDropSend = () => (DEV ? { ok: true, requestId: ++mockTDropRequestId, timeout: 15 } : undefined);

const CHAT_LINES = [
  "On my way 🚗",
  "Did you see the sunset tonight?",
  "Haha no way",
  "Coffee tomorrow?",
  "Thanks again for yesterday!",
  "Running 10 minutes late",
  "Sounds good to me",
  "Call me when you're free",
  "Who's driving?",
  "That's hilarious 😂",
  "See you at the pier",
  "Can you send me the address?",
];

export const MOCK_CHAT_CONVERSATIONS = DEV
  ? {
      ok: true,
      address: "2129984471",
      conversations: [
        { id: 1, address: "4045550103", unread: 3, time: Date.now() - 600_000, lastMessage: { id: 30, conversationId: 1, sender: "4045550103", body: "Meet me at the square at 9 🏁", time: Date.now() - 600_000 } },
        { id: 2, address: "5550021475", unread: 0, time: Date.now() - 86_400_000, lastMessage: { id: 12, conversationId: 2, sender: "2129984471", body: "See you tomorrow!", time: Date.now() - 86_400_000 } },
        { id: 3, address: "3105566012", unread: 12, time: Date.now() - 300_000_000, lastMessage: { id: 8, conversationId: 3, sender: "3105566012", media: [mockPhoto("1519681393784-d120267933ba")], time: Date.now() - 300_000_000 } },
        // Long filler mix of saved contacts and raw numbers — conversation list scroll testing
        ...Array.from({ length: 28 }, (_, i) => {
          const contactNumbers = ["2125550101", "3105550102", "5555550104", "7025550105", "2125550106", "3105550107", "4045550108", "5555550109", "7025550110", "2125550111"];
          const address = i % 2 === 0 ? contactNumbers[(i / 2) % contactNumbers.length] : `555010${String(2000 + i)}`;
          const time = Date.now() - (i + 2) * 21_600_000;
          return {
            id: 10 + i,
            address,
            unread: i % 3 === 0 ? (i % 7) + 1 : 0,
            time,
            lastMessage: {
              id: 500 + i,
              conversationId: 10 + i,
              sender: i % 4 === 0 ? "2129984471" : address,
              body: i % 5 === 2 ? undefined : CHAT_LINES[i % CHAT_LINES.length],
              media: i % 5 === 2 ? [mockPhoto("1462331940025-496dfbfc7564")] : undefined,
              time,
            },
          };
        }),
      ],
    }
  : undefined;

export const MOCK_CHAT_MESSAGES = DEV
  ? {
      ok: true,
      hasMore: false,
      messages: [
        { id: 20, conversationId: 1, sender: "2129984471", body: "You coming to the meet Friday?", time: Date.now() - 4_000_000 },
        { id: 21, conversationId: 1, sender: "4045550103", body: "Obviously 😎", time: Date.now() - 3_900_000 },
        { id: 22, conversationId: 1, sender: "4045550103", body: "Marlo finally finished the turbo", time: Date.now() - 3_890_000 },
        { id: 23, conversationId: 1, sender: "2129984471", body: "No way, how fast is it now?", time: Date.now() - 3_600_000 },
        { id: 24, conversationId: 1, sender: "2129984471", body: "Race you on the coast road", time: Date.now() - 3_590_000 },
        { id: 25, conversationId: 1, sender: "4045550103", body: "You'll lose but sure", time: Date.now() - 3_000_000 },
        { id: 26, conversationId: 1, sender: "2129984471", body: "Big words 😂", time: Date.now() - 2_500_000 },
        { id: 27, conversationId: 1, sender: "4045550103", body: "Check this out", time: Date.now() - 2_000_000 },
        { id: 28, conversationId: 1, sender: "2129984471", body: "Where are you right now?", time: Date.now() - 1_500_000 },
        { id: 29, conversationId: 1, sender: "4045550103", media: [mockPhoto("1477959858617-67f85cf4f1df")], time: Date.now() - 700_000 },
        {
          id: 31,
          conversationId: 1,
          sender: "2129984471",
          media: [
            mockPhoto("1519681393784-d120267933ba"),
            mockPhoto("1462331940025-496dfbfc7564"),
            mockPhoto("1470071459604-3b5ec3a7fe05"),
            mockPhoto("1501854140801-50d01698950b"),
            mockPhoto("1518837695005-2083093ee35b"),
            mockPhoto("1444703686981-a3abbc4d4fe3"),
          ],
          time: Date.now() - 650_000,
        },
        { id: 33, conversationId: 1, sender: "4045550103", attachment: { type: "contact" as const, name: "Nia Brooks", number: "2125550142" }, time: Date.now() - 610_000 },
        { id: 34, conversationId: 1, sender: "2129984471", attachment: { type: "note" as const, title: "Shopping", body: "Milk, eggs, bread\nCoffee beans\nOlive oil" }, time: Date.now() - 605_000 },
        { id: 35, conversationId: 1, sender: "4045550103", attachment: { type: "location" as const, x: 215, y: -910, label: "Legion Square" }, time: Date.now() - 604_000 },
        { id: 36, conversationId: 1, sender: "2129984471", attachment: { type: "location" as const, x: -1600, y: -1050 }, time: Date.now() - 603_000 },
        { id: 32, conversationId: 1, sender: "4045550103", media: [mockPhoto("1441974231531-c6227db76b6e"), mockPhoto("1470770841072-f978cf4d019e"), mockPhoto("1446776811953-b23d57bd21aa")], time: Date.now() - 620_000 },
        { id: 30, conversationId: 1, sender: "4045550103", body: "Meet me at the square at 9 🏁", time: Date.now() - 600_000 },
      ],
    }
  : undefined;

export const MOCK_CHAT_SEND = DEV
  ? { ok: true, message: { id: 90, conversationId: 1, sender: "2129984471", body: "Mock reply", time: Date.now() } }
  : undefined;

const unsplash = (id: string) => mockPhoto(id);

const MOCK_GALLERY_IMAGES = [
  "1519681393784-d120267933ba",
  "1477959858617-67f85cf4f1df",
  "1462331940025-496dfbfc7564",
  "1470071459604-3b5ec3a7fe05",
  "1501854140801-50d01698950b",
  "1518837695005-2083093ee35b",
  "1444703686981-a3abbc4d4fe3",
  "1441974231531-c6227db76b6e",
  "1470770841072-f978cf4d019e",
  "1446776811953-b23d57bd21aa",
  "1475924156734-496f6cac6ec1",
  "1502134249126-9f3755a50d78",
  "1507525428034-b723cf961d3e",
  "1419242902214-272b3f66ee7a",
];

export const MOCK_GALLERY = DEV
  ? {
      items: [
        { id: 100, url: mockClip(1), type: "video" as const, createdAt: Date.now() - 1_800_000, albumId: null },
        ...MOCK_GALLERY_IMAGES.map((id, i) => ({
          id: 99 - i,
          url: unsplash(id),
          type: "image" as const,
          createdAt: Date.now() - (i + 1) * 21_600_000,
          albumId: i < 3 ? 1 : i < 5 ? 2 : null,
          orientation: i % 3 === 0 ? ("portrait" as const) : ("landscape" as const),
        })),
      ],
      albums: [
        { id: 1, name: "Holiday", createdAt: Date.now() - 172_800_000 },
        { id: 2, name: "Crew", createdAt: Date.now() - 86_400_000 },
      ],
    }
  : undefined;

export const MOCK_ALBUM_CREATE = DEV ? { id: 50, name: "New Album", createdAt: 0 } : undefined;

const NOTE_TITLES = ["Gift ideas", "Garage to do", "Recipes to try", "Road trip stops", "Books", "Passwords hint", "Movie night picks", "Budget", "Plants", "Gym PRs"];
const NOTE_BODIES = [
  "Ask Ivy about the coffee grinder she mentioned.",
  "Oil change, new wipers, check the tire pressure.",
  "Mila's salsa verde, pancakes from the Lighthouse Diner.",
  "Sandy Shores, Grapeseed, Paleto Bay, back on the coast road.",
  "Finish the one Ava lent me before Friday.",
];

export const MOCK_NOTES = DEV
  ? {
      notes: [
        { id: 5, title: "Shopping list", body: "Milk, eggs, bread, coffee beans and some snacks for the movie night.", folderId: 1, favorite: true, locked: false, createdAt: Date.now() - 3_600_000, updatedAt: Date.now() - 1_800_000 },
        { id: 4, title: "Car meet plan", body: "Friday 9 PM at Legion Square. Rue brings the speakers, Marlo checks the brakes first.", folderId: null, favorite: false, locked: false, createdAt: Date.now() - 86_400_000, updatedAt: Date.now() - 86_400_000 },
        { id: 3, title: "Secret plan", body: "Top secret content.", folderId: null, favorite: false, locked: true, createdAt: Date.now() - 172_800_000, updatedAt: Date.now() - 172_800_000 },
        { id: 2, title: "Workout", body: "Push day: bench 4x8, incline 3x10, dips 3x12.", folderId: 2, favorite: false, locked: false, createdAt: Date.now() - 259_200_000, updatedAt: Date.now() - 259_200_000 },
        { id: 1, title: "", body: "Untitled scratch note without a name.", folderId: null, favorite: false, locked: false, createdAt: Date.now() - 345_600_000, updatedAt: Date.now() - 345_600_000 },
        ...Array.from({ length: 30 }, (_, i) => ({
          id: -(i + 1),
          title: NOTE_TITLES[i % NOTE_TITLES.length],
          body: NOTE_BODIES[i % NOTE_BODIES.length],
          folderId: null,
          favorite: false,
          locked: false,
          createdAt: Date.now() - (i + 6) * 86_400_000,
          updatedAt: Date.now() - (i + 6) * 86_400_000,
        })),
      ],
      folders: [
        { id: 1, name: "Personal", createdAt: Date.now() - 172_800_000 },
        { id: 2, name: "Gym", createdAt: Date.now() - 86_400_000 },
      ],
      hasMore: false,
    }
  : undefined;

export const MOCK_NOTE_SAVE = DEV
  ? { id: 90, title: "Saved note", body: "Saved body", folderId: null, favorite: false, locked: false, createdAt: Date.now(), updatedAt: Date.now() }
  : undefined;

export const MOCK_NOTE_FOLDER_CREATE = DEV ? { id: 60, name: "New Folder", createdAt: 0 } : undefined;

const MOCK_VOICE_URL = "https://example.invalid/voice_memo.bcv";

export const MOCK_VOICE_LIST = DEV
  ? {
      memos: [
        { id: 8, name: "Voice 01", url: MOCK_VOICE_URL, duration: 39_000, folderId: null, createdAt: Date.now() - 3_600_000 },
        { id: 7, name: "Voice 02", url: MOCK_VOICE_URL, duration: 55_000, folderId: null, createdAt: Date.now() - 7_200_000 },
        { id: 6, name: "FiveM", url: MOCK_VOICE_URL, duration: 3_323_000, folderId: 1, createdAt: Date.now() - 86_400_000 },
        { id: 5, name: "Brother Aerol", url: MOCK_VOICE_URL, duration: 175_000, folderId: 1, createdAt: Date.now() - 5 * 86_400_000 },
        { id: 4, name: "Chow Yun Thin", url: MOCK_VOICE_URL, duration: 9_240_000, folderId: null, createdAt: Date.now() - 6 * 86_400_000 },
        { id: 3, name: "Don Traegeri", url: MOCK_VOICE_URL, duration: 59_000, folderId: 2, createdAt: Date.now() - 7 * 86_400_000 },
        { id: 2, name: "Samuel Deever", url: MOCK_VOICE_URL, duration: 1_968_000, folderId: null, createdAt: Date.now() - 20 * 86_400_000 },
        { id: 1, name: "Sonetti's Lawyer", url: MOCK_VOICE_URL, duration: 10_839_000, folderId: null, createdAt: Date.now() - 25 * 86_400_000 },
        ...Array.from({ length: 30 }, (_, i) => ({
          id: -(i + 1),
          name: `Archived memo ${i + 1}`,
          url: MOCK_VOICE_URL,
          duration: 30_000 + i * 7_000,
          folderId: null,
          createdAt: Date.now() - (i + 30) * 86_400_000,
        })),
      ],
      folders: [
        { id: 1, name: "Work", createdAt: Date.now() - 172_800_000 },
        { id: 2, name: "Ideas", createdAt: Date.now() - 86_400_000 },
      ],
      hasMore: false,
    }
  : undefined;

export const MOCK_VOICE_FOLDER_CREATE = DEV ? { id: 70, name: "New Folder", createdAt: 0 } : undefined;
export const MOCK_VOICE_RECORD_START = DEV ? { ok: true, maxSeconds: 600 } : undefined;
export const MOCK_VOICE_RECORD_STOP = DEV ? { ok: true, memo: { id: 98, name: "Voice 09", url: MOCK_VOICE_URL, duration: 12_500, folderId: null, createdAt: Date.now() } } : undefined;
export const MOCK_VOICE_RECORD_STOP_FILE = DEV ? { ok: true, url: MOCK_VOICE_URL, duration: 6_400 } : undefined;
export const MOCK_VOICE_SAVE = DEV ? { id: 99, name: "Voice 09", url: MOCK_VOICE_URL, duration: 12_500, folderId: null, createdAt: Date.now() } : undefined;

export const MOCK_VIDEO_ICE = DEV ? { ok: true, iceServers: [{ urls: ["stun:stun.l.google.com:19302"] }] } : undefined;

export const MOCK_VOICEMAILS = DEV
  ? {
      ok: true,
      hasMore: false,
      voicemails: [
        { id: 3, number: "2129984471", url: "/tgiann-voice-lib/recordings/tgiann-phone/vm_3.bcv", duration: 18_000, time: Date.now() - 1_800_000, listened: false },
        { id: 2, number: "5550021475", url: "/tgiann-voice-lib/recordings/tgiann-phone/vm_2.bcv", duration: 42_000, time: Date.now() - 86_400_000, listened: true },
        { id: 1, number: "4045550103", url: "/tgiann-voice-lib/recordings/tgiann-phone/vm_1.bcv", duration: 7_000, time: Date.now() - 200_000_000, listened: true },
      ],
    }
  : undefined;

export const MOCK_CALLS_WITH = DEV
  ? {
      ok: true,
      hasMore: false,
      calls: [
        { id: 9, number: "2129984471", direction: "incoming" as const, time: Date.now() - 3_600_000, duration: 45, recordingUrl: "/tgiann-voice-lib/recordings/tgiann-phone/call_9.bcv" },
        { id: 8, number: "2129984471", direction: "missed" as const, time: Date.now() - 7_200_000, duration: 15 },
        { id: 4, number: "2129984471", direction: "outgoing" as const, time: Date.now() - 300_000_000 },
        { id: 3, number: "2129984471", direction: "outgoing" as const, time: Date.now() - 400_000_000, duration: 120 },
      ],
    }
  : undefined;

export const MOCK_CALLS_RECENT = DEV
  ? {
      ok: true,
      hasMore: false,
      blocked: ["3105566012"],
      calls: [
        { id: 9, number: "2129984471", direction: "incoming" as const, time: Date.now() - 3_600_000, duration: 45 },
        { id: 8, number: "2129984471", direction: "missed" as const, time: Date.now() - 7_200_000, duration: 15 },
        { id: 7, number: "5550021475", direction: "outgoing" as const, time: Date.now() - 90_000_000, duration: 20 },
        { id: 6, number: "3105566012", direction: "blocked" as const, time: Date.now() - 180_000_000 },
        { id: 5, number: "4045550103", direction: "outgoing" as const, time: Date.now() - 200_000_000 },
        ...Array.from({ length: 16 }, (_, i) => {
          const direction = (["incoming", "outgoing", "missed", "outgoing"] as const)[i % 4];
          return { id: 100 + i, number: "4045550103", direction, time: Date.now() - (i + 3) * 43_200_000, duration: direction === "missed" ? 8 + i : 15 + i * 9 };
        }),
      ],
    }
  : undefined;

export const MOCK_TAKE_PHOTO = DEV
  ? { id: 100, url: unsplash("1470770841072-f978cf4d019e"), type: "image" as const, orientation: "portrait" as const, createdAt: Date.now() }
  : undefined;

export const MOCK_VIDEO_START = DEV ? { ok: true, webhook: "", maxSeconds: 30 } : undefined;

export const MOCK_SAVE_VIDEO = DEV
  ? { id: 101, url: mockClip(1), type: "video" as const, createdAt: Date.now() }
  : undefined;

// Dev phone state ships the mock contacts like the server does (declared after both exist)
if (MOCK_PHONE_STATE && MOCK_CONTACTS_LIST) MOCK_PHONE_STATE.contacts = MOCK_CONTACTS_LIST.contacts;

export const MOCK_BANK_DATA: BankDataPayload | undefined = DEV
  ? {
      ok: true,
      citizenid: "DEV00001",
      myNumber: "5551230142",
      accounts: [
        {
          id: 1,
          iban: "00000074574326571234",
          type: "player_main",
          owner: "DEV00001",
          name: null,
          balance: 2_500_000,
          notifications: [
            { id: 11, iban: "00000074574326571234", targetIban: "00000074111122223333", type: "wants", amount: 1200, targetName: "Lumi Vega", timestamp: Math.floor(Date.now() / 1000) - 3600 },
            { id: 12, iban: "00000074574326571234", targetIban: "00000074444455556666", type: "ask", amount: 350, targetName: "Frank Rossi", timestamp: Math.floor(Date.now() / 1000) - 86400 },
          ],
        },
        { id: 2, iban: "00000074999988887777", type: "player_shared", owner: "DEV00001", name: "Savings", balance: 42_000, notifications: [] },
        { id: 3, iban: "P000LS120000TG001234", type: "job", owner: "police", name: "LSPD", balance: 1_250_000, notifications: [] },
      ],
    }
  : undefined;

export const MOCK_BANK_HISTORY: BankHistoryResult | undefined = DEV
  ? {
      ok: true,
      history: Array.from({ length: 24 }, (_, i) => ({
        id: 100 - i,
        accountid: 1,
        type: (["withdraw", "deposit", "income", "outcome"] as const)[i % 4],
        amount: [6330, 1200, 760, 200][i % 4] * (1 + (i % 3)),
        timestamp: Math.floor(Date.now() / 1000) - i * 5400,
        targetIban: i % 2 ? "00000074111122223333" : null,
        name: ["Frank Rossi", "Lumi Vega", "Nia Brooks"][i % 3],
        actor: i % 3 === 0 ? "DEV00001" : null,
        balance: 48250 - i * 730,
        targetName: i % 2 ? "Lumi Vega · Savings" : null,
        channel: (["atm", "atm", "transfer", "transfer", "salary", "hospital"] as const)[i % 6],
        location: i % 4 < 2 ? "Legion Square ATM" : null,
        fee: i % 4 < 2 ? 42 : 0,
        note: i % 5 === 0 ? "Rent for March" : null,
      })),
    }
  : undefined;

export const MOCK_BANK_SHARED_USERS: BankSharedUsersResult | undefined = DEV
  ? { ok: true, users: [{ citizenid: "DEV00002", name: "Lumi Vega", perm: { can_withdraw: true, can_transfer: false, can_deposit: true, can_ask: false } }] }
  : undefined;

export const mockBankResult = (message?: string): BankResult | undefined => (DEV ? { ok: true, message } : undefined);

const HOUR = 3600 * 1000;
const MOCK_SIGNATURE = JSON.stringify({
  v: 1,
  w: 300,
  h: 100,
  s: [
    [28, 70, 34, 52, 42, 32, 50, 20, 56, 24, 56, 42, 52, 62, 46, 76, 44, 70, 52, 58, 64, 50, 76, 52, 82, 62, 80, 72, 72, 74],
    [96, 60, 108, 46, 118, 42, 124, 50, 120, 62, 128, 66, 140, 56, 150, 48, 158, 54, 160, 64, 170, 62, 184, 50, 196, 46, 204, 54, 210, 64],
    [214, 38, 226, 40, 240, 36, 254, 34, 266, 38],
  ],
});
const mockInvoice = (id: number, patch: Partial<BillingInvoice>): BillingInvoice => ({
  id,
  ref: `INV-DEV${String(id).padStart(3, "0")}`,
  senderType: "job",
  senderId: "mechanic",
  senderLabel: "Benny's Motorworks",
  issuerCitizenid: "DEV00003",
  issuerName: "Benny Ortiz",
  receiverCitizenid: "DEV00001",
  receiverName: "Jordan Hale",
  total: 0,
  status: "unpaid",
  items: [],
  photos: [],
  refundedAmount: 0,
  createdAt: Date.now() - id * HOUR,
  ...patch,
});

export const MOCK_BILLING_DATA: BillingDataPayload | undefined = DEV
  ? {
      ok: true,
      citizenid: "DEV00001",
      senders: [
        { type: "player", id: "DEV00001", label: "Jordan Hale", manager: true, commission: 0, vatRate: 0 },
        { type: "job", id: "police", label: "LSPD", manager: true, commission: 5, cancelAny: true, viewAll: true, vatRate: 18, color: "#2f69ff", prices: [{ label: "Speeding", price: 2500 }, { label: "Red light", price: 1200 }, { label: "Illegal parking", price: 400 }] },
      ],
      summary: { unpaidCount: 4, unpaidTotal: 7843, pendingCount: 2, overdueCount: 1, disputedCount: 1 },
      received: {
        hasMore: false,
        invoices: [
          mockInvoice(1, { senderType: "player", senderId: "DEV00002", senderLabel: "Lumi Vega", issuerName: "Lumi Vega", status: "pending", total: 300, photos: [mockPhoto("dinner")], items: [{ label: "Dinner split", price: 300, quantity: 1 }], note: "Last night at Bean Machine" }),
          mockInvoice(2, { total: 1593, subtotal: 1350, vatRate: 18, vat: 243, brandColor: "#ff9f0a", dueAt: Date.now() + 48 * HOUR, photos: [mockPhoto("invoice"), mockPhoto("invoice2")], items: [{ label: "Engine repair", price: 900, quantity: 1 }, { label: "Tyre", price: 150, quantity: 3 }] }),
          mockInvoice(3, { senderId: "ambulance", senderLabel: "Pillbox Medical", issuerName: "Dr. Ada Kim", total: 500, dueAt: Date.now() - 24 * HOUR, overdueAt: Date.now() - 24 * HOUR, overdueMode: "debt", penaltyMultiplier: 1.5, penalty: 250, amountDue: 750, items: [{ label: "Treatment", price: 500, quantity: 1 }] }),
          mockInvoice(6, {
            senderId: "cardealer",
            senderLabel: "Premium Deluxe Motorsport",
            issuerName: "Simeon Yetarian",
            total: 6000,
            paidAmount: 2000,
            amountDue: 4000,
            dueAt: Date.now() + 5 * 24 * HOUR,
            installments: [
              { seq: 1, amount: 2000, dueAt: Date.now() - 2 * 24 * HOUR, paidAt: Date.now() - 3 * 24 * HOUR, penalty: 0 },
              { seq: 2, amount: 2000, dueAt: Date.now() + 5 * 24 * HOUR, penalty: 0 },
              { seq: 3, amount: 2000, dueAt: Date.now() + 12 * 24 * HOUR, penalty: 0 },
            ],
            items: [{ label: "Karin Sultan", price: 6000, quantity: 1 }],
            requireSignature: true,
            signature: MOCK_SIGNATURE,
            signedAt: Date.now() - 3 * 24 * HOUR,
          }),
          mockInvoice(7, { senderId: "realestate", senderLabel: "Dynasty 8", issuerName: "Mia Reyes", status: "pending", total: 1200, requireSignature: true, items: [{ label: "Apartment lease", price: 1200, quantity: 1 }] }),
          mockInvoice(4, { status: "paid", total: 220, paidAt: Date.now() - 30 * HOUR, items: [{ label: "Oil change", price: 220, quantity: 1 }] }),
          mockInvoice(8, { senderId: "police", senderLabel: "LSPD", issuerCitizenid: "DEV00004", issuerName: "Officer Rhea Castillo", status: "disputed", total: 2500, dueAt: Date.now() + 2 * 24 * HOUR, items: [{ label: "Speeding", price: 2500, quantity: 1 }], dispute: { reason: "I was parked, the radar caught the car behind me", openedAt: Date.now() - 5 * HOUR } }),
          mockInvoice(9, { status: "refunded", total: 480, paidAmount: 480, refundedAmount: 480, paidAt: Date.now() - 50 * HOUR, refundedAt: Date.now() - 20 * HOUR, items: [{ label: "Brake pads", price: 480, quantity: 1 }], refunds: [{ id: 1, amount: 480, actorName: "Benny Ortiz", reason: "Wrong part fitted", createdAt: Date.now() - 20 * HOUR }] }),
          mockInvoice(10, {
            senderType: "ownable",
            senderId: "food_job_uwu",
            senderLabel: "Uwu Cafe",
            issuerName: "Kira Moss",
            status: "paid",
            total: 900,
            paidAmount: 900,
            refundedAmount: 300,
            paidAt: Date.now() - 70 * HOUR,
            refundedAt: Date.now() - 40 * HOUR,
            items: [{ label: "Party platter", price: 600, quantity: 1 }, { label: "Bubble tea", price: 100, quantity: 3 }],
            refunds: [
              { id: 2, amount: 200, actorName: "Kira Moss", reason: "Two drinks were missing", createdAt: Date.now() - 60 * HOUR },
              { id: 3, amount: 100, actorName: "Kira Moss", reason: null, createdAt: Date.now() - 40 * HOUR },
            ],
          }),
          mockInvoice(13, { senderType: "city", senderId: "city", senderLabel: "City Hall", issuerCitizenid: "city", issuerName: "City Hall", total: 1500, dueAt: Date.now() + 6 * 24 * HOUR, note: "City tax: Vehicle tax", items: [{ label: "Vehicle tax", price: 750, quantity: 2 }] }),
        ],
      },
      sent: {
        hasMore: false,
        invoices: [
          mockInvoice(5, { senderId: "police", senderLabel: "LSPD", issuerCitizenid: "DEV00001", issuerName: "Jordan Hale", receiverCitizenid: "DEV00009", receiverName: "Tony Mancini", total: 2500, items: [{ label: "Speeding", price: 2500, quantity: 1 }] }),
        ],
      },
      limits: { maxAmount: 1000000, maxItems: 20, maxQuantity: 99, defaultDueDays: 3, maxDueDays: 30, installmentsMax: 10, installmentMinDays: 1, signatures: true, disputeResolver: true, cityOfficial: true, refunds: true, disputes: true, paperItem: true },
    }
  : undefined;

/** Open disputes a resolver job sees. */
export const MOCK_BILLING_DISPUTES: BillingInvoice[] | undefined = DEV
  ? [
      mockInvoice(11, { senderType: "player", senderId: "DEV00005", senderLabel: "Dax Harlow", issuerCitizenid: "DEV00005", issuerName: "Dax Harlow", receiverCitizenid: "DEV00009", receiverName: "Tony Mancini", status: "disputed", total: 3200, items: [{ label: "Paint job", price: 3200, quantity: 1 }], dispute: { reason: "Half the car is still the old color", openedAt: Date.now() - 3 * HOUR } }),
      mockInvoice(12, { senderId: "ambulance", senderLabel: "Pillbox Medical", issuerName: "Dr. Ada Kim", receiverCitizenid: "DEV00010", receiverName: "Mira Quinn", status: "disputed", total: 1500, paidAmount: 500, amountDue: 1000, items: [{ label: "Surgery", price: 1500, quantity: 1 }], dispute: { reason: "I only got a bandage", openedAt: Date.now() - 26 * HOUR } }),
    ]
  : undefined;

/** Citizens a city official can look up. */
export const MOCK_BILLING_CITIZENS: BillingCitizen[] | undefined = DEV
  ? [
      { id: "DEV00009", name: "Tony Mancini" },
      { id: "DEV00010", name: "Mira Quinn" },
      { id: "DEV00002", name: "Lumi Vega" },
      { id: "DEV00011", name: "Otto Brandt" },
      { id: "DEV00012", name: "Kira Moss" },
    ]
  : undefined;

/** Open invoices of a looked-up citizen: Otto has none, the rest share a mixed set. */
export function mockCitizenDebts(citizenid: string): BillingCitizenDebtsPayload | undefined {
  if (!DEV) return undefined;
  const name = MOCK_BILLING_CITIZENS?.find((c) => c.id === citizenid)?.name ?? citizenid;
  if (citizenid === "DEV00011") return { ok: true, summary: { unpaidCount: 0, unpaidTotal: 0, pendingCount: 0, overdueCount: 0, disputedCount: 0 }, invoices: [] };
  const who = { receiverCitizenid: citizenid, receiverName: name };
  const invoices = [
    mockInvoice(301, { ...who, senderType: "city", senderId: "city", senderLabel: "City Hall", issuerCitizenid: "city", issuerName: "City Hall", total: 2000, dueAt: Date.now() - 2 * 24 * HOUR, overdueAt: Date.now() - 2 * 24 * HOUR, items: [{ label: "House tax", price: 2000, quantity: 1 }] }),
    mockInvoice(302, { ...who, senderId: "police", senderLabel: "LSPD", issuerName: "Officer Rhea Castillo", total: 2500, dueAt: Date.now() + 3 * 24 * HOUR, items: [{ label: "Speeding", price: 2500, quantity: 1 }] }),
    mockInvoice(303, { ...who, senderId: "ambulance", senderLabel: "Pillbox Medical", issuerName: "Dr. Ada Kim", status: "disputed", total: 800, items: [{ label: "Treatment", price: 800, quantity: 1 }], dispute: { reason: "Never went to the hospital", openedAt: Date.now() - 4 * HOUR } }),
    mockInvoice(304, { ...who, senderType: "player", senderId: "DEV00005", senderLabel: "Dax Harlow", issuerCitizenid: "DEV00005", issuerName: "Dax Harlow", status: "pending", total: 450, items: [{ label: "Paint touch-up", price: 450, quantity: 1 }] }),
  ];
  return { ok: true, summary: { unpaidCount: 3, unpaidTotal: 5300, pendingCount: 1, overdueCount: 1, disputedCount: 1 }, invoices };
}

export const MOCK_BILLING_NEARBY: BillingNearbyPlayer[] | undefined = DEV
  ? [
      { source: 12, name: "Lumi Vega" },
      { source: 27, name: "Tony Mancini" },
    ]
  : undefined;

export const MOCK_BILLING_PAY_OPTIONS: BillingPayOption[] | undefined = DEV
  ? [
      { id: "US0000000001", kind: "player_main", label: "Main", balance: 24500 },
      { id: "US0000000002", kind: "player_shared", label: "Savings" },
    ]
  : undefined;

export const MOCK_POS_SENDERS: BillingSender[] = DEV
  ? [
      { type: "job", id: "mechanic", label: "Benny's Motorworks", color: "#ff9f0a", vatRate: 18, commission: 10 },
      { type: "ownable", id: "12", label: "Bean Machine", color: "#36ff9f", vatRate: 8, commission: 5 },
    ]
  : [];

export const mockBillingResult = (message?: string): BillingResult | undefined => (DEV ? { ok: true, message } : undefined);

export const MOCK_BILLING_BUSINESSES: BillingBusiness[] | undefined = DEV
  ? [
      {
        type: "job",
        id: "police",
        label: "LSPD",
        color: "#2f69ff",
        logo: null,
        logoPending: null,
        logoRejected: false,
        listOnly: false,
        prices: [
          { label: "Speeding", price: 2500 },
          { label: "Red light", price: 1200 },
          { label: "Illegal parking", price: 400 },
        ],
        fromMenu: false,
        roles: { "0": { create: true }, "1": { create: true, viewAll: true, customCommission: true, commission: 8 } },
        members: [
          { key: "0", label: "Cadet" },
          { key: "1", label: "Officer" },
          { key: "2", label: "Sergeant" },
          { key: "3", label: "Chief" },
        ],
        vatRate: 18,
        commission: 5,
        commissionShared: false,
        commissionMax: 30,
        brandApproval: true,
      },
      {
        type: "ownable",
        id: "food_job_uwu",
        label: "Uwu Cafe",
        color: "#ff375f",
        listOnly: true,
        prices: [
          { label: "Bubble Tea", price: 45 },
          { label: "Cat Latte", price: 60 },
        ],
        fromMenu: true,
        menu: [
          { name: "bubble_tea", label: "Bubble Tea", price: 45, min: 20, max: 80, active: true },
          { name: "cat_latte", label: "Cat Latte", price: 60, min: 30, max: 120, active: true },
          { name: "mochi_ice_cream_with_extra_long_name", label: "Strawberry Mochi Ice Cream Deluxe", price: 35, min: 15, max: 50, active: false },
          { name: "watermelon_juice", label: "Watermelon Juice", price: 20, min: 20, max: 50, active: true },
          { name: "uwu_pizza", label: "Uwu Pizza", price: 80, min: 80, max: 200, active: true },
          { name: "vegetable_ramen", label: "Vegetable Ramen", price: 140, min: 70, max: 200, active: true },
        ],
        roles: {},
        members: [{ key: "DEV00005", label: "Kira Moss" }],
        vatRate: 10,
        commission: 20,
        commissionShared: true,
        commissionMax: 100,
        brandApproval: true,
      },
    ]
  : undefined;

export const MOCK_BILLING_STATS: BillingStats | undefined = DEV
  ? {
      issued: 42,
      paidCount: 35,
      revenue: 86400,
      vat: 15552,
      commission: 3120,
      openCount: 7,
      openTotal: 11800,
      staff: [
        { citizenid: "DEV00001", name: "Jordan Hale", issued: 18, revenue: 41200, commission: 2060 },
        { citizenid: "DEV00003", name: "Rhea Castillo", issued: 12, revenue: 30100, commission: 903 },
        { citizenid: "DEV00004", name: "Milo Novak", issued: 5, revenue: 15100, commission: 157 },
      ],
    }
  : undefined;

/** Dev stats that differ per period, so the Business tab transitions can be seen. */
export function mockBillingStatsFor(period: string): BillingStats | undefined {
  if (!MOCK_BILLING_STATS) return undefined;
  const scale = { day: 0.08, week: 1, month: 3.4, all: 9 }[period] ?? 1;
  const staff = MOCK_BILLING_STATS.staff.map((m) => ({ ...m, issued: Math.max(1, Math.round(m.issued * scale)), revenue: Math.round(m.revenue * scale), commission: Math.round(m.commission * scale) }));
  return {
    ...MOCK_BILLING_STATS,
    issued: Math.round(MOCK_BILLING_STATS.issued * scale),
    paidCount: Math.round(MOCK_BILLING_STATS.paidCount * scale),
    revenue: Math.round(MOCK_BILLING_STATS.revenue * scale),
    vat: Math.round(MOCK_BILLING_STATS.vat * scale),
    commission: Math.round(MOCK_BILLING_STATS.commission * scale),
    openCount: Math.round(MOCK_BILLING_STATS.openCount * scale),
    openTotal: Math.round(MOCK_BILLING_STATS.openTotal * scale),
    staff: period === "day" ? staff.slice(0, 1) : period === "all" ? [...staff, { citizenid: "DEV00006", name: "Nova Reyes", issued: 60, revenue: 99000, commission: 2970 }].sort((a, b) => b.revenue - a.revenue) : staff,
  };
}

/** Dev business invoices: a mixed list the filter and search can cut down. */
export function mockBusinessInvoices(filter: string, query: string) {
  const names = ["Tony Mancini", "Lumi Vega", "Kira Moss", "Dax Harlow", "Mira Quinn", "Otto Brandt"];
  const staff = ["Jordan Hale", "Rhea Castillo", "Milo Novak"];
  const statuses = ["paid", "unpaid", "paid", "pending", "cancelled", "paid", "declined", "disputed", "refunded"] as const;
  const all = Array.from({ length: 40 }, (_, i) =>
    mockInvoice(200 + i, { ref: `INV-${(4812 + i * 37).toString(36).toUpperCase()}`, senderId: "police", senderLabel: "LSPD", issuerCitizenid: `DEV0000${(i % 3) + 1}`, issuerName: staff[i % 3], receiverCitizenid: `DEV1${i}`, receiverName: names[i % names.length], status: statuses[i % statuses.length], refundedAmount: statuses[i % statuses.length] === "refunded" ? 250 + ((i * 731) % 4200) : statuses[i % statuses.length] === "paid" && i % 10 === 0 ? 100 : 0, total: 250 + ((i * 731) % 4200), items: [{ label: "Speeding", price: 250 + ((i * 731) % 4200), quantity: 1 }] })
  );
  const q = query.trim().toLowerCase();
  const searched = q ? all.filter((x) => x.receiverName.toLowerCase().includes(q) || x.issuerName.toLowerCase().includes(q) || x.ref.toLowerCase().includes(q)) : all;
  const group = (x: BillingInvoice) => (x.status === "paid" ? "paid" : x.status === "pending" || x.status === "unpaid" || x.status === "disputed" ? "open" : "closed");
  const counts = { all: searched.length, open: searched.filter((x) => group(x) === "open").length, paid: searched.filter((x) => group(x) === "paid").length, closed: searched.filter((x) => group(x) === "closed").length };
  return { ok: true, invoices: filter === "all" ? searched : searched.filter((x) => group(x) === filter), hasMore: false, counts };
}
