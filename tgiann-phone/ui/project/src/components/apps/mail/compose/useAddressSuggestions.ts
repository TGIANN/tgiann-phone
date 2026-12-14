import { useAppSelector } from "@/app/hooks";
import { isAddress } from "@/components/apps/mail/mailFormat";
import { useMailContacts, type MailPerson } from "@/components/apps/mail/useMailContacts";

const MAX_SUGGESTIONS = 5;

/** Contacts with an email first, then addresses seen in the loaded folders, matching the typed text by name or address. */
export function useAddressSuggestions(typed: string): MailPerson[] {
  const people = useMailContacts();
  const lists = useAppSelector((s) => s.mail.lists);
  const q = typed.trim().toLowerCase();
  if (!q) return [];

  const pool = new Map<string, MailPerson>(people);
  for (const list of Object.values(lists)) {
    for (const m of list.items) {
      for (const [address, name] of [[m.sender, m.senderName], [m.to, ""]] as const) {
        const key = address.trim().toLowerCase();
        if (!pool.has(key) && isAddress(key)) pool.set(key, { address: key, name: name && name !== address ? name : key });
      }
    }
  }

  const out: MailPerson[] = [];
  for (const person of pool.values()) {
    if (person.address === q) continue;
    if (person.address.includes(q) || person.name.toLowerCase().includes(q)) out.push(person);
    if (out.length >= MAX_SUGGESTIONS) break;
  }
  return out;
}
