import { useState, type ReactNode } from "react";
import { Ban, Building2, Crosshair, Navigation, RadioTower, Trash2, X } from "lucide-react";
import { Button, ChoiceMenu, CommitNumber, CommitText, Tooltip } from "@/adminEmbed/signal/controls";
import { iconStyle } from "@/adminEmbed/signal/styles";
import { ADMIN, SIGNAL_RINGS, formatDistance, ringRadius, type SignalKind, type SignalTower, type SignalZone } from "@/adminEmbed/signal/signalTypes";
import { useT } from "@/adminEmbed/signal/texts";

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-[1.2vh]">
      <span className="text-[1.05vh]" style={{ color: ADMIN.text50 }}>
        {label}
      </span>
      {children}
    </div>
  );
}

function RangeLegend({ tower }: { tower: SignalTower }) {
  const t = useT();
  return (
    <div className="grid grid-cols-4 gap-[0.6vh]">
      {SIGNAL_RINGS.map((ring) => (
        <div key={ring.bars} className="flex flex-col gap-[0.4vh] rounded-[0.4vh] px-[0.8vh] py-[0.6vh]" style={{ background: ADMIN.inset }}>
          <span className="flex items-center gap-[0.5vh] text-[0.95vh]" style={{ color: ADMIN.text50 }}>
            <span className="size-[0.8vh] rounded-full" style={{ background: ring.color }} />
            {ring.bars === 1 ? t("UI_ADMIN_SIGNAL_BARS_ONE") : t("UI_ADMIN_SIGNAL_BARS_N", String(ring.bars))}
          </span>
          <span className="text-[1.05vh] font-semibold text-white tabular-nums">{formatDistance(ringRadius(tower, ring.bars))}</span>
        </div>
      ))}
    </div>
  );
}

