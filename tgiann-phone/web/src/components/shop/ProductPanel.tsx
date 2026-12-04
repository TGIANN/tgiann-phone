import { useMemo } from "react";
import { PackageOpen } from "lucide-react";
import { useAppSelector } from "@/app/hooks";
import { useLang } from "@/hooks/useLang";
import { cn } from "@/lib/utils";
import VirtualList from "@/components/VirtualList";
import ProductCard, { PhoneArt } from "@/components/shop/ProductCard";
import SimArt from "@/components/shop/SimArt";
import { SHOP_CARD_ROW_GAP, SHOP_CARD_ROW_HEIGHT, SHOP_GRID_COLUMNS, U_PER_VH, shopPanelClass } from "@/components/shop/shopTuning";
import type { ShopPhone } from "@/types/shop";

type Product = { kind: "sim" } | { kind: "phone"; phone: ShopPhone };

/** Product cards in a virtualized grid: each virtual row holds one grid row of cards. */
export default function ProductPanel() {
  const lang = useLang();
  const data = useAppSelector((s) => s.shop.data);
  const simOperator = useAppSelector((s) => s.phone.simOperator);
  const itemImageUrl = useAppSelector((s) => s.phone.itemImageUrl);

  const { rows, count } = useMemo(() => {
    const items: Product[] = [];
    if (data?.simEnabled) items.push({ kind: "sim" });
    for (const phone of data?.phones ?? []) items.push({ kind: "phone", phone });
    const chunks: Product[][] = [];
    for (let i = 0; i < items.length; i += SHOP_GRID_COLUMNS) chunks.push(items.slice(i, i + SHOP_GRID_COLUMNS));
    return { rows: chunks, count: items.length };
  }, [data]);

  if (!data) return null;

  return (
    <div className={cn("flex min-h-0 flex-col gap-[1.2vh]", shopPanelClass)}>
      <div className="flex items-center justify-between gap-[1.2vh]">
        <div className="font-inter text-[1.4vh] text-tgi-secondary">
          <span className="font-semibold text-white tabular-nums">{count}</span> {lang("UI_SHOP_ITEMS_COUNT")}
        </div>
      </div>
      <VirtualList<Product[]>
        items={rows}
        getItemKey={(_, index) => index}
        estimateSize={SHOP_CARD_ROW_HEIGHT * U_PER_VH}
        gap={SHOP_CARD_ROW_GAP * U_PER_VH}
        overscan={2}
        className="min-h-0 flex-1 pr-[0.8vh]"
        empty={
          <div className="flex h-full flex-col items-center justify-center gap-[1vh] text-tgi-secondary">
            <PackageOpen className="size-[3.4vh] opacity-40" strokeWidth={1.8} />
            <span className="font-inter text-[1.4vh]">{lang("UI_SHOP_SIM_DISABLED")}</span>
          </div>
        }
        renderItem={(row) => (
          <div className="grid gap-[1vh]" style={{ gridTemplateColumns: `repeat(${SHOP_GRID_COLUMNS}, minmax(0, 1fr))` }}>
            {row.map((product) =>
              product.kind === "sim" ? (
                <ProductCard
                  key="sim"
                  kind="sim"
                  art={<SimArt className="w-[6.4vh]" operator={simOperator} />}
                  name={lang("UI_SHOP_SIM_CARD")}
                  description={lang("UI_SHOP_SIM_CARD_DESC")}
                  price={data.simPrice}
                />
              ) : (
                <ProductCard
                  key={product.phone.itemName}
                  kind="phone"
                  itemName={product.phone.itemName}
                  art={<PhoneArt src={itemImageUrl ? `${itemImageUrl}${product.phone.itemName}.png` : ""} />}
                  name={product.phone.label}
                  price={product.phone.price}
                />
              )
            )}
          </div>
        )}
      />
    </div>
  );
}
