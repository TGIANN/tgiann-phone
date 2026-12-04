import { MicOff, Pause } from "lucide-react";
import { shallowEqual } from "react-redux";
import { useAppSelector } from "@/app/hooks";
import { useLang } from "@/hooks/useLang";
import { avatarOf, displayNameOf } from "@/hooks/useContactName";
import { formatPhoneNumber } from "@/lib/format";
import { cn } from "@/lib/utils";
import Avatar from "@/components/Avatar";
import type { PhoneCallView } from "@/types/phone";

/** Everyone in a group call with their live state (ringing, on hold, muted). */
export default function CallParticipants({ call }: { call: PhoneCallView }) {
  const lang = useLang();
  const avatars = useAppSelector((s) => Object.fromEntries((call.participants ?? []).map((p) => [p.number, p.avatarUrl || avatarOf(s, p.number)])), shallowEqual);
  const names = useAppSelector((s) => Object.fromEntries((call.participants ?? []).map((p) => [p.number, displayNameOf(s, p.number)])));
  const others = (call.participants ?? []).filter((p) => p.number !== call.me && p.state !== "left" && p.state !== "declined" && p.state !== "missed");

  return (
    <div className="flex w-full flex-col gap-[calc(var(--u)*8)] px-[calc(var(--u)*24)]">
      {others.map((p) => {
        const name = names[p.number] || call.fixedLine || formatPhoneNumber(p.number);
        const sub = p.state === "ringing" ? lang("UI_CALL_CALLING") : p.hold ? lang("UI_CALL_ON_HOLD") : formatPhoneNumber(p.number);
        return (
          <div key={p.number} className="flex items-center gap-[calc(var(--u)*12)] rounded-[calc(var(--u)*16)] bg-white/10 px-[calc(var(--u)*12)] py-[calc(var(--u)*10)]">
            <Avatar src={avatars[p.number]} name={name} initialSize={16} className="size-[calc(var(--u)*40)] shrink-0" />
            <div className="flex min-w-0 flex-1 flex-col">
              <span className="truncate text-[calc(var(--u)*15)] leading-[calc(var(--u)*20)] font-medium text-white">{name}</span>
              <span className={cn("text-[calc(var(--u)*12)] leading-[calc(var(--u)*16)] text-white/60", p.state === "ringing" && "animate-pulse")}>{sub}</span>
            </div>
            {p.muted && <MicOff className="w-[calc(var(--u)*16)] text-white/60" strokeWidth={2} />}
            {p.hold && <Pause className="w-[calc(var(--u)*16)] text-white/60" strokeWidth={2} />}
          </div>
        );
      })}
    </div>
  );
}
