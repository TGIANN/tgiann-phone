import * as DropdownMenuPrimitive from "@radix-ui/react-dropdown-menu";
import { createContext, useContext, type ComponentProps, type CSSProperties } from "react";
import { ChevronRight } from "lucide-react";
import { useMenuTheme, type AppMenuTheme } from "@/components/appTheme";
import { cn } from "@/lib/utils";

/* shadcn DropdownMenu re-skinned for the phone: portaled into the phone
   screen (so --u and the screen clip apply), floating-ui keeps it inside the
   screen and flips it when there is no room, sizes in u units. `theme` picks
   an app's registered menu skin; items read it from context. */

const DropdownMenu = DropdownMenuPrimitive.Root;
const DropdownMenuTrigger = DropdownMenuPrimitive.Trigger;
const DropdownMenuGroup = DropdownMenuPrimitive.Group;
const DropdownMenuSub = DropdownMenuPrimitive.Sub;

// The menu stays inside the room the phone screen leaves and scrolls past it
const CONTENT_CLASS = "z-50 max-h-[var(--radix-dropdown-menu-content-available-height)] min-w-[calc(var(--u)*150)] overflow-y-auto p-[calc(var(--u)*6)] outline-none";
const ITEM_CLASS =
  "flex cursor-pointer select-none items-center gap-[calc(var(--u)*8)] rounded-[calc(var(--u)*8)] px-[calc(var(--u)*10)] py-[calc(var(--u)*7)] text-[calc(var(--u)*14)] leading-[calc(var(--u)*20)] outline-none transition duration-100 data-[highlighted]:bg-[var(--menu-hover)] data-[disabled]:pointer-events-none data-[disabled]:opacity-40 [&_svg]:size-[calc(var(--u)*16)] [&_svg]:shrink-0";

const ITEM_LG_CLASS =
  "gap-[calc(var(--u)*12)] px-[calc(var(--u)*12)] py-[calc(var(--u)*10)] text-[calc(var(--u)*15)] leading-[calc(var(--u)*20)] font-semibold";
const ANIMATED_CLASS =
  "origin-[var(--radix-dropdown-menu-content-transform-origin)] data-[state=open]:animate-menu-in data-[state=closed]:animate-menu-out";

const MenuThemeContext = createContext<Required<AppMenuTheme> | null>(null);

function useItemTheme() {
  const fallback = useMenuTheme();
  return useContext(MenuThemeContext) ?? fallback;
}

/** Portal target: the phone screen root (inherits --u, sits above every row). */
const phoneRoot = () =>
  document.querySelector<HTMLElement>(".phone-root") ?? undefined;

const surfaceStyle = (m: Required<AppMenuTheme>, style?: CSSProperties) =>
  ({ background: m.bg, borderRadius: m.radius, boxShadow: m.shadow, "--menu-hover": m.hover, ...style }) as CSSProperties;

type ContentProps = ComponentProps<typeof DropdownMenuPrimitive.Content> & {
  /** Registered app theme key (see registerAppTheme). */
  theme?: string;
  /** Scale + fade from the trigger on open and close. */
  animated?: boolean;
};

function DropdownMenuContent({
  className,
  sideOffset = 6,
  collisionPadding = 12,
  theme,
  animated,
  style,
  ...props
}: ContentProps) {
  const menu = useMenuTheme(theme);
  return (
    <DropdownMenuPrimitive.Portal container={phoneRoot()}>
      <MenuThemeContext.Provider value={menu}>
        <DropdownMenuPrimitive.Content
          sideOffset={sideOffset}
          collisionPadding={collisionPadding}
          collisionBoundary={phoneRoot() ?? null}
          className={cn(CONTENT_CLASS, animated && ANIMATED_CLASS, className)}
          style={surfaceStyle(menu, style)}
          {...props}
        />
      </MenuThemeContext.Provider>
    </DropdownMenuPrimitive.Portal>
  );
}

function DropdownMenuSubTrigger({
  className,
  ...props
}: ComponentProps<typeof DropdownMenuPrimitive.SubTrigger>) {
  const menu = useItemTheme();
  return (
    <DropdownMenuPrimitive.SubTrigger
      className={cn(ITEM_CLASS, "data-[state=open]:bg-[var(--menu-hover)]", className)}
      style={{ color: menu.text }}
      {...props}
    >
      {props.children}
      <ChevronRight className="ml-auto" strokeWidth={2} />
    </DropdownMenuPrimitive.SubTrigger>
  );
}

function DropdownMenuSubContent({
  className,
  sideOffset = 4,
  collisionPadding = 12,
  style,
  ...props
}: ComponentProps<typeof DropdownMenuPrimitive.SubContent>) {
  const menu = useItemTheme();
  return (
    <DropdownMenuPrimitive.Portal container={phoneRoot()}>
      <DropdownMenuPrimitive.SubContent
        sideOffset={sideOffset}
        collisionPadding={collisionPadding}
        collisionBoundary={phoneRoot() ?? null}
        className={cn(CONTENT_CLASS, "max-w-[calc(var(--u)*220)]", className)}
        style={surfaceStyle(menu, style)}
        {...props}
      />
    </DropdownMenuPrimitive.Portal>
  );
}

function DropdownMenuItem({
  className,
  danger,
  size = "default",
  style,
  ...props
}: ComponentProps<typeof DropdownMenuPrimitive.Item> & { danger?: boolean; size?: "default" | "lg" }) {
  const menu = useItemTheme();
  return (
    <DropdownMenuPrimitive.Item
      className={cn(ITEM_CLASS, size === "lg" && ITEM_LG_CLASS, className)}
      style={{ color: danger ? menu.danger : menu.text, ...style }}
      {...props}
    />
  );
}

function DropdownMenuSeparator({
  className,
  style,
  ...props
}: ComponentProps<typeof DropdownMenuPrimitive.Separator>) {
  const menu = useItemTheme();
  return (
    <DropdownMenuPrimitive.Separator
      className={cn("my-[calc(var(--u)*4)] h-px", className)}
      style={{ background: menu.divider, ...style }}
      {...props}
    />
  );
}

export {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuGroup,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubTrigger,
  DropdownMenuSubContent,
};
