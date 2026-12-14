import tabHome from "@/assets/bank/tab-home.svg?raw";
import tabTransfer from "@/assets/bank/tab-transfer.svg?raw";
import tabBillings from "@/assets/bank/tab-billings.svg?raw";
import tabSettings from "@/assets/bank/tab-settings.svg?raw";
import transfer from "@/assets/bank/transfer.svg?raw";
import billing from "@/assets/bank/billing.svg?raw";
import plus from "@/assets/bank/plus.svg?raw";
import minus from "@/assets/bank/minus.svg?raw";
import userCheck from "@/assets/bank/user-check.svg?raw";
import dollar from "@/assets/bank/dollar.svg?raw";
import check from "@/assets/bank/check.svg?raw";
import wifi from "@/assets/bank/wifi.svg?raw";
import card from "@/assets/bank/card.svg";
import type { ListTheme } from "@/components/common/listTheme";
import type { EmptyStateTheme } from "@/components/common/EmptyState";
import type { SearchFieldTheme } from "@/components/common/SearchField";
import type { SegmentedTheme } from "@/components/common/Segmented";
import cardSmall from "@/assets/bank/card-small.svg";

/** Figma exports (gr_UI bank screens), tinted through currentColor. */
export const BANK_ICONS = { tabHome, tabTransfer, tabBillings, tabSettings, transfer, billing, plus, minus, userCheck, dollar, check, wifi };
export const BANK_CARD_ART = { card, cardSmall };

/** Design palette (dark bank skin). */
export const BANK = {
  bg: "#171717",
  bar: "#212121",
  blue: "#2f69ff",
  green: "#36ff9f",
  red: "#e52323",
  grey: "#2c2c2c",
  text50: "rgba(255,255,255,0.5)",
  text70: "rgba(255,255,255,0.7)",
  line: "rgba(255,255,255,0.1)",
};

/** Bank palette for the shared list kit (bank + billing cards). */
export const BANK_LIST: ListTheme = { card: BANK.bar, text: "#ffffff", muted: BANK.text50, divider: BANK.line, danger: BANK.red };

/** Bank palette for the shared empty state. */
export const BANK_EMPTY: EmptyStateTheme = { chip: BANK.bar, text: "#ffffff", muted: BANK.text50 };

/** Status bar clearance: tab pages start under it and scroll beneath the header dim. */
export const APP_TOP_INSET = 58;

/** Bank palette for the shared search field. */
export const BANK_SEARCH: SearchFieldTheme = { bg: BANK.bar, text: "#ffffff", muted: BANK.text50, placeholder: "rgba(255,255,255,0.4)", focus: "rgba(54,255,159,0.5)", clear: "chip" };

/** Bank palette for the shared segmented control (bank + billing). */
export const BANK_SEGMENTED: SegmentedTheme = { track: BANK.bar, thumb: BANK.green, text: "#868686", activeText: BANK.bg, hoverText: "#ffffff" };
