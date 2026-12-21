import type { TgiFaceEntry, IconStyle, IconVariant, MotionLevel, PhoneTheme, VolumeKey, GlassQuality } from "@/store/settingsSlice";
import type { HomeItem } from "@/lib/homeLayout";
import type { PhoneNotification } from "@/store/notifSlice";
import type { AppConfigPayload } from "@/types/apps";

export interface LoadUiDataPayload {
  moneyLocale?: string;
  moneyCurrency?: string;
  /** Decimals of amounts that are not whole; none from a tgiann-lib older than 5.7 */
  moneyDecimals?: number;
  lang?: Record<string, string>;
  currentLang?: string;
  languages?: string[];
  emailDomain?: string;
  ringtones?: { id: string; label: string }[];
  version?: string;
  simOperator?: string;
  simEnabled?: boolean;
  textTones?: { id: string; label: string }[];
  avatarUrlBlacklist?: string[];
  fixedLines?: FixedLineEntry[];
  lineInbox?: { number: string; label: string } | false;
  voiceMaxSeconds?: number;
  videoCalls?: VideoCallsMeta;
  showPhoneNearby?: ShowPhoneNearbyMeta;
  locationSharing?: boolean;
  numberMinLength?: number;
  callSounds?: Partial<CallSoundsMeta>;
  itemImageUrl?: string;
  unavailableApps?: string[];
  devPanel?: boolean;
  appConfig?: AppConfigPayload;
}

/** Where a contact is saved: follows the SIM, the physical phone or the mail account. */
export type ContactStore = "sim" | "phone" | "account";

export interface PhoneContact {
  id: number;
  store: ContactStore;
  name: string;
  number: string;
  favorite: boolean;
  /** Custom photo saved on this contact, else the person's shared profile photo. */
  avatarUrl?: string;
  /** avatarUrl is the custom photo (removing it falls back to their own photo). */
  customAvatar?: boolean;
  birthday?: string;
  company?: string;
  email?: string;
  pronouns?: string;
  ringtoneId?: string;
  texttoneId?: string;
  notes?: string;
}

/** Who sees the account photo on their phone. */
export type PhotoSharing = "everyone" | "off";

export interface ContactsListResult {
  ok?: boolean;
  contacts?: PhoneContact[];
}

export interface ContactSaveResult {
  ok?: boolean;
  contact?: PhoneContact;
  error?: string;
  /** The number was already saved: that contact took the changes. */
  merged?: boolean;
  /** The edited contact folded into the one that already had the number. */
  removedId?: number;
}

/** Shared card inside a message: a contact, a note, a voice memo or a map point. */
export type ChatAttachment =
  | { type: "contact"; name: string; number: string; avatarUrl?: string }
  | { type: "note"; title: string; body: string }
  | { type: "voice"; name: string; url: string; duration: number }
  | { type: "location"; kind?: "location"; x: number; y: number; label?: string }
  /** GIPHY GIF or sticker (transparent, shown without a bubble). */
  | { type: "gif" | "sticker"; url: string }
  /** Money card, written by the server only: sent money, or a request the other side pays with one tap. */
  | { type: "money"; mode: "send" | "request"; status: "paid" | "pending" | "declined" | "cancelled"; amount: number; note?: string };

/** One chat message (Messenger core — shared by sms and future chat apps). */
export interface ChatMessage {
  id: number;
  conversationId: number;
  /** Sender address (sms: raw phone number). */
  sender: string;
  body?: string;
  /** Image urls, one message can carry several. */
  media?: string[];
  attachment?: ChatAttachment;
  /** Epoch ms. */
  time: number;
  editedAt?: number;
  /** Content removed by the sender, the placeholder stays. */
  deleted?: boolean;
  /** UI only: id of the last message folded into this photo bundle. */
  lastId?: number;
}

export interface ChatConversation {
  id: number;
  /** The other member's address. */
  address: string;
  lastMessage?: ChatMessage;
  unread: number;
  time: number;
  /** Message request the viewer has not answered yet (apps with requests, e.g. Kiwitter DMs). */
  request?: boolean;
  /** Request the viewer declined. */
  declined?: boolean;
  /** Highest message id the other member has seen (apps with read receipts, e.g. Kiwitter "Viewed"). */
  peerReadId?: number;
  /** Notifications off until this time (ms), -1 = always. */
  mutedUntil?: number;
  /** Kept at the top of the list. */
  pinned?: boolean;
}

