import { faChevronLeft, faChevronRight } from "@fortawesome/free-solid-svg-icons";
import type { IconDefinition } from "@fortawesome/fontawesome-svg-core";
import { useLang } from "@/hooks/useLang";
import { FaIcon } from "@/components/ui/FaIcon";
import Tooltip from "@/components/Tooltip";
import { ACTION_META } from "@/lib/tgiKeyMeta";
import { TGI_KEY_ACTIONS } from "@/store/tgiKeyTypes";

function Step({ icon, label, disabled, onPress }: { icon: IconDefinition; label: string; disabled: boolean; onPress: () => void }) {
  return (
    <Tooltip label={label}>
      <button
        type="button"
        aria-label={label}
        disabled={disabled}
        onClick={onPress}
        className="flex size-[calc(var(--u)*36)] cursor-pointer items-center justify-center rounded-full bg-[rgba(255,255,255,0.1)] text-white transition duration-150 hover:bg-[rgba(255,255,255,0.18)] active:scale-92 disabled:cursor-default disabled:opacity-25"
      >
        <FaIcon icon={icon} className="size-[calc(var(--u)*13)]" />
      </button>
    </Tooltip>
  );
}

/** Page dots with previous / next buttons beside them; each dot names its action on hover. */
export default function ActionPager({ index, onIndex }: { index: number; onIndex: (index: number) => void }) {
  const lang = useLang();
  const last = TGI_KEY_ACTIONS.length - 1;
  return (
    <div className="flex items-center justify-center gap-[calc(var(--u)*18)]">
      <Step icon={faChevronLeft} label={lang("UI_ACTION_PREV")} disabled={index === 0} onPress={() => onIndex(index - 1)} />
      <div className="flex items-center gap-[calc(var(--u)*9)]">
        {TGI_KEY_ACTIONS.map((action, i) => (
          <Tooltip key={action} label={lang(ACTION_META[action].labelKey)} asChild>
            <button
              type="button"
              aria-label={lang(ACTION_META[action].labelKey)}
              onClick={() => onIndex(i)}
              className="size-[calc(var(--u)*8)] cursor-pointer rounded-full transition-[background-color,transform,translate,scale,rotate] duration-200 hover:scale-135"
              style={{ background: i === index ? "#ffffff" : "rgba(255,255,255,0.3)" }}
            />
          </Tooltip>
        ))}
      </div>
      <Step icon={faChevronRight} label={lang("UI_ACTION_NEXT")} disabled={index === last} onPress={() => onIndex(index + 1)} />
    </div>
  );
}
