import type { RootState } from "@/app/store";
import { useAppSelector } from "@/app/hooks";
import { formatPhoneNumber } from "@/lib/format";

export interface PersonIdentity {
  name: string;
  avatarUrl?: string;
  /** Saved in the viewer's contacts. */
  known: boolean;
}

/** Contact first, then what the server knows about the account, then the formatted number. */
export function identityOf(s: RootState, number: string, serverName?: string, serverAvatar?: string): PersonIdentity {
  const contact = s.contacts.contacts.find((c) => c.number === number);
  if (contact) return { name: contact.name, avatarUrl: contact.avatarUrl || serverAvatar || undefined, known: true };
  return { name: serverName?.trim() || formatPhoneNumber(number), avatarUrl: serverAvatar || undefined, known: false };
}

export function usePersonIdentity(number: string, serverName?: string, serverAvatar?: string): PersonIdentity {
  const contact = useAppSelector((s) => s.contacts.contacts.find((c) => c.number === number));
  if (contact) return { name: contact.name, avatarUrl: contact.avatarUrl || serverAvatar || undefined, known: true };
  return { name: serverName?.trim() || formatPhoneNumber(number), avatarUrl: serverAvatar || undefined, known: false };
}