export interface ChatConversationsResult {
  ok?: boolean;
  /** Caller's own address inside the app. */
  address?: string;
  conversations?: ChatConversation[];
  hasMore?: boolean;
}

export interface ChatMessagesResult {
  ok?: boolean;
  messages?: ChatMessage[];
  hasMore?: boolean;
}

export interface ChatSendResult {
  ok?: boolean;
  message?: ChatMessage;
  /** Refusal lang key (Kiwitter: blocked, request declined). */
  error?: string;
}

/** "failed" only exists on the phone: the network could not place the call (operator message). */
export type PhoneCallStatus = "ringing" | "active" | "voicemail" | "ended" | "failed";
export type PhoneCallEndReason = "ended" | "cancelled" | "declined" | "noAnswer" | "missed" | "taken";
export type PhoneCallParticipantState = "ringing" | "joined" | "left" | "declined" | "missed" | "blocked";

export interface PhoneCallParticipantView {
  number: string;
  state: PhoneCallParticipantState;
  muted: boolean;
  hold: boolean;
  speaker: boolean;
  /** Camera on: they stream video to the others. */
  video: boolean;
  source?: number;
  /** Photo this phone shows for them: its custom contact photo, else their shared profile photo. */
  avatarUrl?: string;
}

/** Live call as this phone sees it (NUI "callState"). */
export interface PhoneCallView {
  id: number;
  status: PhoneCallStatus;
  owner?: string;
  /** This phone's number in the call. */
  me?: string;
  direction?: "incoming" | "outgoing";
  /** This phone rings for an invite into a live group call: who added it and how many are talking. */
  invite?: { by: string; count: number };
  participants?: PhoneCallParticipantView[];
  startedAt?: number;
  answeredAt?: number;
  endedAt?: number;
  endReason?: PhoneCallEndReason;
  /** Label of the dialed fixed line (police, ambulance...). */
  fixedLine?: string;
  /** Job line member's view: the caller's number as shown (an alias when the line hides it) and its name or "Caller". */
  lineCaller?: { number: string; label: string };
  recording?: { by: string };
  /** Why the network refused (status "failed"). */
  failReason?: "unavailable" | "busy";
  /** The phone was already open when this state arrived (ring goes to the pulse). */
  phoneWasOpen?: boolean;
  /** This player is dead and the server config blocks answering. */
  answerBlocked?: boolean;
  /** Placed as a video call: cameras turn on when it connects. */
  video?: boolean;
  /** Nobody answered: the greeting plays, then the message is recorded. */
  voicemail?: { recording: boolean };
}

export interface ShowPhoneNearbyMeta {
  active: boolean;
  /** config.debug: each step is logged to the F8 console. */
  debug?: boolean;
}

export interface VideoCallsMeta {
  active: boolean;
  maxParticipants: number;
  effects: { active: boolean; fps: number };
  quality: { width: number; height: number; fps: number; maxBitrate: number };
}

export type CallSoundKey = "ringback" | "connect" | "ended" | "busy" | "operatorBusy" | "operatorUnavailable" | "voicemailGreeting" | "voicemailBeep";

/** config.calls.sounds entry: file is the name inside sounds/ without .ogg, volume multiplies the ringtone volume. */
export interface CallSoundEntry {
  active: boolean;
  file: string;
  volume: number;
}

export type CallSoundsMeta = Record<CallSoundKey, CallSoundEntry> & { ringtone: { active: boolean; volume: number } };

/** One recents row (tgiann_phone_calls). */
export interface PhoneCallLog {
  id: number;
  /** The other side. */
  number: string;
  direction: "incoming" | "outgoing" | "missed" | "blocked";
  /** Epoch ms. */
  time: number;
  /** Seconds talked (missed: seconds it rang). */
  duration?: number;
  recordingUrl?: string;
}

/** Fixed line pinned in the contacts list (police, ambulance...). */
export interface FixedLineEntry {
  number: string;
  label: string;
  /** Leads the contacts list (an unpinned line still names its number in calls and messages). */
  pinned?: boolean;
}

