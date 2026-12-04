import { useAppSelector } from "@/app/hooks";
import { fetchNui } from "@/lib/nui";
import { useRequestTDrop } from "@/hooks/useRequestTDrop";

interface Here {
  x: number;
  y: number;
  street?: string;
  zone?: string;
}

/** TGI Panel TDrop shortcuts: own number and current spot. Both close the panel and open the share sheet. */
export function useCcShares(close: () => void) {
  const phoneNumber = useAppSelector((s) => s.phone.phoneNumber);
  const email = useAppSelector((s) => s.phone.accountEmail);
  const profileName = useAppSelector((s) => s.settings.profileName);
  const requestTDrop = useRequestTDrop();
  const locationSharing = useAppSelector((s) => s.phone.locationSharing);

  const myName = profileName || (email ? email.split("@")[0] : (phoneNumber ?? ""));

  const shareNumber = () => {
    if (!phoneNumber) return;
    close();
    requestTDrop({ kind: "number", number: phoneNumber, name: myName });
  };

  const shareLocation = async () => {
    close();
    const here = await fetchNui<Here>("mapsHere", {}, { mockData: { x: 215, y: -810, street: "Alta St", zone: "Pillbox Hill" } }).catch(() => null);
    if (here) requestTDrop({ kind: "location", x: here.x, y: here.y, label: [here.street, here.zone].filter(Boolean).join(", ") });
  };

  return { phoneNumber, myName, canShareLocation: locationSharing, shareNumber, shareLocation };
}
