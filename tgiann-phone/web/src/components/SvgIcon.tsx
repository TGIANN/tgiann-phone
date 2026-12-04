import { cn } from "@/lib/utils";

interface SvgIconProps {
  /** Raw svg markup — ONLY bundled `?raw` asset imports, never runtime/user data. */
  svg: string;
  className?: string;
}

/** Inline svg tinted by currentColor. CSS mask can't load external svg urls in
 *  the old CEF, so the markup is embedded instead. */
export default function SvgIcon({ svg, className }: SvgIconProps) {
  return (
    <span
      className={cn("inline-block [&>svg]:size-full [&>svg]:block", className)}
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
}
