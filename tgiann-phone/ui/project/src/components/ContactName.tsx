import { useDisplayName } from "@/hooks/useContactName";

interface ContactNameProps {
  /** Raw phone number; a saved contact or fixed line shows its name instead. */
  number: string | null | undefined;
  /** Shown when there is no number at all (e.g. the notification's own title). */
  fallback?: string;
}

/** The one way a number is rendered as text on the phone. */
export default function ContactName({ number, fallback = "" }: ContactNameProps) {
  const name = useDisplayName(number);
  return <>{name || fallback}</>;
}
