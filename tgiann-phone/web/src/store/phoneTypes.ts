import type { SplitLayout } from "@/lib/windows";
import type { CallSoundsMeta, ShowPhoneNearbyMeta, VideoCallsMeta } from "@/types/phone";
import { DEFAULT_CALL_SOUNDS, mergeCallSounds } from "@/lib/callSounds";
import { DEFAULT_TONE, type WallpaperTone } from "@/lib/wallpaperTone";
import type { ScreenRect } from "@/lib/homeIconRects";

export type LockState = "locked" | "pin" | "unlocked";

export type EmojiTab = "emoji" | "tgiAvatar" | "gif" | "sticker";

export type LockEditorStart = { id: string; target: "lock" | "home" } | { add: true };

export interface PhoneState {
  open: boolean;
  /** Lifted from the pocket just enough for the pulse (no focus); opening brings it all the way up. */
  peek: boolean;
  lockState: LockState;
  /** null = no passcode set, swipe unlocks directly */
  pin: string | null;
  phoneNumber: string | null;
  /** Inserted SIM card (SIM mode); disabled = outdated copy, no service until swapped. */
  sim: { number: string; disabled: boolean } | null;
  /** Fixed domain for phone account emails (config.emailDomain). */
  emailDomain: string;
  /** Email of the phone's account (set when the phone state is ready). */
  accountEmail: string | null;
  /** Set when another phone logged into this phone's account — shows the locked screen. */
  deviceLockedBy: string | null;
  /** Locked phone has a SIM card inside (Eject SIM is offered). */
  lockedHasSim: boolean;
  /** Owner marked this device as lost: the lock screen shows the message and a call button. */
  lostMode: { message: string; number?: string } | null;
  /** App currently open over the home screen. */
  activeApp: string | null;
  /** Icon rect (screen units) the app launch zoom grows from; null = zoom from the screen center. */
  launchOrigin: ScreenRect | null;
  /** Backgrounded apps, most-recent first. */
  recentApps: string[];
  appSwitcherOpen: boolean;
  /** Home grid rearrange mode (long-press, icons jiggle). */
  homeEditMode: boolean;
  /** Folder overlay currently open on the home screen. */
  openFolderId: string | null;
  /** "Add Apps" sheet (edit mode + button in the status bar). */
  addAppSheetOpen: boolean;
  /** Home screen app search (Search pill above the dock). */
  homeSearchOpen: boolean;
  /** Widget gallery sheet (edit mode > Edit > Add Widget). */
  widgetGalleryOpen: boolean;
  /** Icon appearance sheet (edit mode > Edit > Customize). */
  iconCustomizeOpen: boolean;
  /** Home screen page currently shown (set when a page swipe settles). */
  homePage: number;
  /** Adaptive content color derived from the wallpaper. */
  wallpaperTone: WallpaperTone;
  /** Ringtone list from config (Settings > Sounds). */
  ringtones: { id: string; label: string }[];
  /** Message tone list from config (per-contact message tone). */
  textTones: { id: string; label: string }[];
  /** Lowercase substrings blocked in avatar/image urls (config.avatarUrlBlacklist). */
  avatarUrlBlacklist: string[];
  /** Job lines (admin panel): their label names the number everywhere, pinned ones lead the contacts list. */
  fixedLines: { number: string; label: string; pinned?: boolean }[];
  /** Job line whose messages this player answers (Messages app line tab), null when none. */
  lineInbox: { number: string; label: string } | null;
  /** Recording length limit (config.voiceRecorder.maxSeconds). */
  voiceMaxSeconds: number;
  /** config.videoCalls as the UI needs it. */
  videoCalls: VideoCallsMeta;
  /** config.showPhoneNearby as the UI needs it. */
  showPhoneNearby: ShowPhoneNearbyMeta;
  /** config.locationSharing: players may share where they are (Find people, location cards, TDrop). */
  locationSharing: boolean;
  /** config.numberMinLength: the shortest number dialing, messages and contacts accept (the longest is 15). */
  numberMinLength: number;
  /** config.calls.sounds (on/off, file, volume per call sound effect). */
  callSounds: CallSoundsMeta;
  /** Script version shown in Settings > General. */
  version: string;
  /** Carrier name from config. */
  simOperator: string;
  /** Inventory picture folder (config.itemImageUrl), <itemName>.png. */
  itemImageUrl: string;
  /** Test panel beside the phone in game builds (config.devPanel). */
  devPanel: boolean;
  /** Apps whose backing resource is missing (bank without tgiann-bank): kept off the home screen. */
  unavailableApps: string[];
  /** SIM card system on (config.simCard.active) — no SIM means no number. */
  simEnabled: boolean;
  /** Phone repositioning mode (Settings > Display > Move Phone). */
  movingPhone: boolean;
  /** This player's face is registered on the account — TGI Face scans succeed. */
  tgiFaceMatch: boolean;
  /** Face scan succeeded on the lock screen — the next swipe up skips the pin pad. */
  faceUnlockReady: boolean;
  /** Lock screen editor (gallery of lock screens and their customizing) is up. */
  lockEditorOpen: boolean;
  /** Settings opened the editor straight on one screen (or Add New Wallpaper); closing it returns there. */
  lockEditorStart: LockEditorStart | null;
  /** A long press asked for the editor: the pin pad opens it instead of unlocking. */
  lockEditAfterPin: boolean;
  /** Whole phone hidden for a beat (camera photo — the screenshot must not contain the UI). */
  hideUi: boolean;
  /** Camera landscape mode — the whole phone frame rotates 90°. */
  cameraLandscape: boolean;
  /** Game-wide emoji panel beside the phone (lib/emojiPicker owns the target field). */
  emojiPickerOpen: boolean;
  /** Which tabs the opener takes: emoji into its text, TGI Avatar / GIF / sticker as a card it sends. */
  emojiPickerTabs: { emoji: boolean; media: boolean };
  emojiPickerTab: EmojiTab;
  /** Hold-to-look key is down: the mouse turns the game camera, the phone ignores the pointer. */
  lookHold: boolean;
  /** Phone flashlight is lit (in game, seen by nearby players too). */
  flashlight: boolean;
  /** The player unfolded the phone; selectUnfolded says whether the large screen is showing right now. */
  unfolded: boolean;
  /** The hinge is moving: true = folding, false = unfolding, null = at rest. */
  foldClosing: boolean | null;
  /** Two app windows side by side on the large screen; activeApp is the focused one. */
  split: SplitLayout | null;
}

