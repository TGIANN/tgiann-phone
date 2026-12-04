/** Design units per vh — VirtualList measures in phone units (u). */
export const U_PER_VH = 844 / 75;

export const SHOP_GRID_COLUMNS = 4;
export const SHOP_CARD_ROW_HEIGHT = 22; // vh, estimated product row height
export const SHOP_CARD_ROW_GAP = 1; // vh
export const SHOP_CART_ROW_HEIGHT = 6.4; // vh
export const SHOP_CART_ROW_GAP = 0.8; // vh
export const SHOP_SIM_ROW_HEIGHT = 7.4; // vh
export const SHOP_SIM_ROW_GAP = 0.8; // vh
export const SHOP_CATEGORY_HEIGHT = 11; // vh
export const SHOP_CATEGORY_GAP = 0.8; // vh
export const SHOP_SHIFT_MULTIPLIER = 10; // shift + add to cart adds this many
export const SHOP_MAX_LINE_COUNT = 50;

// Solid surfaces (tgiann-inventory shop recipe): page panel, card on top of it, control on top of the card
export const shopPanelClass = "rounded-[2vh] p-[1.2vh] bg-[rgba(14,14,14,0.92)] border-[0.1vh] border-[#FFFFFF0F]";
export const shopCardClass = "rounded-[0.8vh] bg-[#181818] border-[0.1vh] border-[#FFFFFF0F]";
export const shopWellClass = "rounded-[0.6vh] bg-[#111111]";
export const shopControlClass = "bg-[#222222] border-[0.1vh] border-[#FFFFFF14] text-white hover:bg-[#333333]";
export const shopButtonClass =
  "flex items-center justify-center gap-[0.8vh] h-[3.2vh] rounded-[0.6vh] font-inter text-[1.2vh] font-bold uppercase cursor-pointer transition-[background-color,color,border-color,transform,translate,scale,rotate] duration-150 active:scale-96 disabled:opacity-40 disabled:cursor-not-allowed " +
  shopControlClass;
export const shopPrimaryButtonClass =
  "flex items-center justify-center gap-[0.8vh] h-[3.2vh] rounded-[0.6vh] font-inter text-[1.2vh] font-bold uppercase cursor-pointer transition-[background-color,color,opacity,transform,translate,scale,rotate] duration-150 active:scale-96 disabled:opacity-40 disabled:cursor-not-allowed bg-tgi-green text-tgi-green-text hover:opacity-90";
export const shopKeyChipClass =
  "inline-flex items-center h-[2.4vh] px-[0.8vh] rounded-[0.4vh] bg-[#222222] border-[0.1vh] border-[#FFFFFF14] text-white font-inter text-[1.1vh] font-bold uppercase tracking-[0.04em]";
