import { faWifi, faXmark } from "@fortawesome/free-solid-svg-icons";
import { useAppSelector } from "@/app/hooks";
import type { TDropPayload, TDropSend, TDropTarget } from "@/store/tdropSlice";
import { useLang } from "@/hooks/useLang";
import { FaIcon } from "@/components/ui/FaIcon";
import Sheet from "@/components/Sheet";
import TDropSubject from "@/components/TDropSubject";
import TDropRadar from "@/components/tdrop/TDropRadar";
import { useTDropSends } from "@/components/tdrop/useTDropSends";
import { useTDropNearby } from "@/components/tdrop/useTDropNearby";

/** Night sky of the radar, the same in both themes. */
const RADAR_BG = "#08101d";

interface BodyProps {
  share: TDropPayload;
  sends: TDropSend[];
  openCount: number;
  onSend: (target: TDropTarget) => void;
  onCancel: (src?: number) => void;
  onClose: () => void;
}

function TDropSheetBody({ share, sends, openCount, onSend, onCancel, onClose }: BodyProps) {
  const lang = useLang();
  const { rows, loaded } = useTDropNearby(sends);
  const status = !loaded ? lang("UI_TDROP_SEARCHING") : rows.length === 0 ? lang("UI_TDROP_NO_NEARBY") : lang("UI_TDROP_PEOPLE_NEARBY", rows.length);

  return (
    <>
      <div className="flex items-start justify-between px-[calc(var(--u)*20)] pt-[calc(var(--u)*18)]">
        <div>
          <p className="text-[calc(var(--u)*22)] leading-[calc(var(--u)*28)] font-bold text-white">{lang("UI_TDROP_TITLE")}</p>
          <p className="mt-[calc(var(--u)*2)] text-[calc(var(--u)*13)] text-[rgba(255,255,255,0.5)]">{status}</p>
        </div>
        <div className="flex items-center gap-[calc(var(--u)*8)]">
          <span className="grid size-[calc(var(--u)*34)] place-items-center rounded-full bg-[rgba(255,255,255,0.08)]">
            <FaIcon icon={faWifi} className="size-[calc(var(--u)*14)]" style={{ color: "#38bdf8" }} />
          </span>
          <button
            type="button"
            aria-label={lang("UI_CLOSE")}
            onClick={onClose}
            className="grid size-[calc(var(--u)*34)] cursor-pointer place-items-center rounded-full bg-[rgba(255,255,255,0.08)] outline-none transition duration-150 hover:bg-[rgba(255,255,255,0.14)] active:scale-90"
          >
            <FaIcon icon={faXmark} className="size-[calc(var(--u)*14)]" style={{ color: "rgba(255,255,255,0.7)" }} />
          </button>
        </div>
      </div>

      <div className="px-[calc(var(--u)*16)]">
        <TDropSubject share={share} />
      </div>

      <div className="relative min-h-0 flex-1 overflow-hidden">
        <TDropRadar rows={rows} sends={sends} onSend={onSend} onCancel={(src) => onCancel(src)} />
        <div className="absolute inset-x-0 bottom-[calc(var(--u)*24)] flex flex-col items-center gap-[calc(var(--u)*10)]">
          {openCount > 1 ? (
            <button
              type="button"
              onClick={() => onCancel()}
              className="h-[calc(var(--u)*36)] cursor-pointer rounded-full bg-[rgba(255,69,58,0.15)] px-[calc(var(--u)*16)] text-[calc(var(--u)*13)] font-semibold text-[#ff453a] outline-none transition duration-150 hover:bg-[rgba(255,69,58,0.25)] active:scale-97"
            >
              {lang("UI_TDROP_CANCEL_ALL")}
            </button>
          ) : (
            <p className="pointer-events-none text-[calc(var(--u)*12)] text-[rgba(255,255,255,0.35)]">{lang("UI_TDROP_TAP_SEND")}</p>
          )}
        </div>
      </div>
    </>
  );
}

/** Nearby share share sheet: nearby TDrop-discoverable players on a radar, tap one (or several) to send them the
 *  shared number, note or location. */
export default function TDropSheet() {
  const share = useAppSelector((s) => s.tdrop.share);
  const { sends, openCount, send, cancel, close } = useTDropSends();

  return (
    <Sheet open={share !== null} onClose={close} height={680} zClass="z-40" background={RADAR_BG} className="flex flex-col">
      {share && <TDropSheetBody share={share} sends={sends} openCount={openCount} onSend={send} onCancel={cancel} onClose={close} />}
    </Sheet>
  );
}
