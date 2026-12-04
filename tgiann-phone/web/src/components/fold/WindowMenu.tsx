import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import type { IconDefinition } from "@fortawesome/free-solid-svg-icons";
import { u } from "@/components/pulseGeometry";
import { WORK_AREA } from "@/lib/windows";

export interface WindowMenuItem {
  icon: IconDefinition;
  label: string;
  run: () => void;
}

const MENU_W = 196;
const ROW_H = 40;
const MARGIN = 8;

/** Popover of the window controls; `x` is the point it centers on, `y` its top edge. */
export default function WindowMenu({ items, x, y, onClose }: { items: WindowMenuItem[]; x: number; y: number; onClose: () => void }) {
  const left = Math.min(WORK_AREA.w - MENU_W - MARGIN, Math.max(MARGIN, x - MENU_W / 2));
  const top = Math.min(WORK_AREA.h - items.length * ROW_H - MARGIN * 2, Math.max(MARGIN, y));

  return (
    <>
      <div className="pointer-events-auto absolute inset-0 z-[16]" onPointerDown={onClose} />
      <div
        className="pointer-events-auto absolute z-[17] overflow-hidden rounded-[calc(var(--u)*14)] bg-[#232325] p-[calc(var(--u)*4)] [box-shadow:0_calc(var(--u)*8)_calc(var(--u)*24)_rgba(0,0,0,0.45)]"
        style={{ left: u(left), top: u(top), width: u(MENU_W) }}
      >
        {items.map((item) => (
          <button
            key={item.label}
            type="button"
            onClick={() => {
              onClose();
              item.run();
            }}
            className="flex w-full cursor-pointer items-center gap-[calc(var(--u)*10)] rounded-[calc(var(--u)*10)] px-[calc(var(--u)*10)] text-[calc(var(--u)*14)] font-medium text-white transition-colors duration-150 hover:bg-[#3a3a3c]"
            style={{ height: u(ROW_H) }}
          >
            <FontAwesomeIcon icon={item.icon} className="w-[calc(var(--u)*16)] text-[calc(var(--u)*14)] text-[#c7c7cc]" />
            <span className="truncate">{item.label}</span>
          </button>
        ))}
      </div>
    </>
  );
}
