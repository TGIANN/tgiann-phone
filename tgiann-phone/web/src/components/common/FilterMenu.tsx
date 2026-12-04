import type { ReactNode } from "react";
import { faCheck, faChevronDown } from "@fortawesome/free-solid-svg-icons";
import { FaIcon } from "@/components/ui/FaIcon";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

export interface FilterMenuOption<T extends string> {
  value: T;
  label: string;
  /** Badge next to the label. */
  count?: number;
  icon?: ReactNode;
}

export interface FilterMenuColors {
  bg: string;
  text: string;
  muted: string;
  accent: string;
}

interface FilterMenuProps<T extends string> {
  value: T;
  options: FilterMenuOption<T>[];
  onChange: (value: T) => void;
  colors: FilterMenuColors;
  /** Registered app menu theme (registerAppTheme). */
  menuTheme?: string;
  className?: string;
}

/** One pill showing the picked filter; the choices open in a menu (no sideways scrolling chip rows). */
export default function FilterMenu<T extends string>({ value, options, onChange, colors, menuTheme, className }: FilterMenuProps<T>) {
  const current = options.find((o) => o.value === value) ?? options[0];
  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className={cn(
            "flex h-[calc(var(--u)*34)] max-w-full shrink-0 cursor-pointer items-center gap-[calc(var(--u)*7)] rounded-full px-[calc(var(--u)*14)] text-[calc(var(--u)*14)] font-semibold outline-none transition duration-150 hover:brightness-110 active:scale-97 data-[state=open]:brightness-110",
            className
          )}
          style={{ background: colors.bg, color: colors.text }}
        >
          {current?.icon}
          <span className="truncate">{current?.label}</span>
          {current?.count !== undefined && (
            <span className="tabular-nums" style={{ color: colors.muted }}>
              {current.count}
            </span>
          )}
          <FaIcon icon={faChevronDown} className="size-[calc(var(--u)*11)] shrink-0" style={{ color: colors.muted }} />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent theme={menuTheme} align="start" className="min-w-[calc(var(--u)*200)]">
        {options.map((option) => (
          <DropdownMenuItem key={option.value} role="menuitemradio" aria-checked={option.value === value} onSelect={() => onChange(option.value)}>
            {option.icon}
            <span className="min-w-0 flex-1 truncate">{option.label}</span>
            {option.count !== undefined && (
              <span className="text-[calc(var(--u)*12)] tabular-nums" style={{ color: colors.muted }}>
                {option.count}
              </span>
            )}
            <FaIcon icon={faCheck} className="size-[calc(var(--u)*13)] shrink-0" style={{ color: colors.accent, opacity: option.value === value ? 1 : 0 }} />
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
