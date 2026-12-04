import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { useAppSelector } from "@/app/hooks";
import { playDtmf } from "@/lib/dtmf";
import { fetchNui } from "@/lib/nui";
import Sheet from "@/components/Sheet";

const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "*", "0", "#"];

interface CallKeypadProps {
  open: boolean;
  onClose: () => void;
}

/** In-call touch-tone pad: every press plays its DTMF pair locally. */
export default function CallKeypad({ open, onClose }: CallKeypadProps) {
  const volume = useAppSelector((s) => s.settings.volumes.media);
  const [typed, setTyped] = useState("");

  const press = (key: string) => {
    playDtmf(key, volume);
    fetchNui("callKeypad", { key }).catch(() => {});
    setTyped((prev) => (prev + key).slice(-18));
  };

  return (
    <Sheet open={open} onClose={onClose} zClass="z-20" scrim={0.3} background="#101216" className="px-[calc(var(--u)*24)] pt-[calc(var(--u)*14)] pb-[calc(var(--u)*40)]">
      <p className="h-[calc(var(--u)*34)] text-center text-[calc(var(--u)*24)] leading-[calc(var(--u)*34)] font-medium tracking-wider text-white">{typed}</p>
      <div className="mt-[calc(var(--u)*10)] grid grid-cols-3 gap-[calc(var(--u)*12)]">
        {KEYS.map((key) => (
          <button
            key={key}
            onClick={() => press(key)}
            className="flex h-[calc(var(--u)*64)] cursor-pointer items-center justify-center rounded-full bg-white/10 text-[calc(var(--u)*26)] font-medium text-white transition duration-100 hover:bg-white/15 active:bg-white/25"
          >
            {key}
          </button>
        ))}
      </div>
      <button
        onClick={onClose}
        className="mx-auto mt-[calc(var(--u)*16)] flex size-[calc(var(--u)*44)] cursor-pointer items-center justify-center rounded-full bg-white/10 text-white transition duration-150 hover:bg-white/15 active:scale-92"
      >
        <ChevronDown className="w-[calc(var(--u)*22)]" strokeWidth={2.2} />
      </button>
    </Sheet>
  );
}
