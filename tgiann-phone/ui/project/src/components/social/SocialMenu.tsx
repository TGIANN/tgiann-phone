import {
  Fragment,
  useState,
  type ReactElement,
  type SyntheticEvent,
} from "react";
import type { LucideIcon } from "lucide-react";
import { useSocial } from "@/components/social/SocialContext";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export interface SocialMenuItem {
  key: string;
  label: string;
  icon?: LucideIcon;
  danger?: boolean;
  disabled?: boolean;
  /** Hairline above this row. */
  separator?: boolean;
  onSelect: () => void;
}

interface SocialMenuProps {
  /** Single element (IconButton, chip); becomes the radix trigger through asChild. */
  trigger: ReactElement;
  items: readonly SocialMenuItem[];
  align?: "start" | "center" | "end";
  side?: "top" | "bottom" | "left" | "right";
}

const SCREEN_UNITS = 848;
const EDGE_UNITS = 8;

const phoneScreen = () =>
  document.querySelector<HTMLElement>(".phone-active .phone-screen") ??
  document.querySelector<HTMLElement>(".phone-screen");

const stop = (e: SyntheticEvent) => e.stopPropagation();

/** App-themed dropdown of the social kit: radix places it against the phone screen (flips / shifts at the edges). */
export default function SocialMenu({
  trigger,
  items,
  align = "end",
  side = "bottom",
}: SocialMenuProps) {
  const { app } = useSocial();
  const [open, setOpen] = useState(false);
  const [bounds, setBounds] = useState<{
    screen: HTMLElement | null;
    unit: number;
  }>({ screen: null, unit: 1 });
  const { screen, unit } = bounds;
  const toggle = (next: boolean) => {
    if (next) {
      const el = phoneScreen();
      setBounds({
        screen: el,
        unit: el ? el.getBoundingClientRect().height / SCREEN_UNITS : 1,
      });
    }
    setOpen(next);
  };

  // The closing tap must not reach the card under the menu: eat the click that follows this pointerdown once
  const swallowOutside = () => {
    const eat = (e: MouseEvent) => {
      e.stopPropagation();
      e.preventDefault();
    };
    window.addEventListener("click", eat, { capture: true, once: true });
    window.setTimeout(
      () => window.removeEventListener("click", eat, { capture: true }),
      400,
    );
  };

  return (
    <DropdownMenu open={open} onOpenChange={toggle} modal={false}>
      <DropdownMenuTrigger asChild onClick={stop}>
        {trigger}
      </DropdownMenuTrigger>
      <DropdownMenuContent
        theme={app}
        align={align}
        side={side}
        sideOffset={4 * unit}
        collisionBoundary={screen ?? null}
        collisionPadding={EDGE_UNITS * unit}
        onClick={stop}
        onPointerDown={stop}
        onKeyDown={stop}
        onPointerDownOutside={swallowOutside}
        onCloseAutoFocus={(e) => e.preventDefault()}
        animated
        className="min-w-[calc(var(--u)*200)]"
      >
        {items.map(
          ({
            key,
            label,
            icon: Icon,
            danger,
            disabled,
            separator,
            onSelect,
          }) => (
            <Fragment key={key}>
              {separator && <DropdownMenuSeparator />}
              <DropdownMenuItem
                danger={danger}
                disabled={disabled}
                onSelect={onSelect}
                size="lg"
              >
                {Icon && (
                  <Icon
                    className="size-[calc(var(--u)*16)]"
                    strokeWidth={2.2}
                  />
                )}
                <span className="min-w-0 flex-1 truncate">{label}</span>
              </DropdownMenuItem>
            </Fragment>
          ),
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
