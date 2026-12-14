/* 24 grid: the phone (lens cut out) on a telescopic pole over the grip. The pole is as long as the stick level, so the
   icon itself shows how far it is out; the drawing stays centred in the box at every length. */
const PHONE_H = 7;
const GRIP_TOP = 19;
const GRIP_BOTTOM = 23.5;
/** Phone top per level: 0 collapsed, 3 fully out. */
const PHONE_TOP = [10.5, 7, 4, 1];
const TOP_OUT = PHONE_TOP[PHONE_TOP.length - 1];
const POLE_MAX = GRIP_TOP - (TOP_OUT + PHONE_H);
/** The phone at its fully out place, the lens cut out of it (even-odd). */
const PHONE_PATH =
  "M9.25 1H14.75A1.75 1.75 0 0 1 16.5 2.75V6.25A1.75 1.75 0 0 1 14.75 8H9.25A1.75 1.75 0 0 1 7.5 6.25V2.75A1.75 1.75 0 0 1 9.25 1Z" +
  "M10.8 3.4a1.2 1.2 0 1 0 2.4 0a1.2 1.2 0 1 0 -2.4 0Z";
const MOVE = "transform 240ms cubic-bezier(0.2, 0.8, 0.2, 1)";

/** Selfie stick icon whose pole grows with the level. `size` is the icon's width in phone units. */
export default function StickGlyph({ level, size }: { level: number; size: number }) {
  const top = PHONE_TOP[Math.max(0, Math.min(PHONE_TOP.length - 1, level))];
  const pole = GRIP_TOP - (top + PHONE_H);
  const centre = 12 - (top + GRIP_BOTTOM) / 2;
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden
      style={{ width: `calc(var(--u) * ${size})`, height: `calc(var(--u) * ${size})` }}
    >
      <g style={{ transform: `translateY(${centre}px)`, transition: MOVE }}>
        <g style={{ transform: `translateY(${top - TOP_OUT}px)`, transition: MOVE }}>
          <path d={PHONE_PATH} fillRule="evenodd" />
        </g>
        <rect
          x="11.1"
          y={GRIP_TOP - POLE_MAX}
          width="1.8"
          height={POLE_MAX}
          style={{
            transform: `scaleY(${pole / POLE_MAX})`,
            transformBox: "fill-box",
            transformOrigin: "bottom",
            transition: MOVE,
          }}
        />
        <rect x="10" y={GRIP_TOP} width="4" height={GRIP_BOTTOM - GRIP_TOP} rx="1.2" />
      </g>
    </svg>
  );
}
