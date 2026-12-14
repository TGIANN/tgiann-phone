import { useState } from "react";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { useLang } from "@/hooks/useLang";
import { closeChat } from "@/store/chatSlice";
import ChatView from "@/components/chat/ChatView";
import { useChatApp } from "@/components/chat/ChatContext";
import DmRequestBar from "@/components/social/DmRequestBar";
import NameBadge from "@/components/social/NameBadge";
import { kiwitterApi } from "@/components/apps/kiwitter/kiwitterApi";
import { kiwitterNav } from "@/components/apps/kiwitter/kiwitterNav";
import {
  kiwitterAddressId,
  useKiwitterAddressProfile,
} from "@/components/apps/kiwitter/useKiwitterAddressNames";
import { useKiwitterConversationsRefresh } from "@/components/apps/kiwitter/useKiwitterChatSync";
import KiwitterChatMenu from "@/components/apps/kiwitter/KiwitterChatMenu";

const KIWITTER = "kiwitter";

/** Kiwitter DM screen (Figma 811-9464): the kit chat view with the badge name + handle opening the profile,
 *  a "..." menu (report, block, profile) and the request bar for requests. */
export default function KiwitterChatView() {
  const dispatch = useAppDispatch();
  const lang = useLang();
  const refresh = useKiwitterConversationsRefresh();
  const {
    activeConversationId,
    draftAddress,
    conversations,
    messages,
    myAddress,
  } = useChatApp();
  const conversation = conversations.find((c) => c.id === activeConversationId);
  const address = conversation?.address ?? draftAddress ?? "";
  const profile = useKiwitterAddressProfile(address);
  const blocked = useAppSelector((s) => {
    const id = kiwitterAddressId(address);
    return (
      id !== null &&
      s.social.apps.kiwitter?.profiles[id]?.viewer?.blocked === true
    );
  });
  const [busy, setBusy] = useState(false);

  const close = () => dispatch(closeChat({ app: KIWITTER }));
  const thread =
    activeConversationId === null
      ? []
      : (messages[activeConversationId]?.items ?? []);
  const lastTheirs = [...thread]
    .reverse()
    .find((m) => m.sender !== myAddress && !m.deleted);

  const answer = (action: "accept" | "decline") => {
    if (!conversation || busy) return;
    setBusy(true);
    kiwitterApi
      .dmRequest(conversation.id, action)
      .then((res) => {
        if (!res?.ok) return;
        if (action === "decline") close();
        void refresh();
      })
      .catch(() => {})
      .finally(() => setBusy(false));
  };

  const block = () =>
    profile &&
    kiwitterNav.setBlock({
      profile,
      on: !blocked,
      onDone: blocked ? undefined : close,
    });

  const report = () =>
    profile &&
    lastTheirs &&
    kiwitterNav.setReport({
      kind: "message",
      id: lastTheirs.id,
      label: profile.displayName,
      sub: `@${profile.handle}`,
      avatar: profile.avatarUrl,
    });

  const openProfile = () =>
    profile && kiwitterNav.push({ kind: "profile", ref: profile.id });
  const headerTitle =
    profile && profile.handle !== ""
      ? {
          name: <NameBadge profile={profile} size={15} />,
          onPress: openProfile,
          label: lang("UI_SOCIAL_VIEW_PROFILE"),
        }
      : undefined;

  const headerActions = profile && (
    <KiwitterChatMenu
      blocked={blocked}
      canReport={lastTheirs !== undefined}
      onReport={report}
      onBlock={block}
      onProfile={openProfile}
    />
  );

  return (
    <ChatView
      headerActions={headerActions || undefined}
      headerTitle={headerTitle}
      banner={
        conversation?.request ? (
          <DmRequestBar
            busy={busy}
            onAccept={() => answer("accept")}
            onDecline={() => answer("decline")}
            onBlock={block}
          />
        ) : undefined
      }
    />
  );
}
