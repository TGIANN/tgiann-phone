import { useEffect } from "react";
import { useAppSelector } from "@/app/hooks";
import { requestProfilePhoto } from "@/lib/profilePhotos";
import { formatPhoneNumber } from "@/lib/format";
import type { RootState } from "@/app/store";

/** How a raw number is shown anywhere on the phone: the saved contact's name,
 *  a fixed line's label (police, ambulance...), else the formatted number. */
export function displayNameOf(s: RootState, number: string | null | undefined): string {
  if (!number) return "";
  const contact = s.contacts.contacts.find((c) => c.number === number);
  if (contact) return contact.name;
  const line = s.phone.fixedLines.find((l) => l.number === number);
  if (line) return line.label;
  return formatPhoneNumber(number);
}

/** Display name of a number (hook, re-renders when contacts change). */
export function useDisplayName(number: string | null | undefined): string {
  return useAppSelector((s) => displayNameOf(s, number));
}

/** True when the number resolves to a saved name (contact or fixed line), not just digits. */
export function useIsKnownNumber(number: string | null | undefined): boolean {
  return useAppSelector((s) => Boolean(number && (s.contacts.contacts.some((c) => c.number === number) || s.phone.fixedLines.some((l) => l.number === number))));
}

/** Kept for the chat adapter and older call sites. */
export const useContactName = useDisplayName;

/** Photo shown for a number: the contact's (custom, else their own), else the shared profile photo of a stranger. */
export function avatarOf(s: RootState, number: string | null | undefined): string | undefined {
  if (!number) return undefined;
  const contact = s.contacts.contacts.find((c) => c.number === number);
  if (contact?.avatarUrl) return contact.avatarUrl;
  return s.contacts.profilePhotos[number] || undefined;
}

/** Photo of a number (hook); unknown numbers ask the server once for their shared photo. */
export function useContactAvatar(number: string | null | undefined): string | undefined {
  const avatar = useAppSelector((s) => avatarOf(s, number));
  const known = useAppSelector((s) => !number || s.contacts.contacts.some((c) => c.number === number) || number in s.contacts.profilePhotos);
  useEffect(() => {
    if (number && !known) requestProfilePhoto(number);
  }, [number, known]);
  return avatar;
}

/** Shared profile photo of a number or an email address (Mail sender that is a phone account), ignoring contacts. */
export function useProfilePhoto(numberOrEmail: string | null | undefined): string | undefined {
  const key = numberOrEmail?.includes("@") ? numberOrEmail.toLowerCase() : (numberOrEmail ?? "");
  const avatar = useAppSelector((s) => (key ? s.contacts.profilePhotos[key] || undefined : undefined));
  const known = useAppSelector((s) => !key || key in s.contacts.profilePhotos);
  useEffect(() => {
    if (key && !known) requestProfilePhoto(key);
  }, [key, known]);
  return avatar;
}
