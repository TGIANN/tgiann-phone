import { useRef } from "react";
import { Star } from "lucide-react";
import { useAppSelector } from "@/app/hooks";
import { cn } from "@/lib/utils";

const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");

interface AlphabetIndexProps {
  /** Letters that actually have contacts — the rest render dimmed. */
  present: Set<string>;
  onJump: (letter: string) => void;
  onJumpFavorites: () => void;
}

/** letter rail on the right edge; tap or drag jumps the list. */
export default function AlphabetIndex({ present, onJump, onJumpFavorites }: AlphabetIndexProps) {
  const dark = useAppSelector((s) => s.settings.theme) === "dark";
  const listRef = useRef<HTMLDivElement>(null);

  const jumpAtPointer = (clientY: number) => {
    const box = listRef.current?.getBoundingClientRect();
    if (!box || box.height <= 0) return;
    const ratio = Math.min(0.999, Math.max(0, (clientY - box.top) / box.height));
    onJump(ALPHABET[Math.floor(ratio * ALPHABET.length)]);
  };

  return (
    <div
      className="absolute bottom-[calc(var(--u)*110)] right-[calc(var(--u)*4)] top-[calc(var(--u)*132)] z-20 flex w-[calc(var(--u)*18)] flex-col items-center"
      style={{ color: dark ? "#6b7280" : "#1a1a1a" }}
    >
      <button
        onClick={onJumpFavorites}
        className="flex h-[calc(var(--u)*18)] w-full cursor-pointer items-center justify-center transition duration-150 active:opacity-50"
      >
        <Star className="w-[calc(var(--u)*12)]" strokeWidth={2} />
      </button>
      <div
        ref={listRef}
        className="flex min-h-0 flex-1 cursor-pointer flex-col items-center"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          jumpAtPointer(e.clientY);
        }}
        onPointerMove={(e) => {
          if (e.buttons > 0) jumpAtPointer(e.clientY);
        }}
      >
        {ALPHABET.map((letter) => (
          <span
            key={letter}
            className={cn(
              "flex w-full flex-1 select-none items-center justify-center text-[calc(var(--u)*11)] font-medium leading-none",
              !present.has(letter) && "opacity-40"
            )}
          >
            {letter}
          </span>
        ))}
      </div>
    </div>
  );
}