export interface CallActionResult {
  ok?: boolean;
  error?: string;
}

/** A message left on this phone's answering machine. */
export interface PhoneVoicemail {
  id: number;
  /** Who left it. */
  number: string;
  url: string;
  /** Ms. */
  duration: number;
  /** Epoch ms. */
  time: number;
  listened: boolean;
}

export interface VoicemailsResult {
  ok?: boolean;
  voicemails?: PhoneVoicemail[];
  hasMore?: boolean;
}

export interface CallsRecentResult {
  ok?: boolean;
  calls?: PhoneCallLog[];
  hasMore?: boolean;
  blocked?: string[];
}

/** SIM card item in the player inventory (no number = blank SIM). */
export interface SimItem {
  slot: number;
  number?: string;
  generation?: number;
  /** Outdated copy (replaced at the store) — inserting it gives no service. */
  disabled?: boolean;
}

export interface SimListResult {
  ok?: boolean;
  sims?: SimItem[];
}

export interface SimActionResult {
  ok?: boolean;
  number?: string;
  error?: string;
  sim?: SimStatePayload;
}

/** Inserted SIM card as the server sees it. */
export interface SimStatePayload {
  number: string;
  disabled: boolean;
}

export interface PhoneSettingsPayload {
  pin?: string | null;
  language?: string;
  theme?: PhoneTheme;
  lockScreens?: unknown;
  lockScreenId?: string;
  hideNotifContentOnLock?: boolean;
  motionLevel?: MotionLevel;
  glassQuality?: GlassQuality;
  blurEffects?: boolean;
  showKeyHints?: boolean;
  tgiKey?: unknown;
  volumeButtonsRinger?: boolean;
  streamerMode?: Partial<Record<string, boolean>>;
  frameColor?: string;
  pulsePet?: { id?: string; name?: string };
  appOrder?: string[];
  homeLayout?: HomeItem[];
  hiddenApps?: string[];
  hiddenWidgets?: string[];
  dockApps?: string[];
  brightness?: number;
  phoneScale?: number;
  phonePos?: { right: number; bottom: number };
  volumes?: Record<VolumeKey, number>;
  vibration?: boolean;
  appNotifPrefs?: Record<string, boolean>;
  appNotifOptions?: Record<string, { sound: boolean; badge: boolean; muted: string[] }>;
  flightMode?: boolean;
  doNotDisturb?: boolean;
  dndAllowCalls?: string;
  dndRepeatedCalls?: boolean;
  tDropEnabled?: boolean;
  ringtoneId?: string;
  tgiFaces?: TgiFaceEntry[];
  iconStyle?: IconStyle;
  iconVariant?: IconVariant;
  iconTint?: string;
  showAppLabels?: boolean;
  profileName?: string;
  avatarUrl?: string;
  /** Saved TGI Avatar code, kept apart from the avatar so it stays editable. */
  tgiAvatar?: string;
  photoSharing?: PhotoSharing;
  contactStore?: ContactStore;
  mapsShowPlaces?: boolean;
  mapsHiddenCategories?: string[];
}

export interface PhoneStatePayload {
  status: "setup" | "locked" | "ready";
  lockedBy?: string;
  email?: string;
  phoneNumber?: string;
  /** Inserted SIM card (SIM mode). */
  sim?: SimStatePayload | null;
  /** This player's face is registered on the account. */
  tgiFaceMatch?: boolean;
  settings?: PhoneSettingsPayload;
  notifications?: PhoneNotification[];
  /** Full contact list, shipped once with the state (deltas keep it fresh). */
  contacts?: PhoneContact[];
  /** Ready accounts: false = the setup wizard was left after the account step and resumes there. */
  setupDone?: boolean;
  /** Locked phones: a SIM card is inside (the locked screen offers Eject SIM). */
  hasSim?: boolean;
  /** Explicit app install choices of the account (absent ids follow the default rule). */
  appInstalls?: Record<string, boolean>;
  /** This device is in Lost Mode (Find devices): message + number on the lock screen. */
  lostMode?: { message: string; number?: string } | null;
}

export interface TgiFaceCallbackResult {
  ok?: boolean;
  error?: string;
  tgiFaces?: TgiFaceEntry[];
}
