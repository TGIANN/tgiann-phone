import { useSyncExternalStore } from "react";
import type { LaunchMotion } from "@/components/launchMotion";
import type { MediaPickKind } from "@/components/MediaPickerSheet";
import type { ChatAttachment } from "@/types/phone";

/** Launch window a custom app is presented in: its iframe layers attach to the same motion. */
export interface LaunchSlot {
  motion: LaunchMotion;
  isPresent: boolean;
}

export interface ContactPick {
  number: string;
  name?: string;
  firstname?: string;
  lastname?: string;
  avatar?: string;
  email?: string;
  company?: string;
  favourite?: boolean;
}

export type HostSheet =
  | {
      kind: "contact";
      allowNumber: boolean;
      onPick: (contact: ContactPick) => void;
      onCancel: () => void;
    }
  | {
      kind: "gallery";
      multi: boolean;
      media: MediaPickKind;
      onDone: (urls: string[], types: ("image" | "video")[]) => void;
      onCancel: () => void;
    }
  | {
      kind: "color";
      initial: string;
      onChange: (color: string) => void;
      onClose: () => void;
    }
  | {
      /** tgiann extension for chat apps: a note, a Voice Recorder memo or a map point, as a message card. */
      kind: "card";
      card: ChatCardKind;
      onPick: (attachment: ChatAttachment) => void;
      onCancel: () => void;
    }
  | {
      /** tgiann extension for chat apps: records a voice message with the phone's capture. */
      kind: "voiceRecord";
      onDone: (attachment: ChatAttachment) => void;
      onCancel: () => void;
    };

export type ChatCardKind = "note" | "voice" | "location";

interface HostState {
  /** componentsLoaded reached in the app's current document. */
  loaded: Record<string, boolean>;
  slots: Record<string, LaunchSlot>;
  /** Apps that hid the home indicator with components.setHomeIndicatorVisible(false). */
  indicatorHidden: Record<string, boolean>;
  sheet: HostSheet | null;
}

let state: HostState = {
  loaded: {},
  slots: {},
  indicatorHidden: {},
  sheet: null,
};
const listeners = new Set<() => void>();

function patch(next: Partial<HostState>) {
  state = { ...state, ...next };
  listeners.forEach((listener) => listener());
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export const getHostState = () => state;

export function useHostState<T>(select: (s: HostState) => T): T {
  return useSyncExternalStore(subscribe, () => select(state));
}

function setKey<K extends "loaded" | "indicatorHidden">(
  key: K,
  id: string,
  value: boolean,
) {
  if ((state[key][id] === true) === value) return;
  const next: Record<string, boolean> = { ...state[key] };
  if (value) next[id] = true;
  else delete next[id];
  patch({ [key]: next } as Partial<HostState>);
}

export const setFrameLoaded = (id: string, loaded: boolean) =>
  setKey("loaded", id, loaded);
export const setIndicatorHidden = (id: string, hidden: boolean) =>
  setKey("indicatorHidden", id, hidden);

const sameSlot = (a: LaunchSlot | undefined, b: LaunchSlot) =>
  a !== undefined && a.motion === b.motion && a.isPresent === b.isPresent;

export function setSlot(id: string, slot: LaunchSlot) {
  if (sameSlot(state.slots[id], slot)) return;
  patch({ slots: { ...state.slots, [id]: slot } });
}

/** Clears the slot only while it still belongs to the window that set it. */
export function clearSlot(id: string, motion: LaunchMotion) {
  if (state.slots[id]?.motion !== motion) return;
  const next = { ...state.slots };
  delete next[id];
  patch({ slots: next });
}

export function openSheet(sheet: HostSheet) {
  const prev = state.sheet;
  patch({ sheet });
  if (prev?.kind === "color") prev.onClose();
  else prev?.onCancel();
}

export function closeSheet(sheet: HostSheet) {
  if (state.sheet === sheet) patch({ sheet: null });
}
