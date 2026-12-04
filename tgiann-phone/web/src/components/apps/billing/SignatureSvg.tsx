import { useMemo } from "react";
import { parseSignature, signaturePath, SIGNATURE_H, SIGNATURE_W } from "@/lib/signatureData";

/** Stored signature strokes drawn as vector paths. */
export default function SignatureSvg({ data, className, stroke = "#000000", strokeWidth = 2.2 }: { data: string | null | undefined; className?: string; stroke?: string; strokeWidth?: number }) {
  const paths = useMemo(() => parseSignature(data)?.s.map(signaturePath) ?? null, [data]);
  if (!paths) return null;
  return (
    <svg viewBox={`0 0 ${SIGNATURE_W} ${SIGNATURE_H}`} preserveAspectRatio="xMidYMid meet" className={className} aria-hidden="true">
      {paths.map((d, i) => (
        <path key={i} d={d} fill="none" stroke={stroke} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
      ))}
    </svg>
  );
}
