import { faGear, faHandPointer } from "@fortawesome/free-solid-svg-icons";
import { useAppSelector } from "@/app/hooks";
import { useLang } from "@/hooks/useLang";
import { FaIcon } from "@/components/ui/FaIcon";
import { ACTION_META, CAMERA_MODE_KEYS, CONTROL_META, GESTURE_KEYS } from "@/lib/tgiKeyMeta";
import { ACTION_GESTURES, type ActionGesture, type ActionSlot } from "@/store/tgiKeyTypes";
import { entryOf } from "@/store/appsSelectors";

const MUTED = "rgba(235,235,245,0.6)";
const FAINT = "rgba(235,235,245,0.3)";
/** Rows group inside the 20u card with 6u padding: 14u keeps the corners concentric. */
const GROUP = { background: "rgba(255,255,255,0.055)", borderRadius: "calc(var(--u) * 14)" };

/** The gesture drawn as a tiny pictogram: one tap, two taps, a long press. */
function GestureMark({ gesture }: { gesture: ActionGesture }) {
  const dot = "block size-[calc(var(--u)*5)] rounded-full bg-current";
  return (
    <span className="flex h-[calc(var(--u)*5)] items-center gap-[calc(var(--u)*2.5)]" style={{ color: FAINT }}>
      {gesture === "hold" ? (
        <span className="block h-[calc(var(--u)*5)] w-[calc(var(--u)*13)] rounded-full bg-current" />
      ) : (
        <>
          <span className={dot} />
          {gesture === "double" && <span className={dot} />}
        </>
      )}
    </span>
  );
}

/** The TGI Key on the phone edge, lit in the colour of what it does. */
function EdgeSketch({ color }: { color: string }) {
  return (
    <span className="relative flex h-[calc(var(--u)*38)] w-[calc(var(--u)*24)] shrink-0 items-center justify-end">
      <span className="h-full w-[calc(var(--u)*14)] rounded-[calc(var(--u)*6)]" style={{ boxShadow: "inset 0 0 0 calc(var(--u) * 1.5) rgba(255,255,255,0.22)" }} />
      <span
        className="absolute left-[calc(var(--u)*6)] h-[calc(var(--u)*13)] w-[calc(var(--u)*4)] rounded-full"
        style={{ background: color, boxShadow: `0 0 calc(var(--u) * 8) ${color}` }}
      />
    </span>
  );
}

/** Hover card of the TGI Key (beside the phone, over the game): what each gesture runs. */
export default function TgiKeyTip() {
  const lang = useLang();
  const config = useAppSelector((s) => s.settings.tgiKey);
  const apps = useAppSelector((s) => s.apps);
  const gestures = ACTION_GESTURES.filter((g) => config[g].action !== "none");
  const lead = gestures.length > 0 ? ACTION_META[config[gestures[0]].action].color : "#8e8e93";

  const detail = (slot: ActionSlot) => {
    if (slot.action === "camera") return lang(CAMERA_MODE_KEYS[slot.camera]);
    if (slot.action === "controls") return lang(CONTROL_META[slot.control].labelKey);
    if (slot.action === "openApp" && slot.app) return entryOf(apps, slot.app)?.label ?? null;
    return null;
  };

  return (
    <div className="flex w-[calc(var(--u)*244)] flex-col gap-[calc(var(--u)*6)]">
      <div className="flex items-center gap-[calc(var(--u)*10)] px-[calc(var(--u)*8)] pt-[calc(var(--u)*6)] pb-[calc(var(--u)*2)]">
        <EdgeSketch color={lead} />
        <span className="flex min-w-0 flex-col">
          <span className="text-[calc(var(--u)*15)] leading-[calc(var(--u)*20)] font-semibold">{lang("UI_SET_TGI_KEY")}</span>
          <span className="text-[calc(var(--u)*11)] leading-[calc(var(--u)*15)] font-medium" style={{ color: MUTED }}>
            {lang(gestures.length === 0 ? "UI_ACTION_NONE" : "UI_ACTION_TIP_SUB")}
          </span>
        </span>
      </div>

      {gestures.length === 0 ? (
        <div className="flex items-center gap-[calc(var(--u)*10)] p-[calc(var(--u)*10)]" style={GROUP}>
          <span className="flex size-[calc(var(--u)*30)] shrink-0 items-center justify-center rounded-[calc(var(--u)*9)]" style={{ background: "rgba(255,255,255,0.1)" }}>
            <FaIcon icon={faHandPointer} className="size-[calc(var(--u)*13)]" style={{ color: MUTED }} />
          </span>
          <span className="text-[calc(var(--u)*12)] leading-[calc(var(--u)*16)] font-medium" style={{ color: MUTED }}>
            {lang("UI_ACTION_TIP_HINT")}
          </span>
        </div>
      ) : (
        <div className="flex flex-col py-[calc(var(--u)*4)]" style={GROUP}>
          {gestures.map((gesture) => {
            const slot = config[gesture];
            const meta = ACTION_META[slot.action];
            const extra = detail(slot);
            return (
              <div key={gesture} className="flex items-center gap-[calc(var(--u)*10)] px-[calc(var(--u)*8)] py-[calc(var(--u)*6)]">
                <span
                  className="flex size-[calc(var(--u)*32)] shrink-0 items-center justify-center rounded-[calc(var(--u)*10)]"
                  style={{ background: meta.color, boxShadow: "inset 0 calc(var(--u) * 1) 0 rgba(255,255,255,0.22)" }}
                >
                  <FaIcon icon={meta.icon} className="size-[calc(var(--u)*14)]" style={{ color: "#ffffff" }} />
                </span>
                <span className="flex min-w-0 flex-1 flex-col gap-[calc(var(--u)*3)]">
                  <span className="truncate text-[calc(var(--u)*13)] leading-[calc(var(--u)*17)] font-semibold">
                    {lang(meta.labelKey)}
                    {extra && <span style={{ color: MUTED }}> · {extra}</span>}
                  </span>
                  <span className="flex items-center gap-[calc(var(--u)*6)] text-[calc(var(--u)*11)] leading-[calc(var(--u)*14)] font-medium" style={{ color: MUTED }}>
                    <GestureMark gesture={gesture} />
                    {lang(GESTURE_KEYS[gesture])}
                  </span>
                </span>
              </div>
            );
          })}
        </div>
      )}

      <span className="flex items-center gap-[calc(var(--u)*6)] px-[calc(var(--u)*10)] pb-[calc(var(--u)*4)] text-[calc(var(--u)*11)] leading-[calc(var(--u)*14)] font-medium" style={{ color: FAINT }}>
        <FaIcon icon={faGear} className="size-[calc(var(--u)*10)]" />
        {lang("UI_ACTION_TIP_SETTINGS")}
      </span>
    </div>
  );
}
