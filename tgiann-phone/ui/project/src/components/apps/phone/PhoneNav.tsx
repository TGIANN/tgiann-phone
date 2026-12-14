import type { ReactNode } from "react";
import { useAppSelector } from "@/app/hooks";
import { useSettingsTheme } from "@/components/apps/settings/theme";
import NavStack, { type NavScreen } from "@/components/nav/NavStack";
import ContactDetail from "@/components/apps/phone/ContactDetail";
import CallDetail from "@/components/apps/phone/CallDetail";
import ContactEditor from "@/components/apps/phone/ContactEditor";

/** Navigation shared by the Phone and Contacts apps: contact / call detail pushes and the contact editor modal over `children`. */
export default function PhoneNav({ children }: { children: ReactNode }) {
  const t = useSettingsTheme();
  const editorOpen = useAppSelector((s) => s.contacts.editorOpen);
  const contact = useAppSelector((s) => s.contacts.contacts.find((c) => c.id === s.contacts.detailId));
  const callDetailNumber = useAppSelector((s) => s.calls.detailNumber);

  const screens: NavScreen[] = [];
  if (contact) screens.push({ key: "contactdetail", node: <ContactDetail contact={contact} /> });
  if (callDetailNumber !== null) screens.push({ key: "calldetail", node: <CallDetail number={callDetailNumber} /> });

  return (
    <div className="absolute inset-0 overflow-hidden" style={{ background: t.bg }}>
      <NavStack screens={screens} modal={editorOpen !== null ? <ContactEditor /> : null} modalKey="contacteditor" modalBg={t.bg}>
        {children}
      </NavStack>
    </div>
  );
}
