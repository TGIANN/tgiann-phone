import type { RefObject } from "react";
import { useAppSelector } from "@/app/hooks";
import { BACK_COVER, FACE, hingeStyle, panelStyle } from "@/components/fold/frameBox";
import { useFoldFill } from "@/components/fold/useFoldFill";
import { selectUnfolded } from "@/store/foldSelectors";

/** Fills the swinging half behind the live screen: its near edge grows past the still content at the top and bottom. */
export default function FoldBacking({ closing, panelRef }: { closing: boolean; panelRef: RefObject<HTMLDivElement | null> }) {
  const unfolded = useAppSelector(selectUnfolded);
  const fill = useFoldFill();
  return (
    <div className="pointer-events-none absolute inset-y-0" style={hingeStyle(unfolded)}>
      <div ref={panelRef} className="absolute inset-y-0 left-0" style={panelStyle(closing)}>
        <div className="absolute" style={{ ...FACE, ...BACK_COVER, ...fill, transform: "rotateY(180deg)" }} />
      </div>
    </div>
  );
}
