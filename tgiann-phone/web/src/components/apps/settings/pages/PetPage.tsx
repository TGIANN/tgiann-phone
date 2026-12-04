import { useState } from "react";
import { useDebouncer } from "@tanstack/react-pacer/debouncer";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { useLang } from "@/hooks/useLang";
import { useClock } from "@/hooks/useClock";
import { petById, petMood } from "@/lib/pets";
import { setPulsePet } from "@/store/settingsSlice";
import { useSyncSettings } from "@/components/apps/settings/useSyncSettings";
import { useSettingsTheme } from "@/components/apps/settings/theme";
import { Card, InfoRow } from "@/components/apps/settings/parts";
import { useHealthGlance } from "@/components/apps/health/healthGlance";
import PetPicker from "@/components/pet/PetPicker";

/** Settings > Pulse Pet: pick (or drop) the pet, name it, and see how it feels today. */
export default function PetPage() {
  const dispatch = useAppDispatch();
  const lang = useLang();
  const t = useSettingsTheme();
  const sync = useSyncSettings();
  const pet = useAppSelector((s) => s.settings.pulsePet);
  const [name, setName] = useState(pet.name);
  const glance = useHealthGlance();
  const mood = petMood(
    glance.steps,
    glance.goals?.steps ?? 0,
    Number(useClock().hours),
  );
  const chosen = petById(pet.id);

  const saveName = useDebouncer(
    (next: string) => {
      dispatch(setPulsePet({ name: next.trim() }));
      sync();
    },
    { wait: 500 },
  );

  return (
    <div className="flex flex-col gap-[calc(var(--u)*16)] px-[calc(var(--u)*16)] pb-[calc(var(--u)*30)]">
      <PetPicker
        id={pet.id}
        name={name}
        onPick={(id) => {
          dispatch(setPulsePet({ id }));
          sync();
        }}
        onName={(next) => {
          setName(next);
          saveName.maybeExecute(next);
        }}
      />
      {chosen && (
        <Card>
          <InfoRow
            label={lang("UI_PET_MOOD")}
            value={lang(`UI_PET_MOOD_${mood.toUpperCase()}`)}
            divider={false}
          />
        </Card>
      )}
      <p
        className="px-[calc(var(--u)*8)] text-[calc(var(--u)*13)] leading-[calc(var(--u)*18)]"
        style={{ color: t.muted }}
      >
        {lang("UI_PET_FOOTER")}
      </p>
    </div>
  );
}
