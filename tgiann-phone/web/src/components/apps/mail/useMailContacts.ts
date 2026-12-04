import { maskEmail, streamerHides } from "@/lib/streamer";
import { useAppSelector } from "@/app/hooks";
import type { PhoneContact } from "@/types/phone";

export interface MailPerson {
  name: string;
  address: string;
  avatarUrl?: string;
}

/** Contacts with an email, by lowercase address. */
export function useMailContacts(): Map<string, MailPerson> {
  const contacts = useAppSelector((s) => s.contacts.contacts);
  const map = new Map<string, MailPerson>();
  for (const c of contacts as PhoneContact[]) {
    const address = c.email?.trim().toLowerCase();
    if (address && !map.has(address)) map.set(address, { name: c.name, address, avatarUrl: c.avatarUrl });
  }
  return map;
}

/** Display name of an address: the contact name, else the server-given name, else the address. */
export function personName(people: Map<string, MailPerson>, address: string, fallback?: string): string {
  const shown = people.get(address.trim().toLowerCase())?.name || fallback;
  if (shown) return shown;
  return streamerHides("emails") ? maskEmail(address) : address;
}