/** Editor of the selected tower or dead zone, floating over the map. Removing asks once, inline. */
export default function SignalInspector({
  kind,
  tower,
  zone,
  onUpdate,
  onGo,
  onMoveHere,
  onRemove,
  onClose,
}: {
  kind: SignalKind;
  tower?: SignalTower;
  zone?: SignalZone;
  onUpdate: (patch: Record<string, unknown>) => void;
  onGo: () => void;
  onMoveHere: () => void;
  onRemove: () => void;
  onClose: () => void;
}) {
  const t = useT();
  const [confirming, setConfirming] = useState(false);
  const place = tower ?? zone;
  if (!place) return null;
  const isMlo = zone?.type === "mlo";
  const Icon = kind === "tower" ? RadioTower : isMlo ? Building2 : Ban;
  const penalties = [1, 2, 3, 4].map((value) => ({
    value: String(value),
    label: t(`UI_ADMIN_SIGNAL_PENALTY_${value}`),
    description: t(`UI_ADMIN_SIGNAL_PENALTY_${value}_DESC`),
  }));

  return (
    <div
      className="absolute top-[1.6vh] right-[1.6vh] z-[5] flex w-[34vh] flex-col gap-[1.2vh] rounded-[1vh] border p-[1.4vh] [box-shadow:0_1vh_3vh_rgba(0,0,0,0.5)]"
      style={{ background: ADMIN.card, borderColor: ADMIN.border }}
    >
      <div className="flex items-center gap-[1vh]">
        <span
          className="flex size-[3.2vh] shrink-0 items-center justify-center rounded-[0.6vh]"
          style={{ background: kind === "tower" ? ADMIN.green15 : ADMIN.red15, color: kind === "tower" ? ADMIN.green : ADMIN.red }}
        >
          <Icon style={{ width: "1.4vh", height: "1.4vh" }} />
        </span>
        <CommitText value={place.label} maxLength={40} placeholder={t("UI_ADMIN_SIGNAL_NAME")} label={t("UI_ADMIN_SIGNAL_NAME")} onCommit={(label) => onUpdate({ label })} className="flex-1" />
        <Button variant="grey" aria-label={t("UI_ADMIN_SIGNAL_CLOSE")} onClick={onClose} className="w-[3.2vh] px-0">
          <X style={{ width: "1.2vh", height: "1.2vh" }} />
        </Button>
      </div>

      {tower && (
        <>
          <Row label={t("UI_ADMIN_SIGNAL_FULL_RANGE")}>
            <CommitNumber label={t("UI_ADMIN_SIGNAL_FULL_RANGE")} value={tower.fullRange} min={50} max={19950} onCommit={(v) => onUpdate({ fullRange: v })} className="w-[9vh]" />
          </Row>
          <Row label={t("UI_ADMIN_SIGNAL_MAX_RANGE")}>
            <CommitNumber label={t("UI_ADMIN_SIGNAL_MAX_RANGE")} value={tower.maxRange} min={100} max={20000} onCommit={(v) => onUpdate({ maxRange: v })} className="w-[9vh]" />
          </Row>
          <RangeLegend tower={tower} />
        </>
      )}

      {zone && (
        <>
          <Row label={t("UI_ADMIN_SIGNAL_TYPE")}>
            <span className="text-[1.1vh] text-white">{t(isMlo ? "UI_ADMIN_SIGNAL_TYPE_MLO" : "UI_ADMIN_SIGNAL_TYPE_SPHERE")}</span>
          </Row>
          {!isMlo && (
            <Row label={t("UI_ADMIN_SIGNAL_RADIUS")}>
              <CommitNumber label={t("UI_ADMIN_SIGNAL_RADIUS")} value={Math.round(zone.radius ?? 100)} min={5} max={5000} onCommit={(v) => onUpdate({ radius: v })} className="w-[9vh]" />
            </Row>
          )}
          <Row label={t("UI_ADMIN_SIGNAL_PENALTY")}>
            <ChoiceMenu value={String(zone.penalty)} options={penalties} onChange={(v) => onUpdate({ penalty: Number(v) })} />
          </Row>
        </>
      )}

      {confirming ? (
        <div className="flex items-center gap-[0.8vh] rounded-[0.6vh] px-[1vh] py-[0.8vh]" style={{ background: ADMIN.red15 }}>
          <span className="flex-1 text-[1.1vh] text-white">{t(kind === "tower" ? "UI_ADMIN_SIGNAL_REMOVE_TOWER" : "UI_ADMIN_SIGNAL_REMOVE_ZONE")}</span>
          <Button variant="grey" onClick={() => setConfirming(false)} aria-label={t("UI_ADMIN_SIGNAL_CANCEL")}>
            <X style={{ width: "1.2vh", height: "1.2vh" }} />
          </Button>
          <Button variant="danger" onClick={onRemove} aria-label={t("UI_ADMIN_SIGNAL_REMOVE")}>
            <Trash2 style={iconStyle} />
          </Button>
        </div>
      ) : (
        <div className="flex gap-[0.8vh]">
          <Button onClick={onGo} className="flex-1">
            <Navigation style={{ width: "1.2vh", height: "1.2vh" }} />
            {t("UI_ADMIN_SIGNAL_GO")}
          </Button>
          <Button onClick={onMoveHere} className="flex-1">
            <Crosshair style={{ width: "1.2vh", height: "1.2vh" }} />
            {t(isMlo ? "UI_ADMIN_SIGNAL_USE_INTERIOR" : "UI_ADMIN_SIGNAL_MOVE_HERE")}
          </Button>
          <Tooltip label={t("UI_ADMIN_SIGNAL_REMOVE")}>
            <Button variant="grey" aria-label={t("UI_ADMIN_SIGNAL_REMOVE")} onClick={() => setConfirming(true)} className="w-[3.2vh] px-0">
              <Trash2 style={iconStyle} />
            </Button>
          </Tooltip>
        </div>
      )}
    </div>
  );
}
