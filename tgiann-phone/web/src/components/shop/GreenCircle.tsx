/** Green target dot used as a section marker in every tgiann panel header. */
export default function GreenCircle({ className = "size-[1.3vh]" }: { className?: string }) {
  return (
    <svg viewBox="0 0 14 14" className={`${className} shrink-0 fill-tgi-green stroke-tgi-green`} aria-hidden>
      <circle cx="7" cy="7" r="3" />
      <circle cx="7" cy="7" r="5" strokeOpacity={0.2} strokeWidth={4} fill="none" />
    </svg>
  );
}
