import { SCREEN_BLEED, u } from "@/components/pulseGeometry";
import { PulseHole } from "@/components/pulse/PulseHole";
import TgiPulse from "@/components/pulse/TgiPulse";

/** TGI Pulse in canvas coordinates: the hardware camera hole and the one shape that grows out of it. */
export default function PulseLayer() {
  return (
    <div
      className="pointer-events-none absolute z-[45]"
      style={{ left: `calc(${u(SCREEN_BLEED)} + (var(--screen-w) - ${u(390)}) / 2)`, top: u(SCREEN_BLEED), width: u(390), height: u(0) }}
    >
      <PulseHole />
      <TgiPulse />
    </div>
  );
}
