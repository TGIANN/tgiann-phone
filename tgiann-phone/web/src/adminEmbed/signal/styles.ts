import { ADMIN } from "@/adminEmbed/signal/signalTypes";

/** Shared looks of the editor's menus and icons. */
export const iconStyle = { width: "1.3vh", height: "1.3vh" };

export const MENU_CLASS = "z-[90] flex flex-col gap-[0.2vh] rounded-[0.6vh] border p-[0.4vh] font-inter text-white shadow-[0_1vh_3vh_rgba(0,0,0,0.6)] outline-none";
export const MENU_ITEM_CLASS =
  "flex cursor-pointer items-center gap-[1.1vh] rounded-[0.4vh] px-[1.2vh] py-[0.9vh] text-[1.15vh] text-white outline-none transition-colors duration-150 select-none data-[highlighted]:bg-[#333333]";
export const menuStyle = { background: ADMIN.menu, borderColor: ADMIN.border };
