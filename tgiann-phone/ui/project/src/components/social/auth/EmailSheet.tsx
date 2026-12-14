import { useState } from "react";
import { useLang } from "@/hooks/useLang";
import Sheet from "@/components/Sheet";
import EmailSheetBody from "@/components/social/auth/EmailSheetBody";
import { authFlows } from "@/components/social/auth/authFlowStore";
import type { SocialAuthBrand } from "@/components/social/auth/authTypes";
import type { SocialEmailResponse } from "@/types/social";

interface EmailSheetProps {
  open: boolean;
  brand: SocialAuthBrand;
  /** Current address; null = the account has none yet. */
  current: string | null;
  onClose: () => void;
  /** Code checked: the saved address (and the profile when the server sends it). */
  onSaved: (res: SocialEmailResponse & { email: string }) => void;
}

/** Add or change the account e-mail: pick an address, then the code mailed to it. Closing drops a pending code; leaving for Mail keeps it. */
export default function EmailSheet({ open, brand, current, onClose, onSaved }: EmailSheetProps) {
  const lang = useLang();
  // A fresh form on every open; the closing sheet keeps its step while it slides out
  const [session, setSession] = useState({ open, version: 0, current });
  if (open !== session.open) setSession(open ? { open, version: session.version + 1, current } : { ...session, open });
  const close = () => {
    authFlows.set(brand.app, "email", null);
    onClose();
  };
  return (
    <Sheet open={open} onClose={close} theme={brand.app} title={lang(session.current ? "UI_SOCIAL_AUTH_CHANGE_EMAIL" : "UI_SOCIAL_AUTH_ADD_EMAIL")}>
      <EmailSheetBody key={session.version} brand={brand} current={session.current} active={open} onSaved={onSaved} />
    </Sheet>
  );
}
