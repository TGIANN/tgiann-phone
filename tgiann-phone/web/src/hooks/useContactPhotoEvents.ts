import { useNuiEvent } from "fivem-nui-react";
import { useAppDispatch } from "@/app/hooks";
import { profilePhotoChanged } from "@/store/contactsSlice";

/** Someone changed their photo or turned sharing off: contacts, chats and calls follow live. */
export function useContactPhotoEvents() {
  const dispatch = useAppDispatch();
  useNuiEvent<{ number?: string; email?: string; url?: string }>("contactAvatarChanged", (data) => {
    if (!data) return;
    dispatch(profilePhotoChanged({ number: data.number, email: data.email, url: data.url ?? "" }));
  });
}
