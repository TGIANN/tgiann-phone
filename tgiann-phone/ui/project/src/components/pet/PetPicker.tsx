import { faBan } from "@fortawesome/free-solid-svg-icons";
import { useLang } from "@/hooks/useLang";
import { cn } from "@/lib/utils";
import { PETS, PET_NAME_MAX, SPECIES, petById } from "@/lib/pets";
import { useSettingsTheme } from "@/components/apps/settings/theme";
import { FaIcon } from "@/components/ui/FaIcon";
import PetSprite from "@/components/pet/PetSprite";

interface PetPickerProps {
  id: string;
  name: string;
  onPick: (id: string) => void;
  onName: (name: string) => void;
}

/** Pet stage (the chosen pet walking on a black pulse strip), the pet grid with "None", and the name field. */
export default function PetPicker({
  id,
  name,
  onPick,
  onName,
}: PetPickerProps) {
  const t = useSettingsTheme();
  const lang = useLang();
  const chosen = petById(id);

  return (
    <div className="flex flex-col gap-[calc(var(--u)*14)]">
      <div className="flex h-[calc(var(--u)*92)] items-center justify-center rounded-[calc(var(--u)*24)] bg-black">
        {chosen ? (
          <PetSprite
            pet={chosen}
            anim="walk"
            scale={SPECIES[chosen.species].scale * 2.2}
          />
        ) : (
          <span className="text-[calc(var(--u)*13)] font-medium text-[rgba(255,255,255,0.45)]">
            {lang("UI_PET_NONE_DESC")}
          </span>
        )}
      </div>

      <div className="grid grid-cols-4 gap-[calc(var(--u)*8)]">
        <Tile
          label={lang("UI_PET_NONE")}
          active={!chosen}
          onPress={() => onPick("")}
        >
          <FaIcon
            icon={faBan}
            className="size-[calc(var(--u)*18)]"
            style={{ color: t.muted }}
          />
        </Tile>
        {PETS.map((pet) => (
          <Tile
            key={pet.id}
            label={lang(`UI_PET_${pet.id.toUpperCase()}`)}
            active={pet.id === id}
            onPress={() => onPick(pet.id)}
          >
            <PetSprite
              pet={pet}
              anim={pet.id === id ? "idle" : "sit"}
              scale={SPECIES[pet.species].scale * 1.25}
            />
          </Tile>
        ))}
      </div>

      {chosen && (
        <div
          className="flex h-[calc(var(--u)*50)] items-center gap-[calc(var(--u)*12)] rounded-[calc(var(--u)*14)] px-[calc(var(--u)*16)]"
          style={{ background: t.card }}
        >
          <span
            className="shrink-0 text-[calc(var(--u)*14)] font-medium"
            style={{ color: t.muted }}
          >
            {lang("UI_PET_NAME")}
          </span>
          <input
            value={name}
            onChange={(e) => onName(e.target.value.slice(0, PET_NAME_MAX))}
            maxLength={PET_NAME_MAX}
            placeholder={lang(`UI_PET_${chosen.id.toUpperCase()}`)}
            className="w-full bg-transparent text-right text-[calc(var(--u)*15)] font-medium outline-none placeholder:opacity-40"
            style={{ color: t.text }}
          />
        </div>
      )}
    </div>
  );
}

function Tile({
  label,
  active,
  onPress,
  children,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
  children: React.ReactNode;
}) {
  const t = useSettingsTheme();
  return (
    <button
      type="button"
      onClick={onPress}
      className={cn(
        "flex h-[calc(var(--u)*82)] cursor-pointer flex-col items-center justify-end gap-[calc(var(--u)*6)] rounded-[calc(var(--u)*14)] border-2 pb-[calc(var(--u)*8)] transition duration-150 hover:opacity-85 active:scale-96",
        active ? "border-[#0a84ff]" : "border-transparent",
      )}
      style={{ background: t.card }}
    >
      <span className="flex flex-1 items-end justify-center">{children}</span>
      <span
        className="text-[calc(var(--u)*11)] leading-[calc(var(--u)*14)] font-semibold"
        style={{ color: active ? t.text : t.muted }}
      >
        {label}
      </span>
    </button>
  );
}
