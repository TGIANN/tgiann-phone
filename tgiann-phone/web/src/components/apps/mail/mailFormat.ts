const pad = (n: number) => String(n).padStart(2, "0");

const sameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString();

/** List time Mail: today "14:05", yesterday the label, this week the weekday, older "12.08.26". */
export function formatMailListTime(time: number, yesterday: string, locale?: string): string {
  const d = new Date(time);
  const now = new Date();
  if (sameDay(d, now)) return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
  const y = new Date(now);
  y.setDate(now.getDate() - 1);
  if (sameDay(d, y)) return yesterday;
  if (now.getTime() - time < 6 * 86_400_000) return d.toLocaleDateString(locale, { weekday: "long" });
  return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${pad(d.getFullYear() % 100)}`;
}

/** Message header time: "12.08.2026, 14:05". */
export function formatMailDate(time: number): string {
  const d = new Date(time);
  return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()}, ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export const EMAIL_RE = /^[a-z0-9._-]+@[a-z0-9.-]+\.[a-z]{2,}$/i;
export const LOCAL_PART_RE = /^[a-z0-9._-]{3,30}$/;

/** Real mailbox senders can be replied to; script senders are plain names. */
export const isAddress = (value: string) => EMAIL_RE.test(value.trim());

/** Keeps a subject prefix single: "Re: Re: x" never happens. */
export function prefixed(prefix: string, subject: string): string {
  const clean = subject.trim();
  return clean.toLowerCase().startsWith(prefix.toLowerCase()) ? clean : `${prefix} ${clean}`.trim();
}

/** Quoted original under a reply: header line, then every line behind "> ". */
export function quoteBody(header: string, message: string): string {
  return `\n\n${header}\n${message
    .split("\n")
    .map((line) => `> ${line}`)
    .join("\n")}`;
}
