import { useState } from "react";
import { Check, FolderMinus, LayoutGrid, MinusCircle, Pencil } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { HOME_MENU_BLUR, HOME_MENU_THEME, homeMenuGlass } from "@/components/home/homeMenuTheme";
import { useTgiGlass } from "@/components/glass/useTgiGlass";
import type { ScreenRect } from "@/lib/homeIconRects";
import { getWidgetMeta, type WidgetSize } from "@/lib/widgets";
import { useBlurFx } from "@/hooks/useBlurFx";
import { useLang } from "@/hooks/useLang";
import type { TileHit } from "@/components/home/dragTypes";

export interface HomeMenuState {
  hit: TileHit;
  rect: ScreenRect;
}

export interface HomeMenuActions {
  onEdit: () => void;
  onRemoveApp: (appId: string) => void;
  onRemoveFolder: (folderId: string) => void;
  onRenameFolder: (folderId: string) => void;
  onRemoveWidget: (widgetId: string) => void;
  onResizeWidget: (widgetId: string, size: WidgetSize) => void;
}

interface HomeContextMenuProps extends HomeMenuActions {
  menu: HomeMenuState | null;
  onClose: () => void;
}

const SIZE_KEYS: Record<WidgetSize, string> = { small: "UI_HOME_WIDGET_SMALL", medium: "UI_HOME_WIDGET_MEDIUM", large: "UI_HOME_WIDGET_LARGE" };

/** Long-press / right-click menu anchored at the pressed tile. */
export default function HomeContextMenu({ menu, onClose, ...actions }: HomeContextMenuProps) {
  const t = useLang();
  const blurFx = useBlurFx();
  const menuGlass = useTgiGlass({ blur: HOME_MENU_BLUR, rim: true });
  // The closing menu stays anchored where it was: a moving trigger would make the popper re-measure while it fades out
  const [shown, setShown] = useState(menu);
  if (menu !== null && menu !== shown) setShown(menu);
  const current = menu ?? shown;
  const rect = current?.rect ?? { x: 0, y: 0, w: 0, h: 0 };
  const hit = current?.hit;
  const item = hit?.kind === "grid" ? hit.item : null;
  const appId = hit && hit.kind !== "grid" ? hit.appId : item?.type === "app" ? item.id : null;
  const widget = item?.type === "widget" ? item : null;
  const sizes = widget ? (getWidgetMeta(widget.id)?.sizes ?? []) : [];
  const run = (fn: () => void) => () => {
    onClose();
    fn();
  };

  return (
    <DropdownMenu open={menu !== null} onOpenChange={(open) => !open && onClose()} modal={false}>
      <DropdownMenuTrigger asChild>
        <div
          aria-hidden
          tabIndex={-1}
          className="pointer-events-none absolute"
          style={{ left: `calc(var(--u) * ${rect.x})`, top: `calc(var(--u) * ${rect.y})`, width: `calc(var(--u) * ${rect.w})`, height: `calc(var(--u) * ${rect.h})` }}
        />
      </DropdownMenuTrigger>
      <DropdownMenuContent
        theme={HOME_MENU_THEME}
        animated
        side={rect.y + rect.h > 520 ? "top" : "bottom"}
        align={rect.x + rect.w / 2 < 130 ? "start" : rect.x + rect.w / 2 > 260 ? "end" : "center"}
        sideOffset={rect.y + rect.h > 520 ? 10 : 26}
        ref={menuGlass} style={homeMenuGlass(blurFx)}
        onCloseAutoFocus={(e) => e.preventDefault()}
      >
        {widget && sizes.length > 1 && (
          <>
            {sizes.map((size) => (
              <DropdownMenuItem key={size} role="menuitemradio" aria-checked={widget.size === size} onSelect={run(() => actions.onResizeWidget(widget.id, size))}>
                <span className="flex-1">{t(SIZE_KEYS[size])}</span>
                {widget.size === size && <Check strokeWidth={2.5} />}
              </DropdownMenuItem>
            ))}
            <DropdownMenuSeparator />
          </>
        )}
        {item?.type === "folder" && (
          <DropdownMenuItem onSelect={run(() => actions.onRenameFolder(item.id))}>
            <span className="flex-1">{t("UI_HOME_RENAME_FOLDER")}</span>
            <Pencil strokeWidth={2} />
          </DropdownMenuItem>
        )}
        <DropdownMenuItem onSelect={run(actions.onEdit)}>
          <span className="flex-1">{t("UI_HOME_EDIT_HOME")}</span>
          <LayoutGrid strokeWidth={2} />
        </DropdownMenuItem>
        {appId && (
          <DropdownMenuItem danger onSelect={run(() => actions.onRemoveApp(appId))}>
            <span className="flex-1">{t("UI_HOME_REMOVE_APP")}</span>
            <MinusCircle strokeWidth={2} />
          </DropdownMenuItem>
        )}
        {item?.type === "folder" && (
          <DropdownMenuItem danger onSelect={run(() => actions.onRemoveFolder(item.id))}>
            <span className="flex-1">{t("UI_HOME_REMOVE_FOLDER")}</span>
            <FolderMinus strokeWidth={2} />
          </DropdownMenuItem>
        )}
        {widget && (
          <DropdownMenuItem danger onSelect={run(() => actions.onRemoveWidget(widget.id))}>
            <span className="flex-1">{t("UI_HOME_REMOVE_WIDGET")}</span>
            <MinusCircle strokeWidth={2} />
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
