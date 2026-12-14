import type { RootState } from "@/app/store";
import { useDisplayName } from "@/hooks/useContactName";
import { kiwitterAddress, resolveKiwitterAddresses, useKiwitterAddressName } from "@/components/apps/kiwitter/useKiwitterAddressNames";

export type OtpSource = "messages" | "mail" | "kiwitter";

export interface OtpSourceInfo {
  /** App whose icon the suggestion chip shows. */
  appId: string;
  /** "From Messages" style lang key. */
  label: string;
  /** Messenger app id whose incoming messages feed this source. */
  chatApp?: string;
  /** Sender label for the chip; `sender` is what the feed stored (number, mail name, chat address). */
  useSenderName: (sender: string) => string;
  /** This phone's own addresses in the chat app: messages from them are never offered. */
  ownAddresses?: (state: RootState) => (string | null | undefined)[];
  /** Called once when a code arrives, e.g. to fetch the sender's name. */
  onReceive?: (sender: string) => void;
}

const usePlainName = (sender: string) => sender;

/** Where one-time codes can come from. A new chat-based app plugs in with one entry here. */
export const OTP_SOURCES: Record<OtpSource, OtpSourceInfo> = {
  messages: {
    appId: "messages",
    label: "UI_OTP_FROM_MESSAGES",
    chatApp: "sms",
    useSenderName: useDisplayName,
    ownAddresses: (s) => [s.chat.apps.sms?.myAddress, s.phone.phoneNumber],
  },
  mail: {
    appId: "mail",
    label: "UI_OTP_FROM_MAIL",
    useSenderName: usePlainName,
  },
  kiwitter: {
    appId: "kiwitter",
    label: "UI_OTP_FROM_KIWITTER",
    chatApp: "kiwitter",
    useSenderName: useKiwitterAddressName,
    ownAddresses: (s) => {
      const profileId = s.social.apps.kiwitter?.profile?.id;
      return [s.chat.apps.kiwitter?.myAddress, profileId ? kiwitterAddress(profileId) : null];
    },
    onReceive: (sender) => resolveKiwitterAddresses([sender]),
  },
};

/** The code source fed by a Messenger app, if any. */
export function otpSourceOfChat(app: string): OtpSource | null {
  const entry = (Object.entries(OTP_SOURCES) as [OtpSource, OtpSourceInfo][]).find(([, info]) => info.chatApp === app);
  return entry ? entry[0] : null;
}
