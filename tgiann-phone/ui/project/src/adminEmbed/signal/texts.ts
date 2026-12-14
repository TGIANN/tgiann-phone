import { createContext, useContext } from "react";

/** Texts of the editor (UI_ADMIN_SIGNAL_* of tgiann-phone's language, sent with the status). */
export const TextsContext = createContext<Record<string, string>>({});

/** t("KEY", "a", "b") fills {0}, {1}; a key the language lacks shows as it is. */
export function useT() {
  const texts = useContext(TextsContext);
  return (key: string, ...args: string[]) => (texts[key] ?? key).replace(/\{(\d+)\}/g, (_, i: string) => args[Number(i)] ?? "");
}
