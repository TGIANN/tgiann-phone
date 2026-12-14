import { Fragment } from "react";
import type { LucideIcon } from "lucide-react";
import { useSocialTheme } from "@/components/social/socialTheme";

const ACCENT_TINT = "rgba(29,155,240,0.14)";

export interface Perk {
  icon: LucideIcon;
  label: string;
  sub?: string;
}

/** Card of a plan's perks: one icon row per perk with an optional muted line. */
export default function PerkList({ perks }: { perks: Perk[] }) {
  const t = useSocialTheme();
  return (
    <ul
      className="flex flex-col rounded-[calc(var(--u)*20)] px-[calc(var(--u)*6)] py-[calc(var(--u)*4)]"
      style={{ background: t.card }}
    >
      {perks.map(({ icon: Icon, label, sub }, i) => (
        <Fragment key={label}>
          {i > 0 && (
            <li
              aria-hidden
              className="mr-[calc(var(--u)*10)] ml-[calc(var(--u)*58)] h-px"
              style={{ background: t.divider }}
            />
          )}
          <li className="flex items-center gap-[calc(var(--u)*12)] px-[calc(var(--u)*10)] py-[calc(var(--u)*11)]">
            <span
              className="flex size-[calc(var(--u)*36)] shrink-0 items-center justify-center rounded-full"
              style={{ background: ACCENT_TINT, color: t.accent }}
            >
              <Icon className="size-[calc(var(--u)*19)]" strokeWidth={2} />
            </span>
            <span className="flex min-w-0 flex-1 flex-col gap-[calc(var(--u)*2)]">
              <span
                className="text-[calc(var(--u)*15)] leading-[calc(var(--u)*20)] font-medium"
                style={{ color: t.text }}
              >
                {label}
              </span>
              {sub && (
                <span
                  className="text-[calc(var(--u)*12)] leading-[calc(var(--u)*16)]"
                  style={{ color: t.muted }}
                >
                  {sub}
                </span>
              )}
            </span>
          </li>
        </Fragment>
      ))}
    </ul>
  );
}
