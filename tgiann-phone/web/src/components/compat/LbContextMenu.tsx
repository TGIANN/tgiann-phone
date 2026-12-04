import { fetchNui } from "@/lib/nui";
import Sheet from "@/components/Sheet";
import { useAppTheme } from "@/components/appTheme";
import { useLang } from "@/hooks/useLang";
import { setLbCompat } from "@/components/compat/lbCompatStore";
import type { LbContextMenuData } from "@/components/compat/lbTypes";

const DANGER = "#ff453a";

/** exports["lb-phone"]:SetContextMenu: an action sheet; the picked button (or none) goes back to Lua. */
export default function LbContextMenu({ menu }: { menu: LbContextMenuData | null }) {
  const t = useAppTheme();
  const lang = useLang();

  const finish = (index?: number) => {
    if (!menu) return;
    setLbCompat({ menu: null });
    if (menu.onResult) menu.onResult(index);
    else fetchNui("lbContextMenuResult", { id: menu.id, index: index === undefined ? undefined : index + 1 }).catch(() => {});
  };

  return (
    <Sheet open={menu !== null} onClose={() => finish()} zClass="z-40" background="transparent">
      {menu && (
        <div className="flex flex-col gap-[calc(var(--u)*8)] px-[calc(var(--u)*10)] pb-[calc(var(--u)*34)]">
          <div className="overflow-hidden rounded-[calc(var(--u)*14)]" style={{ background: t.bg }}>
            {menu.title && (
              <p className="px-[calc(var(--u)*16)] py-[calc(var(--u)*12)] text-center text-[calc(var(--u)*13)] leading-[calc(var(--u)*18)]" style={{ color: t.muted }}>
                {menu.title}
              </p>
            )}
            {menu.buttons.map((button, i) => (
              <button
                key={i}
                onClick={() => finish(i)}
                disabled={button.disabled === true}
                className="h-[calc(var(--u)*56)] w-full cursor-pointer text-[calc(var(--u)*17)] transition duration-150 hover:opacity-80 active:opacity-60 disabled:cursor-default disabled:opacity-40"
                style={{
                  color: button.color === "red" ? DANGER : t.accent,
                  fontWeight: button.bold ? 600 : 400,
                  borderTop: i > 0 || menu.title ? `1px solid ${t.divider}` : undefined,
                }}
              >
                {button.title}
              </button>
            ))}
          </div>
          <button
            onClick={() => finish()}
            className="h-[calc(var(--u)*56)] w-full cursor-pointer rounded-[calc(var(--u)*14)] text-[calc(var(--u)*17)] font-semibold transition duration-150 hover:opacity-80 active:opacity-60"
            style={{ background: t.bg, color: t.accent }}
          >
            {lang("UI_CANCEL")}
          </button>
        </div>
      )}
    </Sheet>
  );
}
