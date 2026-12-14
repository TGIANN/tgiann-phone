/** lb-phone compatibility: payloads sent by compat/lb-phone/client_ui.lua. */

export interface LbButton {
  title: string;
  color?: "red" | "blue";
  disabled?: boolean;
  bold?: boolean;
}

export interface LbPopUpInput {
  placeholder?: string;
  value?: string;
  type?: "text" | "password" | "number";
  minCharacters?: number;
  maxCharacters?: number;
  /** Custom app input listener (called on every change). */
  onChange?: (value: string) => void;
}

export interface LbPopUpData {
  id: number;
  title: string;
  description?: string;
  vertical?: boolean;
  inputs: LbPopUpInput[];
  buttons: LbButton[];
  /** Custom app popup: the pressed button index (0-based) goes here instead of Lua. */
  onResult?: (index: number) => void;
}

export interface LbContextMenuData {
  id: number;
  title?: string;
  buttons: LbButton[];
  /** Custom app menu: the picked button index (0-based), undefined when cancelled. */
  onResult?: (index: number | undefined) => void;
}

/** Lua sends empty tables as either [] or {}: anything that is not an array is empty. */
export const asList = <T,>(value: unknown): T[] => (Array.isArray(value) ? (value as T[]) : []);
