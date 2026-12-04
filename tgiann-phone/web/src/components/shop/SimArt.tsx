import { cn } from "@/lib/utils";

/** CSS-drawn SIM card: dark green body, gold chip, notched corner. Scales with `className` width. */
export default function SimArt({ className, operator, dimmed = false }: { className?: string; operator?: string; dimmed?: boolean }) {
  return (
    <div
      className={cn(
        "relative aspect-[3/4] overflow-hidden rounded-[12%] border bg-[linear-gradient(160deg,#1c3a2c_0%,#0c1a13_100%)]",
        dimmed ? "border-[#FFFFFF14] grayscale" : "border-[rgba(54,255,159,0.35)]",
        className
      )}
      style={{ clipPath: "polygon(0 0, 78% 0, 100% 16%, 100% 100%, 0 100%)" }}
    >
      {/* chip */}
      <div className="absolute top-[30%] left-[18%] h-[22%] w-[38%] rounded-[14%] border border-[#8a6f2a] bg-[linear-gradient(135deg,#e2c46f_0%,#b8933d_100%)]">
        <div className="absolute inset-x-0 top-1/2 h-px bg-[#8a6f2a]" />
        <div className="absolute inset-y-0 left-1/3 w-px bg-[#8a6f2a]" />
        <div className="absolute inset-y-0 left-2/3 w-px bg-[#8a6f2a]" />
      </div>
      {/* signal arcs */}
      <div className="absolute top-[12%] right-[10%] size-[18%] rounded-full border-[0.15vh] border-[rgba(54,255,159,0.55)] border-r-transparent border-b-transparent rotate-45" />
      {operator && (
        <p className="absolute bottom-[10%] left-[14%] text-[0.9vh] leading-none font-bold tracking-[0.08em] text-[rgba(54,255,159,0.9)] uppercase">
          {operator}
        </p>
      )}
    </div>
  );
}
