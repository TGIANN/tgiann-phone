import PhoneNav from "@/components/apps/phone/PhoneNav";
import ContactsView from "@/components/apps/phone/ContactsView";

/** Contacts app (its own window): the contact list with its detail and editor, no call tabs. */
export default function ContactsApp() {
  return (
    <PhoneNav>
      <ContactsView tabBar={false} />
    </PhoneNav>
  );
}
