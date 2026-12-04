import type { ChatAttachment } from "@/types/phone";

export type ChatLocation = Extract<ChatAttachment, { type: "location" }>;

const LABEL_MAX = 60;

/** The map point inside an attachment, whichever discriminator the server kept. */
export function chatLocationOf(attachment: ChatAttachment | undefined): ChatLocation | null {
  const loc = attachment as { type?: string; kind?: string; x?: unknown; y?: unknown; label?: unknown } | undefined;
  if (!loc || (loc.type !== "location" && loc.kind !== "location")) return null;
  if (typeof loc.x !== "number" || typeof loc.y !== "number" || !Number.isFinite(loc.x) || !Number.isFinite(loc.y)) return null;
  return { type: "location", x: loc.x, y: loc.y, label: typeof loc.label === "string" && loc.label ? loc.label : undefined };
}

/** Attachment payload for a shared point. */
export function locationAttachment(x: number, y: number, label?: string): ChatLocation {
  return { type: "location", kind: "location", x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10, label: label?.trim().slice(0, LABEL_MAX) || undefined };
}
