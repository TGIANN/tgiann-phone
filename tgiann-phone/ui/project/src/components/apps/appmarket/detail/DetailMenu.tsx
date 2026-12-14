import { EllipsisVertical, PencilLine, Tags, Trash2 } from "lucide-react";
import { useAppSelector } from "@/app/hooks";
import { useLang } from "@/hooks/useLang";
import { selectIsInstalled } from "@/store/appsSelectors";
import Tooltip from "@/components/Tooltip";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { storeNav } from "@/components/apps/appmarket/appMarketNav";
import type { StoreTheme } from "@/components/apps/appmarket/appMarketTheme";
import { useCanRate, useStoreActions } from "@/components/apps/appmarket/useStoreActions";
import type { PhoneAppEntry } from "@/types/apps";

/** More button of the app page: review, category, uninstall (removable installed apps only). */
export default function DetailMenu({ app, t }: { app: PhoneAppEntry; t: StoreTheme }) {
  const lang = useLang();
  const installed = useAppSelector(selectIsInstalled(app.id));
  const mine = useAppSelector((s) => !!s.apps.myReviews[app.id]);
  const canRate = useCanRate(app.id);
  const actions = useStoreActions();

  return (
    <DropdownMenu modal={false}>
      <Tooltip label={lang("UI_APPMARKET_MORE")} side="bottom">
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            aria-label={lang("UI_APPMARKET_MORE")}
            className="flex size-[calc(var(--u)*44)] cursor-pointer items-center justify-center rounded-full outline-none transition duration-150 hover:opacity-80 active:scale-92"
            style={{ background: t.button, boxShadow: t.buttonShadow, color: t.text }}
          >
            <EllipsisVertical className="size-[calc(var(--u)*24)]" strokeWidth={2} />
          </button>
        </DropdownMenuTrigger>
      </Tooltip>
      <DropdownMenuContent theme="appmarket" align="end" animated>
        {canRate && (
          <DropdownMenuItem onSelect={() => storeNav.reviewSheet(app.id)}>
            <PencilLine strokeWidth={2} />
            {lang(mine ? "UI_APPMARKET_EDIT_REVIEW" : "UI_APPMARKET_WRITE_REVIEW")}
          </DropdownMenuItem>
        )}
        {app.category && (
          <DropdownMenuItem onSelect={() => storeNav.push({ kind: "category", category: app.category ?? "other", game: !!app.game })}>
            <Tags strokeWidth={2} />
            {lang("UI_APPMARKET_MORE_IN_CATEGORY")}
          </DropdownMenuItem>
        )}
        {installed && app.removable && (
          <DropdownMenuItem danger onSelect={() => actions.askRemove(app.id)}>
            <Trash2 strokeWidth={2} />
            {lang("UI_APPMARKET_UNINSTALL")}
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