export const initialState: PhoneState = {
  open: __PHONE_MOCK__,
  peek: false,
  lockState: "locked",
  pin: null,
  phoneNumber: null,
  sim: null,
  emailDomain: "tgi.mail",
  accountEmail: null,
  deviceLockedBy: null,
  lockedHasSim: false,
  lostMode: null,
  activeApp: null,
  launchOrigin: null,
  recentApps: [],
  unfolded: false,
  foldClosing: null,
  split: null,
  appSwitcherOpen: false,
  homeEditMode: false,
  openFolderId: null,
  addAppSheetOpen: false,
  homeSearchOpen: false,
  widgetGalleryOpen: false,
  iconCustomizeOpen: false,
  homePage: 0,
  wallpaperTone: DEFAULT_TONE,
  ringtones: [],
  textTones: [],
  avatarUrlBlacklist: [],
  fixedLines: [],
  lineInbox: null,
  voiceMaxSeconds: 600,
  videoCalls: { active: true, maxParticipants: 4, effects: { active: true, fps: 10 }, quality: { width: 640, height: 360, fps: 20, maxBitrate: 800000 } },
  showPhoneNearby: { active: true },
  locationSharing: true,
  numberMinLength: 3,
  callSounds: DEFAULT_CALL_SOUNDS,
  version: "",
  simOperator: "TgiCell",
  itemImageUrl: "",
  unavailableApps: [],
  devPanel: false,
  simEnabled: false,
  movingPhone: false,
  tgiFaceMatch: false,
  faceUnlockReady: false,
  lockEditorOpen: false,
  lockEditorStart: null,
  lockEditAfterPin: false,
  hideUi: false,
  cameraLandscape: false,
  emojiPickerOpen: false,
  emojiPickerTabs: { emoji: true, media: false },
  emojiPickerTab: "emoji",
  lookHold: false,
  flashlight: false,
};

export type PhoneMeta = { ringtones?: { id: string; label: string }[]; textTones?: { id: string; label: string }[]; version?: string; simOperator?: string; simEnabled?: boolean; avatarUrlBlacklist?: string[]; fixedLines?: { number: string; label: string; pinned?: boolean }[]; lineInbox?: { number: string; label: string } | false; voiceMaxSeconds?: number; videoCalls?: VideoCallsMeta; showPhoneNearby?: ShowPhoneNearbyMeta; locationSharing?: boolean; numberMinLength?: number; callSounds?: Partial<CallSoundsMeta>; itemImageUrl?: string; unavailableApps?: string[]; devPanel?: boolean };

export const applyMeta = (s: PhoneState, p: PhoneMeta) => {
  if (p.ringtones) s.ringtones = p.ringtones;
  if (p.textTones) s.textTones = p.textTones;
  if (p.version) s.version = p.version;
  if (p.simOperator) s.simOperator = p.simOperator;
  if (typeof p.simEnabled === "boolean") s.simEnabled = p.simEnabled;
  if (p.avatarUrlBlacklist) s.avatarUrlBlacklist = p.avatarUrlBlacklist;
  if (p.fixedLines) s.fixedLines = p.fixedLines;
  if (p.lineInbox !== undefined) s.lineInbox = p.lineInbox || null;
  if (p.voiceMaxSeconds) s.voiceMaxSeconds = p.voiceMaxSeconds;
  if (p.videoCalls) s.videoCalls = p.videoCalls;
  if (p.showPhoneNearby) s.showPhoneNearby = p.showPhoneNearby;
  if (typeof p.locationSharing === "boolean") s.locationSharing = p.locationSharing;
  if (typeof p.numberMinLength === "number") s.numberMinLength = p.numberMinLength;
  if (p.callSounds) s.callSounds = mergeCallSounds(p.callSounds);
  if (typeof p.itemImageUrl === "string") s.itemImageUrl = p.itemImageUrl;
  if (p.unavailableApps) s.unavailableApps = p.unavailableApps;
  if (typeof p.devPanel === "boolean") s.devPanel = p.devPanel;
};
