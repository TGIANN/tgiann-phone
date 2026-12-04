import type { ChatMessage } from "@/types/phone";

const GROUP_GAP_MS = 120_000;

export type ChatRow =
  | { kind: "intro"; key: string; address: string }
  | { kind: "divider"; key: string; time: number }
  | {
      kind: "message";
      key: number;
      message: ChatMessage;
      own: boolean;
      firstOfGroup: boolean;
      showTime: boolean;
      animateIn: boolean;
    };

const isPhotoOnly = (m: ChatMessage) => !m.body && (m.media?.length ?? 0) > 0;
const sameDay = (a: number, b: number) => new Date(a).toDateString() === new Date(b).toDateString();

/** Photo-only messages sent back to back by the same sender (no text in between,
 *  same day) fold into one bundle, like a multi-photo send. */
function bundlePhotos(items: ChatMessage[]): ChatMessage[] {
  const bundled: ChatMessage[] = [];
  for (let i = 0; i < items.length; i++) {
    const first = items[i];
    if (!isPhotoOnly(first)) {
      bundled.push(first);
      continue;
    }
    let last = first;
    const media = [...(first.media ?? [])];
    while (i + 1 < items.length && isPhotoOnly(items[i + 1]) && items[i + 1].sender === first.sender && sameDay(items[i + 1].time, first.time)) {
      i += 1;
      last = items[i];
      media.push(...(last.media ?? []));
    }
    bundled.push(last === first ? first : { ...first, media, time: last.time, lastId: last.id });
  }
  return bundled;
}

interface BuildRowsArgs {
  items: ChatMessage[];
  myAddress: string | null;
  address: string;
  /** Whole history loaded — the intro line sits above the first message. */
  complete: boolean;
  /** Messages newer than this id play the pop-in enter (-1 = none yet). */
  mountLastId: number;
}

/** Thread → flat virtual rows: intro line, day dividers, grouped bubbles. */
export function buildChatRows({ items, myAddress, address, complete, mountLastId }: BuildRowsArgs): ChatRow[] {
  const rows: ChatRow[] = [];
  if (complete) rows.push({ kind: "intro", key: "intro", address });
  const bundled = bundlePhotos(items);
  bundled.forEach((message, i) => {
    const prev: ChatMessage | undefined = bundled[i - 1];
    const next: ChatMessage | undefined = bundled[i + 1];
    if (!prev || !sameDay(prev.time, message.time)) rows.push({ kind: "divider", key: `d${message.id}`, time: message.time });
    rows.push({
      kind: "message",
      key: message.id,
      message,
      own: message.sender === myAddress,
      firstOfGroup: !prev || prev.sender !== message.sender || message.time - prev.time > GROUP_GAP_MS,
      showTime: !next || next.sender !== message.sender || next.time - message.time > GROUP_GAP_MS,
      animateIn: mountLastId !== -1 && (message.lastId ?? message.id) > mountLastId,
    });
  });
  return rows;
}
