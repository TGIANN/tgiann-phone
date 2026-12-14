/** Phone model sold in the store (config.shop.phones + inventory label). */
export interface ShopPhone {
  itemName: string;
  label: string;
  price: number;
}

/** A SIM card registered to the player (tgiann_phone_numbers). */
export interface ShopSim {
  number: string;
  generation: number;
  /** An online phone runs this SIM right now. */
  inUse: boolean;
  /** Phone profile name of whoever used the SIM last. */
  holderName?: string;
  /** Epoch ms of the last use. */
  lastUsedAt?: number;
}

/** Store snapshot (NUI "shopOpen" and every action result). */
export interface ShopData {
  ok: boolean;
  money: { cash: number; bank: number };
  simEnabled: boolean;
  simPrice: number;
  simReplacePrice: number;
  phones: ShopPhone[];
  sims: ShopSim[];
}

export interface ShopActionResult {
  ok?: boolean;
  error?: string;
  /** Units delivered (cart checkout, also on a partial delivery). */
  bought?: number;
  /** Numbers of the SIM cards bought. */
  numbers?: string[];
  data?: ShopData;
}
