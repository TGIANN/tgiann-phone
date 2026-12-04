/* TGI Pulse and status bar geometry in phone canvas units (390x844, the
   visible screen). The Screen container bleeds SCREEN_BLEED past the canvas on
   every side (Phone.tsx), so canvas-positioned layers sit in a box offset by it.
   The pulse is one black shape: a fixed box spanning the canvas width whose
   clip-path plays spring keyframes (pulseShapeMotion.ts). At rest it is the
   round camera hole of the phone prop; every view grows out of it. The
   code-drawn hole sits underneath, so the shape never looks smaller than the
   hardware cutout while it bounces. */

export const u = (n: number) => `calc(var(--u) * ${n})`;

export const SCREEN_BLEED = 2;

/** Front camera hole, measured on the tgiann_phone prop's screen texture (centred, ~17.5u wide, centre 28.4u down). */
export const PULSE_HOLE = { cx: 195, cy: 28.5, d: 18 } as const;
export const PULSE_HOLE_R = PULSE_HOLE.d / 2;
export const PULSE_HOLE_TOP = PULSE_HOLE.cy - PULSE_HOLE_R;
/** Capsule of the compact views (ears, flashes), centred on the hole. */
export const PULSE_CAPSULE_H = 37;
export const PULSE_CAPSULE_R = PULSE_CAPSULE_H / 2;
/** Top of the shape box: the compact capsule's top; wide views start here too. */
export const PULSE_TOP = PULSE_HOLE.cy - PULSE_CAPSULE_R;
export const PULSE_CENTER_X = PULSE_HOLE.cx;
export const PULSE_CENTER_Y = PULSE_HOLE.cy;

/** Clip box of the shape: full canvas width, tall enough for the largest view plus its spring overshoot. */
export const PULSE_SHAPE_W = 390;
export const PULSE_SHAPE_H = 210;

/** Expanded views: one card width and padding for every widget. */
export const PULSE_WIDE_W = 368;
export const PULSE_PAD = 24;
/** Leading glyph / avatar of an expanded view. */
export const PULSE_LEAD = 48;
/** Round action button of an expanded view. */
export const PULSE_BUTTON = 44;
export const PULSE_GAP = 12;
export const PULSE_CARD_RADIUS = 32;

/** Compact pulse activity: leading and trailing ears either side of the hole. */
export const PULSE_COMPACT_W = 230;

/** Single row view (incoming call, alarm, plain notification): pad + 48 lead + pad. */
export const PULSE_ROW_H = PULSE_PAD * 2 + PULSE_LEAD;
/** Plain notification text: title line (16/22) + message lines (12/16). */
export const PULSE_TITLE_LINE_H = 22;
export const PULSE_MSG_LINE_H = 16;
/* Nested corners are concentric: outer radius = inner radius + the gap between them. */
/** Plain notification: icon corner + padding give the card radius. */
export const PULSE_BANNER_PAD = 22;
export const PULSE_BANNER_ICON_R = 20;
export const PULSE_BANNER_R = PULSE_BANNER_ICON_R + PULSE_BANNER_PAD;
/** Actions notification: the pill buttons set the inner radius, the card follows. */
export const PULSE_ACTIONS_PAD = 14;
export const PULSE_ACTIONS_INNER_R = PULSE_BUTTON / 2;
export const PULSE_ACTIONS_R = PULSE_ACTIONS_INNER_R + PULSE_ACTIONS_PAD;
export const PULSE_BANNER_GAP = 10;
/** Plain notification text column: card minus pads, lead and gap. */
export const PULSE_TEXT_W = PULSE_WIDE_W - PULSE_BANNER_PAD * 2 - PULSE_LEAD - PULSE_BANNER_GAP;
/** Actions notification: band (72) + gap + button row (44). */
export const PULSE_ACTIONS_H = PULSE_ACTIONS_PAD * 2 + 72 + PULSE_GAP + PULSE_BUTTON;
/** Expanded call: caller row + gap + control row. */
export const PULSE_CALL_H = PULSE_PAD * 2 + PULSE_LEAD + PULSE_GAP + PULSE_BUTTON;
/** Expanded call of another app: three bigger controls. */
export const PULSE_APP_CALL_BUTTON = 56;
export const PULSE_APP_CALL_H = PULSE_PAD * 2 + PULSE_LEAD + PULSE_GAP + PULSE_APP_CALL_BUTTON;
/** Expanded voice memo: one row around the stop button. */
export const PULSE_VOICE_H = PULSE_PAD * 2 + PULSE_BUTTON;
/** Expanded timer: a medium capsule. */
export const PULSE_TIMER = { width: 284, height: 64 } as const;
/** Video call invite: hint row under the caller row. */
export const PULSE_INVITE_HINT_H = 22;

export const STATUS_BAR_H = 54;
export const STATUS_TIME_CENTER_X = 68;
export const STATUS_RIGHT_EDGE_X = 355;

/** Status bar strip the pulse pet walks on: clear of the clock and its focus moon (ends ~108) and of the status icons
 *  (signal starts at 278, the widest no-service text at 265), so the pet never walks over them. */
export const PET_STRIP = { left: 112, right: 260 } as const;
