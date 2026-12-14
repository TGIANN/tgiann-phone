import type { ReactNode } from "react";
import { ScrollEdgeHeader } from "@/components/ScrollEdge";
import { useScrollEdge } from "@/components/useScrollEdge";
import GlassButton from "@/components/GlassButton";
import { BANK } from "@/components/apps/bank/bankIcons";
import BackChevron from "@/components/BackChevron";

/** Height of the sub screen chrome (status bar clearance + 44u bar + gap). Lists stay full height and
 *  scroll under it (paddingStart), like the Settings app, so the header dim has content to fade. */
export const SUB_SCREEN_TOP = 108;

/**
 * Pushed bank screen (history, requests, contacts): bar with a glass back chevron and a centered
 * title, content scrolling underneath through the same progressive dim the Settings app uses.
 * `children` receives the scroll handler to attach to its scrolling element.
 */
export default function BankScreen({ title, onBack, right, edgeHeight = 140, children }: { title: ReactNode; onBack: () => void; right?: ReactNode; edgeHeight?: number; children: (onScroll: (e: React.UIEvent<HTMLElement>) => void) => ReactNode }) {
  const edge = useScrollEdge();
  return (
    <div className="absolute inset-0 overflow-hidden" style={{ background: BANK.bg }}>
      <ScrollEdgeHeader dimRef={edge.dimRef} titleRef={edge.titleRef} bg={BANK.bg} color="#ffffff" height={edgeHeight} />
      <div className="absolute inset-x-[calc(var(--u)*12)] top-[calc(var(--u)*56)] z-20 flex h-[calc(var(--u)*44)] items-center">
        <GlassButton onPress={onBack} size={40}>
          <BackChevron />
        </GlassButton>
        <p className="pointer-events-none absolute inset-x-[calc(var(--u)*48)] truncate text-center text-[calc(var(--u)*17)] leading-[calc(var(--u)*22)] font-semibold tracking-[-0.01em] text-white">{title}</p>
        {right && <div className="ml-auto flex items-center">{right}</div>}
      </div>
      {children(edge.onScroll)}
    </div>
  );
}
