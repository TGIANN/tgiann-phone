import { AnimatePresence, motion } from "motion/react";
import { BarChart3, CalendarRange, ClipboardCheck, X } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { useLang } from "@/hooks/useLang";
import { useAnim } from "@/lib/anim";
import { pushCalendarView, setCalendarDrawer, setCalendarFilter } from "@/store/calendarSlice";
import type { CalendarCategory, CalendarSource } from "@/types/calendar";
import VirtualList from "@/components/VirtualList";
import IconButton from "@/components/common/IconButton";
import { ScrollEdgeHeader } from "@/components/ScrollEdge";
import { useScrollEdge } from "@/components/useScrollEdge";
import { useHomeEscape } from "@/components/home/useHomeEscape";
import { useCalendarBoot, useCategoryLabel } from "@/components/apps/calendar/useCalendarData";
import { useExtraTheme } from "@/components/apps/calendar/extra/extraTheme";
import { useLoadPending, usePendingEvents } from "@/components/apps/calendar/extra/usePending";
import { DrawerLink, DrawerToggleRow } from "@/components/apps/calendar/extra/DrawerRows";
import { Caption } from "@/components/apps/calendar/extra/parts";

const DRAWER_W = 300;
const HEADER_TOP = 58;
const HEADER_H = 44;

type Row = { kind: "caption"; label: string; first: boolean } | { kind: "source"; source: CalendarSource } | { kind: "category"; cat: CalendarCategory; source: CalendarSource };

export default function CalendarDrawer() {
  const t = useExtraTheme();
  const lang = useLang();
  const anim = useAnim();
  const dispatch = useAppDispatch();
  const boot = useCalendarBoot();
  const catLabel = useCategoryLabel();
  const open = useAppSelector((s) => s.calendar.drawerOpen);
  const filter = useAppSelector((s) => s.calendar.filter);
  const pending = usePendingEvents(boot);
  const edge = useScrollEdge();
  const enabled = Boolean(boot?.eventsEnabled);
  const showApprovals = enabled && Boolean(boot?.isAdmin);
  useLoadPending(boot, open);

  const close = () => dispatch(setCalendarDrawer(false));
  useHomeEscape(() => {
    if (!open) return false;
    close();
    return true;
  });

  const toggleHidden = (id: string) => dispatch(setCalendarFilter({ hidden: filter.hidden.includes(id) ? filter.hidden.filter((x) => x !== id) : [...filter.hidden, id] }));

  const rows: Row[] = [{ kind: "caption", label: lang("UI_CAL_DRAWER_CALENDARS"), first: true }, { kind: "source", source: "personal" }];
  if (enabled) rows.push({ kind: "source", source: "public" });
  rows.push({ kind: "caption", label: lang("UI_CAL_DRAWER_CATEGORIES"), first: false });
  for (const cat of boot?.categories ?? []) rows.push({ kind: "category", cat, source: "personal" });
  if (enabled) for (const cat of boot?.eventTypes ?? []) rows.push({ kind: "category", cat, source: "public" });

  const renderRow = (row: Row) => {
    if (row.kind === "caption") {
      return (
        <div className={row.first ? "pt-[calc(var(--u)*4)]" : "pt-[calc(var(--u)*18)]"}>
          <Caption>{row.label}</Caption>
        </div>
      );
    }
    if (row.kind === "source") {
      const on = filter[row.source];
      return (
        <DrawerToggleRow
          label={lang(row.source === "personal" ? "UI_CAL_DRAWER_PERSONAL" : "UI_CAL_DRAWER_PUBLIC")}
          color={row.source === "personal" ? t.accent : t.warning}
          on={on}
          onChange={(v) => dispatch(setCalendarFilter({ [row.source]: v }))}
        />
      );
    }
    return (
      <DrawerToggleRow
        label={catLabel(row.cat)}
        sub={row.source === "public" ? lang("UI_CAL_DRAWER_EVENT_TYPE") : undefined}
        category={row.cat}
        on={!filter.hidden.includes(row.cat.id)}
        dim={!filter[row.source]}
        onChange={() => toggleHidden(row.cat.id)}
      />
    );
  };

  return (
    <AnimatePresence>
      {open && (
        <div key="drawer" className="absolute inset-0 z-40">
          <motion.div {...anim.scrim} className="absolute inset-0" style={{ background: t.scrim }} onClick={close} />
          <motion.aside
            {...anim.socialDrawer}
            role="dialog"
            aria-label={lang("UI_CAL_DRAWER_TITLE")}
            className="absolute inset-y-0 left-0 flex flex-col pb-[calc(var(--u)*30)]"
            style={{ width: `calc(var(--u) * ${DRAWER_W})`, background: t.surface, boxShadow: "0 0 calc(var(--u) * 30) rgba(0,0,0,0.25)" }}
          >
            <ScrollEdgeHeader dimRef={edge.dimRef} titleRef={edge.titleRef} bg={t.surface} color={t.text} height={140} />
            <div className="absolute inset-x-0 z-20 flex items-center justify-between px-[calc(var(--u)*20)]" style={{ top: `calc(var(--u) * ${HEADER_TOP})`, height: `calc(var(--u) * ${HEADER_H})` }}>
              <p className="text-[calc(var(--u)*24)] leading-none font-bold" style={{ color: t.text }}>
                {lang("UI_CAL_DRAWER_TITLE")}
              </p>
              <IconButton label={lang("UI_CAL_DRAWER_CLOSE")} size={36} bg={t.raised} color={t.text} onClick={close}>
                <X className="size-[calc(var(--u)*18)]" strokeWidth={2.4} />
              </IconButton>
            </div>
            <div className="relative min-h-0 flex-1">
              <VirtualList<Row>
                items={rows}
                getItemKey={(row, i) => (row.kind === "category" ? `${row.source}:${row.cat.id}` : row.kind === "source" ? row.source : `c${i}`)}
                estimateSize={48}
                paddingStart={HEADER_TOP + HEADER_H + 12}
                paddingEnd={12}
                onScroll={edge.onScroll}
                className="absolute inset-0 px-[calc(var(--u)*16)]"
                renderItem={renderRow}
              />
            </div>
            {enabled && (
            <nav className="flex flex-col gap-[calc(var(--u)*2)] px-[calc(var(--u)*8)] pt-[calc(var(--u)*10)]" style={{ borderTop: `1px solid ${t.divider}` }}>
              {enabled && <DrawerLink icon={CalendarRange} label={lang("UI_CAL_DRAWER_ALL_EVENTS")} onPress={() => dispatch(pushCalendarView({ name: "browse" }))} />}
              {showApprovals && <DrawerLink icon={ClipboardCheck} label={lang("UI_CAL_DRAWER_APPROVALS")} badge={pending.length} onPress={() => dispatch(pushCalendarView({ name: "approvals" }))} />}
              {enabled && <DrawerLink icon={BarChart3} label={lang("UI_CAL_DRAWER_STATS")} onPress={() => dispatch(pushCalendarView({ name: "stats" }))} />}
            </nav>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
