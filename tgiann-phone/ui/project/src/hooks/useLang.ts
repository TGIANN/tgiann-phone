import { useCallback } from "react";
import { useAppSelector } from "@/app/hooks";

/** `t("KEY", "x", 5)` → replaces "{0}" with "x", "{1}" with "5", etc. */
export function useLang() {
  const dict = useAppSelector((s) => s.lang.dict);

  return useCallback(
    (key: string, ...args: (string | number)[]) => {
      let text = dict[key];
      if (text === undefined) return `[${key}]`;
      args.forEach((a, i) => {
        text = text.replaceAll(`{${i}}`, String(a));
      });
      return text;
    },
    [dict]
  );
}
