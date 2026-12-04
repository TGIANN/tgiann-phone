import { setLbCompat } from "@/components/compat/lbCompatStore";
import type { LbPopUpInput } from "@/components/compat/lbTypes";
import { openSheet, type ChatCardKind, type ContactPick } from "@/components/customApp/hostStore";
import { postToFrames } from "@/components/customApp/frameRegistry";
import type { ChatAttachment, PhoneContact } from "@/types/phone";
import type { MediaPickKind } from "@/components/MediaPickerSheet";

type AnyRecord = Record<string, unknown>;

export interface LbButtonData {
  title?: string;
  color?: "red" | "blue";
  disabled?: boolean;
  bold?: boolean;
  cb?: () => void;
}

export interface LbMenuData {
  title?: string;
  description?: string;
  vertical?: boolean;
  input?: AnyRecord;
  inputs?: AnyRecord[];
  buttons?: LbButtonData[];
}

export interface PhotoData {
  id: number;
  src: string;
  timestamp: number;
  isVideo: boolean;
}

let nextMenuId = -1;
const warned = new Set<string>();

export function warnUnsupported(what: string) {
  if (warned.has(what)) return;
  warned.add(what);
  console.warn(`[tgiann-phone] custom apps: ${what} is not supported yet`);
}

export const asRecord = (v: unknown): AnyRecord =>
  typeof v === "object" && v !== null ? (v as AnyRecord) : {};
export const str = (v: unknown) =>
  typeof v === "string" ? v : typeof v === "number" ? String(v) : undefined;
const num = (v: unknown) =>
  typeof v === "number" && Number.isFinite(v) ? v : undefined;

function mapInput(appId: string, raw: AnyRecord): LbPopUpInput {
  const type =
    raw.type === "password" || raw.type === "number" ? raw.type : "text";
  const onChange = raw.onChange;
  return {
    placeholder: str(raw.placeholder),
    value: str(raw.value) ?? str(raw.defaultValue),
    type,
    minCharacters: num(raw.minCharacters),
    maxCharacters: num(raw.maxCharacters) ?? num(raw.maxLength),
    onChange:
      typeof onChange === "function"
        ? (value) => (onChange as (value: string) => void)(value)
        : onChange === true
          ? (value) => postToFrames(appId, { type: "popUpInputChanged", value })
          : undefined,
  };
}

const mapButtons = (buttons: LbButtonData[]) =>
  buttons.map((b) => ({
    title: str(b?.title) ?? "",
    color: b?.color,
    disabled: b?.disabled === true,
    bold: b?.bold === true,
  }));

/** Shows the popup; resolves with the pressed button index (0-based). */
export function showPopUp(appId: string, data: LbMenuData): Promise<number> {
  const buttons = Array.isArray(data?.buttons) ? data.buttons : [];
  const inputs = Array.isArray(data?.inputs)
    ? data.inputs
    : data?.input
      ? [data.input]
      : [];
  return new Promise((resolve) => {
    setLbCompat({
      popUp: {
        id: nextMenuId--,
        title: str(data?.title) ?? "",
        description: str(data?.description),
        vertical: data?.vertical === true,
        inputs: inputs.map((input) => mapInput(appId, asRecord(input))),
        buttons: mapButtons(buttons),
        onResult: resolve,
      },
    });
  });
}

/** Shows the action sheet; resolves with the picked index, or undefined when cancelled. */
export function showContextMenu(data: LbMenuData): Promise<number | undefined> {
  const buttons = Array.isArray(data?.buttons) ? data.buttons : [];
  return new Promise((resolve) => {
    setLbCompat({
      menu: {
        id: nextMenuId--,
        title: str(data?.title),
        buttons: mapButtons(buttons),
        onResult: resolve,
      },
    });
  });
}

export const runButton = (
  buttons: LbButtonData[] | undefined,
  index: number | undefined,
) => {
  const button =
    index === undefined || !Array.isArray(buttons) ? undefined : buttons[index];
  if (typeof button?.cb === "function") button.cb();
};

function toContactPick(contact: PhoneContact): ContactPick {
  const [firstname, ...rest] = contact.name.split(" ");
  return {
    number: contact.number,
    name: contact.name,
    firstname,
    lastname: rest.join(" ") || undefined,
    avatar: contact.avatarUrl,
    email: contact.email,
    company: contact.company,
    favourite: contact.favorite,
  };
}

/** Contact picker sheet; resolves null when dismissed. */
export function pickContact(allowNumber: boolean): Promise<ContactPick | null> {
  return new Promise((resolve) => {
    openSheet({
      kind: "contact",
      allowNumber,
      onPick: (c) => resolve(c),
      onCancel: () => resolve(null),
    });
  });
}

export const contactFromPhone = toContactPick;

/** Gallery picker sheet (photos, videos or both); resolves the picked items, null when dismissed. */
export function pickGallery(
  multi: boolean,
  media: MediaPickKind = "image",
): Promise<PhotoData[] | null> {
  return new Promise((resolve) => {
    openSheet({
      kind: "gallery",
      multi,
      media,
      onDone: (urls, types) =>
        resolve(
          urls.map((src, i) => ({
            id: -(i + 1),
            src,
            timestamp: Date.now(),
            isVideo: types[i] === "video",
          })),
        ),
      onCancel: () => resolve(null),
    });
  });
}

/** Color picker sheet: `onChange` on every change, resolves the final color when it closes. */
export function pickColor(
  initial: string,
  onChange?: (color: string) => void,
): Promise<string> {
  let latest = initial;
  return new Promise((resolve) => {
    openSheet({
      kind: "color",
      initial,
      onChange: (color) => {
        latest = color;
        onChange?.(color);
      },
      onClose: () => resolve(latest),
    });
  });
}

/** Note, voice memo or location picker sheet (chat apps); resolves the message card, null when dismissed. */
export function pickChatCard(card: ChatCardKind): Promise<ChatAttachment | null> {
  return new Promise((resolve) => {
    openSheet({ kind: "card", card, onPick: resolve, onCancel: () => resolve(null) });
  });
}

/** Voice message recorder sheet (chat apps); resolves the "voice" card, null when cancelled. */
export function recordVoiceMessage(): Promise<ChatAttachment | null> {
  return new Promise((resolve) => {
    openSheet({ kind: "voiceRecord", onDone: resolve, onCancel: () => resolve(null) });
  });
}
