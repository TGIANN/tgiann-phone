import type { AppDispatch } from "@/app/store";
import { applySocialDelta, setSocialData, setSocialPlans } from "@/store/socialSlice";
import { addMessage, setConversations } from "@/store/chatSlice";
import { MOCK_KIWITTER_LIMITS, mockKiwitterData, mockKiwitterFeedHintId, mockKiwitterIncomingNotif, mockKiwitterIncomingPost, mockKiwitterToggleBan, mockKiwitterToggleGrant, mockKiwitterTogglePlanOffers } from "@/dev/mockKiwitter";
import { mock, mockLogins } from "@/dev/mockKiwitterStore";
import { MOCK_KIWITTER_OWN_ADDRESS, mockKiwitterIncomingMessage, mockKiwitterIncomingRequest } from "@/dev/mockKiwitterChat";
import { MOCK_KIWITTER_AUTH, mockKiwitterLastCode, mockKiwitterLastReset } from "@/dev/mockKiwitterAuth";
import { addNotification } from "@/store/notifSlice";
import { openSocialReset } from "@/components/social/auth/useSocialAuthEvents";

/** Dev panel buttons that fake Kiwitter server pushes; each one also updates the mock backend so refetches agree. */
export const KIWITTER_DEV_ACTIONS: { label: string; run: (dispatch: AppDispatch) => void }[] = [
  {
    label: "Kiwitter: no profile",
    run: (dispatch) => dispatch(setSocialData({ app: "kiwitter", profile: null, signedOut: true, canCreate: true, profileLimit: mockLogins.limit, accounts: [], limits: MOCK_KIWITTER_LIMITS, feed: { items: [], hasMore: false } })),
  },
  {
    label: "Kiwitter: signed out (owns one)",
    run: (dispatch) => {
      mock.signedOut = true;
      dispatch(setSocialData({ app: "kiwitter", ...mockKiwitterData() }));
    },
  },
  {
    label: "Kiwitter: account limit on/off",
    run: (dispatch) => {
      mockLogins.limit = mockLogins.limit > mockLogins.owned.size ? mockLogins.owned.size : 3;
      dispatch(setSocialData({ app: "kiwitter", ...mockKiwitterData() }));
    },
  },
  {
    label: "Kiwitter: password changed elsewhere",
    run: (dispatch) => {
      mock.signedOut = true;
      dispatch(applySocialDelta({ app: "kiwitter", delta: { type: "signedOut", reason: "password" } }));
    },
  },
  {
    label: "Kiwitter: last mailed code",
    run: (dispatch) => dispatch(addNotification({ app: "mail", title: "Kiwitter", message: mockKiwitterLastCode.code ? `${mockKiwitterLastCode.code} to ${mockKiwitterLastCode.address}` : "No code mailed yet" })),
  },
  {
    label: "Kiwitter: reset mail button",
    run: () => {
      if (!mockKiwitterLastReset.code) MOCK_KIWITTER_AUTH?.resetStart("juno_vale");
      openSocialReset({ app: "kiwitter", login: mockKiwitterLastReset.login, code: mockKiwitterLastReset.code });
    },
  },
  {
    label: "Kiwitter: feed hint",
    run: (dispatch) => dispatch(applySocialDelta({ app: "kiwitter", delta: { type: "feedHint", id: mockKiwitterFeedHintId() } })),
  },
  {
    label: "Kiwitter: incoming post",
    run: (dispatch) => dispatch(applySocialDelta({ app: "kiwitter", delta: { type: "post", post: mockKiwitterIncomingPost() } })),
  },
  {
    label: "Kiwitter: notif",
    run: (dispatch) => {
      const { item, unread } = mockKiwitterIncomingNotif();
      dispatch(applySocialDelta({ app: "kiwitter", delta: { type: "notif", item, unread } }));
    },
  },
  {
    label: "Kiwitter: plans off/on",
    run: (dispatch) => dispatch(setSocialPlans({ app: "kiwitter", plans: mockKiwitterTogglePlanOffers() })),
  },
  {
    label: "Kiwitter: grant premium",
    run: (dispatch) => {
      const profile = mockKiwitterToggleGrant();
      if (profile) dispatch(applySocialDelta({ app: "kiwitter", delta: { type: "profile", profile } }));
    },
  },
  {
    label: "Kiwitter: ban / unban",
    run: (dispatch) => {
      const ban = mockKiwitterToggleBan();
      dispatch(applySocialDelta({ app: "kiwitter", delta: ban ? { type: "banned", ban } : { type: "unbanned" } }));
    },
  },
  {
    label: "Kiwitter: dm request",
    run: (dispatch) => {
      const { conversations } = mockKiwitterIncomingRequest();
      dispatch(setConversations({ app: "kiwitter", address: MOCK_KIWITTER_OWN_ADDRESS, conversations, hasMore: false }));
    },
  },
  {
    label: "Kiwitter: dm message",
    run: (dispatch) => {
      const message = mockKiwitterIncomingMessage();
      if (message) dispatch(addMessage({ app: "kiwitter", message, own: false }));
    },
  },
];
