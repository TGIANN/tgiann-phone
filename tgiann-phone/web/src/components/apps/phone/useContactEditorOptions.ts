import { useMemo } from "react";
import { useLang } from "@/hooks/useLang";
import { useContactStores } from "@/components/apps/phone/useContactStores";

type Tone = { id: string; label: string };

/** Dropdown items of the contact editor: save-to stores and the two tone pickers. */
export function useContactEditorOptions() {
  const lang = useLang();
  const { stores, defaultStore, storeLabels } = useContactStores();

  const storeItems = useMemo(() => stores.map((key) => ({ key, label: storeLabels[key] })), [stores, storeLabels]);
  const toneLabel = (list: Tone[], id: string) => list.find((tone) => tone.id === id)?.label ?? lang("UI_CT_DEFAULT_TONE");
  const toneItems = (list: Tone[]) => [{ key: "", label: lang("UI_CT_DEFAULT_TONE") }, ...list.map((tone) => ({ key: tone.id, label: tone.label }))];

  return { defaultStore, storeLabels, storeItems, toneLabel, toneItems };
}
