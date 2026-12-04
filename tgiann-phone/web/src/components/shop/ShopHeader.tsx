import { DoorOpen } from "lucide-react";
import { useAppSelector } from "@/app/hooks";
import { useLang } from "@/hooks/useLang";
import { useShop } from "@/components/shop/useShop";
import GreenCircle from "@/components/shop/GreenCircle";

/** Store title on the left, the player's name pill in the middle, ESC close on the right (inventory header pieces). */
export default function ShopHeader() {
  const lang = useLang();
  const simOperator = useAppSelector((s) => s.phone.simOperator);
  const profileName = useAppSelector((s) => s.settings.profileName);
  const { close } = useShop();

  return (
    <div className="relative flex items-start justify-between gap-[2vh]">
      <div className="flex min-w-0 flex-col gap-[0.4vh]">
        <div className="truncate font-agrandir text-[4vh] leading-[1.3] font-extrabold text-white uppercase">
          {simOperator} {lang("UI_SHOP_TITLE")}
        </div>
        <div className="font-inter text-[1.6vh] font-medium text-tgi-light">{lang("UI_SHOP_SUBTITLE")}</div>
      </div>

      {profileName && (
        <div className="absolute left-1/2 flex h-[4.4vh] items-center gap-[0.8vh] rounded-full border-[0.1vh] border-[#FFFFFF1A] bg-[rgba(217,217,217,0.02)] px-[1.5vh] font-inter text-[1.4vh] font-medium -translate-x-1/2">
          <GreenCircle />
          <p>{profileName}</p>
        </div>
      )}

      <button onClick={close} className="group ml-auto flex cursor-pointer items-center justify-end gap-[1vh] active:scale-96">
        <span className="font-inter text-[1.4vh] text-tgi-light transition-[color] duration-150 group-hover:text-white">
          <b className="text-white">ESC</b> {lang("UI_SHOP_ESC_CLOSE")}
        </span>
        <span className="flex size-[4.4vh] items-center justify-center rounded-full bg-[rgba(0,0,0,0.6)] transition-[background-color] duration-150 group-hover:bg-[rgba(16,16,16,0.6)]">
          <DoorOpen className="size-[2vh] text-tgi-secondary transition-[color] duration-150 group-hover:text-white" strokeWidth={2.2} />
        </span>
      </button>
    </div>
  );
}
