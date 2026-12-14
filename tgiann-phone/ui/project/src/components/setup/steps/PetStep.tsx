import { useState } from "react";
import { faPaw } from "@fortawesome/free-solid-svg-icons";
import { fetchNui } from "@/lib/nui";
import { useAppDispatch } from "@/app/hooks";
import { setPulsePet } from "@/store/settingsSlice";
import { useLang } from "@/hooks/useLang";
import { FaIcon } from "@/components/ui/FaIcon";
import { usePageNav } from "@/components/setup/stepContext";
import SetupPage from "@/components/setup/SetupPage";
import PetPicker from "@/components/pet/PetPicker";

/** Optional pulse pet: picked and named here, "Not Now" leaves the pulse empty. */
export default function PetStep() {
  const dispatch = useAppDispatch();
  const lang = useLang();
  const { next } = usePageNav();
  const [id, setId] = useState("ginger");
  const [name, setName] = useState("");

  const save = () => {
    const pet = { id, name: id ? name.trim() : "" };
    dispatch(setPulsePet(pet));
    fetchNui("updateSettings", { pulsePet: pet }).catch(() => {});
    next();
  };

  return (
    <SetupPage
      title={lang("UI_SETUP_PET_TITLE")}
      subtitle={
        <span className="inline-flex items-center gap-[calc(var(--u)*6)]">
          <FaIcon icon={faPaw} className="size-[calc(var(--u)*12)]" />
          {lang("UI_SETUP_PET_SUB")}
        </span>
      }
      primary={{ label: lang("UI_SETUP_CONTINUE"), onPress: save }}
      secondary={{ label: lang("UI_SETUP_PET_LATER"), onPress: next }}
    >
      <PetPicker id={id} name={name} onPick={setId} onName={setName} />
    </SetupPage>
  );
}
