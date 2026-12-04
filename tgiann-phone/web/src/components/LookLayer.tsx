import { useState } from "react";
import { isEnvBrowser, useNuiEvent } from "fivem-nui-react";
import { fetchNui } from "@/lib/nui";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { setLookHold } from "@/store/phoneSlice";
import { useDragLook } from "@/hooks/useDragLook";

const LOOK_BUTTONS = [0, 2] as const;

const sendLook = (dx: number, dy: number) => {
  fetchNui("phoneLook", { dx, dy }).catch(() => {});
};

/** Full-window layer behind the phone: holding a mouse button and dragging turns the game camera. */
export default function LookLayer() {
  const dispatch = useAppDispatch();
  const [active, setActive] = useState(isEnvBrowser());
  const shown = useAppSelector((s) => s.phone.open && !s.phone.peek && !s.phone.movingPhone && !s.phone.lookHold);
  const handlers = useDragLook(sendLook, { buttons: LOOK_BUTTONS });

  useNuiEvent<{ active?: boolean }>("lookConfig", (data) => setActive(data?.active === true));
  useNuiEvent<{ active?: boolean }>("lookHold", (data) => dispatch(setLookHold(data?.active === true)));

  if (!active || !shown) return null;
  return <div data-look-layer className="pointer-events-auto absolute inset-0 touch-none select-none" onContextMenu={(e) => e.preventDefault()} {...handlers} />;
}
