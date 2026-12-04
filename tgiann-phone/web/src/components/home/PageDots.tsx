import { cn } from "@/lib/utils";
import { useLang } from "@/hooks/useLang";

interface PageDotsProps {
  page: number;
  pageCount: number;
  onSelect?: (page: number) => void;
}

/** Page indicator under the open folder panel; each dot jumps to its page. */
export default function PageDots({ page, pageCount, onSelect }: PageDotsProps) {
  const t = useLang();
  return (
    <div data-home-ignore="" className="flex items-center gap-[calc(var(--u)*1)]">
      {Array.from({ length: pageCount }, (_, i) => (
        <button
          key={i}
          type="button"
          aria-label={t("UI_HOME_PAGE", i + 1)}
          onClick={() => onSelect?.(i)}
          className="group flex size-[calc(var(--u)*15)] cursor-pointer items-center justify-center outline-none"
        >
          <span
            className={cn(
              "size-[calc(var(--u)*7)] rounded-full transition-colors duration-150",
              i === page ? "bg-[#ffffff]" : "bg-[rgba(255,255,255,0.35)] group-hover:bg-[rgba(255,255,255,0.6)]"
            )}
          />
        </button>
      ))}
    </div>
  );
}
