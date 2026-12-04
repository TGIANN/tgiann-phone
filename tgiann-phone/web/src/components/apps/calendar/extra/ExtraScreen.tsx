import { createContext, useContext, type ReactNode } from "react";
import { ChevronLeft } from "lucide-react";
import { useAppDispatch } from "@/app/hooks";
import { useLang } from "@/hooks/useLang";
import { popCalendarView } from "@/store/calendarSlice";
import IconButton from "@/components/common/IconButton";
import VirtualList from "@/components/VirtualList";
import { ScrollEdgeHeader } from "@/components/ScrollEdge";
import { useScrollEdge } from "@/components/useScrollEdge";
import { useExtraTheme } from "@/components/apps/calendar/extra/extraTheme";

/** Top of the content area under the header row, in u. Lists scroll full height and start their rows here. */
export const EXTRA_TOP = 112;
const EDGE_H = 150;

const ExtraScrollContext = createContext<(e: React.UIEvent<HTMLElement>) => void>(() => {});

interface ExtraListProps<T> {
  items: T[];
  renderItem: (item: T, index: number) => ReactNode;
  getItemKey: (item: T, index: number) => string | number;
  estimateSize: number;
  gap?: number;
  /** Extra inset above the first row, on top of the header clearance. */
  paddingStart?: number;
  empty?: ReactNode;
}

/** Full-height screen list: rows start under the header and scroll beneath it through the edge fade. */
export function ExtraList<T>({ paddingStart = 4, empty, ...rest }: ExtraListProps<T>) {
  const onScroll = useContext(ExtraScrollContext);
  return (
    <VirtualList<T>
      {...rest}
      paddingStart={EXTRA_TOP + paddingStart}
      paddingEnd={40}
      onScroll={onScroll}
      className="absolute inset-0 px-[calc(var(--u)*16)]"
      empty={empty && <div style={{ paddingTop: `calc(var(--u) * ${EXTRA_TOP})` }}>{empty}</div>}
    />
  );
}

/** Pushed calendar screen: round back button, centered title (or a custom `center` node such as a search field), content scrolling under the header through the scroll edge fade. */
export default function ExtraScreen({ title, center, right, children }: { title?: string; center?: ReactNode; right?: ReactNode; children: ReactNode }) {
  const t = useExtraTheme();
  const lang = useLang();
  const dispatch = useAppDispatch();
  const edge = useScrollEdge();
  return (
    <div className="absolute inset-0 overflow-hidden" style={{ background: t.bg }}>
      <ScrollEdgeHeader dimRef={edge.dimRef} titleRef={edge.titleRef} bg={t.bg} color={t.text} height={EDGE_H} />
      <div className="absolute inset-x-[calc(var(--u)*16)] top-[calc(var(--u)*58)] z-20 flex h-[calc(var(--u)*44)] items-center">
        <IconButton label={lang("UI_CAL_NAV_BACK")} size={44} bg={t.button} color={t.buttonIcon} onClick={() => dispatch(popCalendarView())} style={{ boxShadow: t.buttonShadow }}>
          <ChevronLeft className="size-[calc(var(--u)*22)]" strokeWidth={2.2} />
        </IconButton>
        {center ? (
          <div className="ml-[calc(var(--u)*10)] min-w-0 flex-1">{center}</div>
        ) : (
          <p className="pointer-events-none absolute inset-x-[calc(var(--u)*56)] truncate text-center text-[calc(var(--u)*17)] leading-[calc(var(--u)*22)] font-semibold" style={{ color: t.text }}>
            {title}
          </p>
        )}
        {right && <div className="ml-auto flex items-center">{right}</div>}
      </div>
      <ExtraScrollContext.Provider value={edge.onScroll}>
        <div className="absolute inset-0" style={{ paddingTop: `calc(var(--u) * ${EXTRA_TOP})` }}>
          {children}
        </div>
      </ExtraScrollContext.Provider>
    </div>
  );
}
