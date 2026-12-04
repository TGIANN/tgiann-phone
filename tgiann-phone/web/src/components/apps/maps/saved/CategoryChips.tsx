import { categoryStyle } from "@/lib/maps/placeIcons";
import { useLang } from "@/hooks/useLang";
import FilterMenu from "@/components/common/FilterMenu";
import { useFindTheme } from "@/components/apps/maps/find/findTheme";

interface CategoryChipsProps {
  categories: string[];
  value: string | null;
  onChange: (category: string | null) => void;
  label: (category: string) => string;
}

/** Category filter of the saved places: one pill, the categories in a menu with their colored glyphs. */
export default function CategoryChips({ categories, value, onChange, label }: CategoryChipsProps) {
  const t = useFindTheme();
  const lang = useLang();
  const glyph = (key: string) => {
    const { icon: Icon, color } = categoryStyle(key);
    return <Icon className="w-[calc(var(--u)*14)] shrink-0" strokeWidth={2.3} style={{ color }} />;
  };

  return (
    <div className="flex shrink-0 px-[calc(var(--u)*14)] pt-[calc(var(--u)*2)] pb-[calc(var(--u)*10)]">
      <FilterMenu
        value={value ?? ""}
        onChange={(key) => onChange(key || null)}
        colors={{ bg: t.chip, text: t.text, muted: t.muted, accent: t.accent }}
        options={[{ value: "", label: lang("UI_MAPS_ALL") }, ...categories.map((c) => ({ value: c, label: label(c), icon: glyph(c) }))]}
      />
    </div>
  );
}
