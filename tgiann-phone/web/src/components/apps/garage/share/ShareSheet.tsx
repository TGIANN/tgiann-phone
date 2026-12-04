import { useState } from "react";
import { Loader2, UserMinus, UserPlus, Users } from "lucide-react";
import { useLang } from "@/hooks/useLang";
import Sheet, { SHEET_TITLE_H } from "@/components/Sheet";
import VirtualList from "@/components/VirtualList";
import Avatar from "@/components/Avatar";
import IconButton from "@/components/common/IconButton";
import EmptyState from "@/components/common/EmptyState";
import ContactPickSheet from "@/components/chat/ContactPickSheet";
import { useHomeEscape } from "@/components/home/useHomeEscape";
import { useShares } from "@/components/apps/garage/share/useShares";
import { openGarageSheet, useGarage } from "@/components/apps/garage/garageStore";
import { displayName } from "@/components/apps/garage/vehicleText";
import type { GarageTheme } from "@/components/apps/garage/garageTheme";
import type { ShareEntry } from "@/components/apps/garage/garageTypes";

const SHEET_H = 520;
const INTRO_H = 118;

/** Who else can drive this car: the list with remove buttons, and Add person through the contact picker (or a typed number). */
export default function ShareSheet({ t }: { t: GarageTheme }) {
  const lang = useLang();
  const sheet = useGarage((s) => s.sheet);
  const labels = useGarage((s) => s.labels);
  const open = sheet?.kind === "share";
  const [shown, setShown] = useState<string | null>(null);
  if (open && sheet.plate !== shown) setShown(sheet.plate);
  const v = useGarage((s) => s.vehicles.find((x) => x.plate === shown));
  const [picking, setPicking] = useState(false);
  const shares = useShares(shown, open, (name) => lang("UI_GARAGE_SHARE_DONE", name));

  useHomeEscape(() => {
    if (!picking) return false;
    setPicking(false);
    return true;
  });

  const pick = (number: string) => {
    setPicking(false);
    void shares.add(number);
  };

  return (
    <>
      <Sheet open={open && !!v} onClose={() => openGarageSheet(null)} theme="garage" title={lang("UI_GARAGE_SHARE_ACCESS")} height={SHEET_H}>
        <div className="absolute inset-x-0 z-10 flex flex-col gap-[calc(var(--u)*12)] px-[calc(var(--u)*16)]" style={{ top: `calc(var(--u) * ${SHEET_TITLE_H})`, height: `calc(var(--u) * ${INTRO_H})` }}>
          <p className="px-[calc(var(--u)*4)] text-[calc(var(--u)*14)] leading-[calc(var(--u)*20)]" style={{ color: t.muted }}>
            {lang("UI_GARAGE_SHARE_INTRO", v ? displayName(v, labels) : "")}
          </p>
          <button
            type="button"
            onClick={() => setPicking(true)}
            disabled={shares.busy === "add"}
            className="flex h-[calc(var(--u)*48)] shrink-0 cursor-pointer items-center justify-center gap-[calc(var(--u)*8)] rounded-full text-[calc(var(--u)*15)] font-semibold transition duration-150 hover:opacity-90 active:scale-97 disabled:cursor-default disabled:opacity-60"
            style={{ background: t.accentSoft, color: t.accent }}
          >
            {shares.busy === "add" ? <Loader2 className="size-[calc(var(--u)*18)] animate-spin" strokeWidth={2.4} /> : <UserPlus className="size-[calc(var(--u)*18)]" strokeWidth={2.3} />}
            {lang("UI_GARAGE_SHARE_ADD")}
          </button>
        </div>
        <VirtualList<ShareEntry>
          items={shares.list ?? []}
          getItemKey={(s) => s.cid}
          estimateSize={62}
          paddingStart={SHEET_TITLE_H + INTRO_H + 4}
          paddingEnd={30}
          loading={shares.list === null && !shares.error}
          className="ph-scroll absolute inset-0 px-[calc(var(--u)*16)]"
          empty={
            <EmptyState
              icon={Users}
              theme={{ chip: t.control, text: t.text, muted: t.muted }}
              size="md"
              title={lang(shares.error ? "UI_GARAGE_ERR_FAILED" : "UI_GARAGE_SHARE_EMPTY")}
              desc={shares.error ? undefined : lang("UI_GARAGE_SHARE_EMPTY_HINT")}
              style={{ paddingTop: `calc(var(--u) * ${SHEET_TITLE_H + INTRO_H + 30})` }}
            />
          }
          renderItem={(entry, i) => (
            <div className="relative flex h-[calc(var(--u)*62)] items-center gap-[calc(var(--u)*12)] px-[calc(var(--u)*4)]">
              {i > 0 && <span className="pointer-events-none absolute top-0 right-0 left-[calc(var(--u)*58)] h-px" style={{ background: t.divider }} />}
              <Avatar name={entry.name} initialSize={16} className="size-[calc(var(--u)*42)] shrink-0" />
              <span className="flex min-w-0 flex-1 flex-col gap-[calc(var(--u)*3)]">
                <span className="truncate text-[calc(var(--u)*15)] leading-[calc(var(--u)*20)] font-semibold" style={{ color: t.text }}>
                  {entry.name}
                </span>
                <span className="text-[calc(var(--u)*13)] leading-[calc(var(--u)*17)]" style={{ color: t.muted }}>
                  {lang("UI_GARAGE_SHARE_CAN_DRIVE")}
                </span>
              </span>
              <IconButton label={lang("UI_GARAGE_SHARE_REMOVE", entry.name)} size={34} side="left" bg={t.dark ? "rgba(255,69,58,0.14)" : "rgba(255,59,48,0.1)"} color={t.danger} disabled={shares.busy !== null} onClick={() => void shares.remove(entry)}>
                {shares.busy === entry.cid ? <Loader2 className="size-[calc(var(--u)*16)] animate-spin" strokeWidth={2.4} /> : <UserMinus className="size-[calc(var(--u)*16)]" strokeWidth={2.3} />}
              </IconButton>
            </div>
          )}
        />
      </Sheet>
      <ContactPickSheet open={picking} title={lang("UI_GARAGE_SHARE_PICK")} onClose={() => setPicking(false)} onPick={(c) => pick(c.number)} onNumber={(n) => pick(n)} />
    </>
  );
}
