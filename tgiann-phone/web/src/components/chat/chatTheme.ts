/** Look of the shared chat screens. Every value has a default (the Messages
 *  app look); an app overrides any part through `ChatAdapter.theme`.
 *  Sizes are phone units (u). */
export interface ChatTheme {
  colors: {
    bg: string;
    /** Solid header bar ("avatarCenter"); the "title" header fades into `bg` instead. */
    headerBg: string;
    /** Hairline under the header and above the compose bar ("transparent" = none). */
    headerBorder: string;
    inputBarBorder: string;
    headerText: string;
    /** Round header buttons (back pill). */
    headerButton: string;
    headerButtonText: string;
    text: string;
    muted: string;
    /** Raised surfaces: new-messages pill, edit bar. */
    card: string;
    ownBubble: string;
    ownText: string;
    otherBubble: string;
    otherText: string;
    /** Time and "Viewed" under bubbles. */
    timestamp: string;
    /** Day divider and intro line. */
    divider: string;
    /** Area behind the compose field. */
    inputBar: string;
    inputBg: string;
    inputText: string;
    /** null = the browser's placeholder color at 60%. */
    placeholder: string | null;
    inputIcon: string;
    /** Chip behind the in-field icons ("transparent" = bare icons). */
    inputIconBg: string;
    /** Round attach button beside the field (attachPlacement "outside"). */
    attachBg: string;
    attachIcon: string;
    accent: string;
    sendBg: string;
    sendIcon: string;
    unreadBadge: string;
    unreadText: string;
    onlineDot: string;
    rowName: string;
    rowPreview: string;
    rowTime: string;
    /** "…" button veil on own / other bubbles, and its icon. */
    actionVeilOwn: string;
    actionVeilOther: string;
    actionIconOwn: string;
    actionIconOther: string;
    /** Shared cards: secondary text and the save button fill. */
    cardMutedOwn: string;
    cardMutedOther: string;
    cardActionOwn: string;
    cardActionOther: string;
    /** Attach panel surface and its round tiles. */
    sheetBg: string;
    sheetTile: string;
  };
  shape: {
    ownRadius: number;
    otherRadius: number;
    /** Radius of the joined corner inside a sender streak. */
    groupedCorner: number;
    /** Last bubble of a streak gets a small corner on the sender side. */
    bubbleTail: boolean;
    bubbleMaxWidth: number;
    mediaRadius: number;
    cardRadius: number;
    inputRadius: number;
  };
  header: {
    /** "bar": solid bar with a hairline, back, left-aligned avatar + name + handle, actions on the right. */
    layout: "title" | "avatarCenter" | "bar";
    /** "plain": bare chevron glyph without a button chip. */
    back: "chevron" | "pill" | "plain";
    /** Height reserved above the first message (and where the banner starts). */
    height: number;
  };
  row: {
    height: number;
    avatarSize: number;
    avatarInitial: number;
    gap: number;
    nameSize: number;
    nameWeight: number;
    previewSize: number;
    previewLines: 1 | 2;
    timeSize: number;
    timeFormat: "clock" | "date";
    showUnreadBadge: boolean;
    showOnlineDot: boolean;
  };
  bubble: {
    /** "group": time under the last bubble of a streak; "each": under every bubble. */
    time: "group" | "each";
    timeSize: number;
    /** "Viewed" under the latest own message the other side has seen. */
    showViewed: boolean;
    /** Avatar beside the last incoming bubble of a streak. */
    showSenderAvatar: boolean;
    fontSize: number;
    lineHeight: number;
    fontWeight: number;
    padX: number;
    padY: number;
    /** Vertical padding of every message row. */
    rowPad: number;
    /** Space between a bubble and its time line. */
    timeGap: number;
  };
  input: {
    placeholderKey: string;
    attachButton: "plus" | "none";
    /** "inside": in the field's left end; "outside": round button left of the field. */
    attachPlacement: "inside" | "outside";
    /** "outside": round button right of the field; "inside": inside the field's right end. */
    sendPlacement: "outside" | "inside";
    sendIcon: "outline" | "solid";
    /** "typing": the send button shows only while there is text (the gallery icon takes its place otherwise). */
    sendVisibility: "always" | "typing";
    barHeight: number;
    barPadTop: number;
    barPadX: number;
    fieldHeight: number;
    fieldPadX: number;
    fieldGap: number;
    fontSize: number;
    iconBox: number;
    iconSize: number;
    sendSize: number;
  };
}

type DeepPartial<T> = { [K in keyof T]?: T[K] extends object ? Partial<T[K]> : T[K] };

export type ChatThemeOverride = DeepPartial<ChatTheme>;

/** Static override, or one per phone theme. */
export type ChatThemeInput = ChatThemeOverride | ((dark: boolean) => ChatThemeOverride);
