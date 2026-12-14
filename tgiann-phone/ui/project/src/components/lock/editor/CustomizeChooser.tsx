import { faXmark } from "@fortawesome/free-solid-svg-icons";
import { useLang } from "@/hooks/useLang";
import { FaIcon } from "@/components/ui/FaIcon";
import type { LockScreenConfig } from "@/lib/lockScreen";
import LockPreview from "@/components/lock/editor/LockPreview";
import HomePreview from "@/components/lock/editor/HomePreview";
import { EditorIconButton } from "@/components/lock/editor/EditorChrome";

const SCALE = 0.42;
const u = (n: number) => `calc(var(--u) * ${n})`;

/** Customize: pick the lock screen or its paired home screen, both shown side by side. */
export default function CustomizeChooser({ lock, onPick, onBack }: { lock: LockScreenConfig; onPick: (target: "lock" | "home") => void; onBack: () => void }) {
  const lang = useLang();
  return (
    <div className="absolute inset-0" onClick={onBack}>
      <div className="absolute top-[calc(var(--u)*12)] left-[calc(var(--u)*20)]" onClick={(e) => e.stopPropagation()}>
        <EditorIconButton label={lang("UI_CANCEL")} onPress={onBack}>
          <FaIcon icon={faXmark} className="size-[calc(var(--u)*18)]" />
        </EditorIconButton>
      </div>
      <div className="absolute inset-x-0 top-[calc(var(--u)*196)] flex justify-center gap-[calc(var(--u)*22)]">
        {(["lock", "home"] as const).map((target) => (
          <button
            key={target}
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onPick(target);
            }}
            className="group flex cursor-pointer flex-col items-center gap-[calc(var(--u)*14)] outline-none"
          >
            <span
              className="relative overflow-hidden rounded-[calc(var(--u)*24)] shadow-[0_calc(var(--u)*8)_calc(var(--u)*30)_rgba(0,0,0,0.45)] transition-transform duration-150 group-hover:scale-103 group-active:scale-97"
              style={{ width: u(390 * SCALE), height: u(844 * SCALE) }}
            >
              <span className="pointer-events-none absolute top-0 left-0 origin-top-left" style={{ transform: `scale(${SCALE})` }}>
                {target === "lock" ? <LockPreview lock={lock} /> : <HomePreview lock={lock} />}
              </span>
            </span>
            <span className="text-[calc(var(--u)*15)] leading-none font-semibold text-white">{lang(target === "lock" ? "UI_LOCKEDIT_LOCK" : "UI_LOCKEDIT_HOME")}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
