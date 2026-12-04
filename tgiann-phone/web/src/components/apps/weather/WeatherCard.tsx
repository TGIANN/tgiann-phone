import type { ReactNode } from "react";
import type { IconDefinition } from "@fortawesome/free-solid-svg-icons";
import { FaIcon } from "@/components/ui/FaIcon";
import { cn } from "@/lib/utils";

/** Translucent card over the sky with a small caps title row. */
export default function WeatherCard({ icon, title, children, className }: { icon: IconDefinition; title: string; children: ReactNode; className?: string }) {
  return (
    <div className={cn("flex flex-col rounded-[calc(var(--u)*18)] bg-[rgba(8,18,38,0.2)] p-[calc(var(--u)*14)] text-white", className)}>
      <div className="flex items-center gap-[calc(var(--u)*6)] text-[calc(var(--u)*12)] leading-[calc(var(--u)*16)] font-semibold tracking-[0.04em] text-[rgba(255,255,255,0.6)] uppercase">
        <FaIcon icon={icon} className="size-[calc(var(--u)*11)]" />
        <span className="truncate">{title}</span>
      </div>
      {children}
    </div>
  );
}
