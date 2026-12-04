import { AnimatePresence, motion } from "motion/react";
import { LayoutGrid, Palette, Plus } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { setAddAppSheet, setHomeEditMode, setIconCustomize, setWidgetGallery } from "@/store/phoneSlice";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useAnim } from "@/lib/anim";
import { EDIT_BAR_Y } from "@/lib/homeGeometry";
import { useLang } from "@/hooks/useLang";
import { cn } from "@/lib/utils";
import { useBlurFx } from "@/hooks/useBlurFx";
import { HOME_MENU_BLUR, HOME_MENU_THEME, homeMenuGlass } from "@/components/home/homeMenuTheme";
import { useTgiGlass } from "@/components/glass/useTgiGlass";
import IconCustomizeSheet from "@/components/home/customize/IconCustomizeSheet";

interface EditBarProps {
  visible: boolean;
}

const SLOT = "absolute flex h-[calc(var(--u)*30)] w-[calc(var(--u)*120)] items-center justify-center";
const CAPSULE =
  "flex h-[calc(var(--u)*30)] cursor-pointer items-center rounded-full px-[calc(var(--u)*15)] text-[calc(var(--u)*15)] leading-none font-semibold outline-none transition-[filter,background-color] duration-150";

/** Edit-mode bar in the status bar row: "Edit" menu (Add Widget, Add Apps, Customize) and "Done". */
export default function EditBar({ visible }: EditBarProps) {
  const dispatch = useAppDispatch();
  const anim = useAnim();
  const t = useLang();
  const blurFx = useBlurFx();
  const menuGlass = useTgiGlass({ blur: HOME_MENU_BLUR, rim: true });
  const light = useAppSelector((s) => s.phone.wallpaperTone.top) === "dark";
  const top = `calc(var(--u) * ${EDIT_BAR_Y - 15})`;

  return (
    <>
      <AnimatePresence>
        {visible && (
          <div key="edit-bar" data-home-ignore="" className="absolute inset-x-0 top-0 z-20">
            <div className={SLOT} style={{ left: "calc(var(--u) * 8)", top }}>
              <DropdownMenu modal={false}>
                <DropdownMenuTrigger asChild>
                  <motion.button
                    type="button"
                    {...anim.homeEditCapsule}
                    whileTap={{ scale: 0.95 }}
                    className={cn(
                      CAPSULE,
                      "shadow-[inset_0_0_0_calc(var(--u)*0.5)_rgba(255,255,255,0.3),inset_0_calc(var(--u)*1)_0_rgba(255,255,255,0.3)]",
                      light ? "bg-[rgba(255,255,255,0.5)] text-[#111111] hover:bg-[rgba(255,255,255,0.62)]" : "bg-[rgba(255,255,255,0.2)] text-[#ffffff] hover:bg-[rgba(255,255,255,0.28)]"
                    )}
                  >
                    {t("UI_HOME_EDIT")}
                  </motion.button>
                </DropdownMenuTrigger>
                <DropdownMenuContent theme={HOME_MENU_THEME} animated align="start" sideOffset={8} ref={menuGlass} style={homeMenuGlass(blurFx)} onCloseAutoFocus={(e) => e.preventDefault()}>
                  <DropdownMenuItem onSelect={() => dispatch(setWidgetGallery(true))}>
                    <span className="flex-1">{t("UI_HOME_ADD_WIDGET")}</span>
                    <LayoutGrid strokeWidth={2} />
                  </DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => dispatch(setAddAppSheet(true))}>
                    <span className="flex-1">{t("UI_ADD_APPS")}</span>
                    <Plus strokeWidth={2} />
                  </DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => dispatch(setIconCustomize(true))}>
                    <span className="flex-1">{t("UI_HOME_CUSTOMIZE")}</span>
                    <Palette strokeWidth={2} />
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
            <div className={SLOT} style={{ left: "calc(var(--u) * 262)", top }}>
              <motion.button
                type="button"
                {...anim.homeEditCapsule}
                whileTap={{ scale: 0.95 }}
                onClick={() => dispatch(setHomeEditMode(false))}
                className={cn(CAPSULE, "bg-[#ffffff] text-[#111111] shadow-[0_calc(var(--u)*2)_calc(var(--u)*8)_rgba(0,0,0,0.18)] hover:bg-[rgba(255,255,255,0.88)]")}
              >
                {t("UI_DONE")}
              </motion.button>
            </div>
          </div>
        )}
      </AnimatePresence>
      <IconCustomizeSheet />
    </>
  );
}
