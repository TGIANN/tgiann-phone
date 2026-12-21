import { Suspense, lazy, useEffect } from "react";
import { useNuiEvent } from "fivem-nui-react";
import { fetchNui } from "@/lib/nui";
import { useKeys } from "@/hooks/useKeys";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { setLang, setAvailableLanguages } from "@/store/langSlice";
import {
  openPhone,
  closePhone,
  setEmailDomain,
  setPhoneMeta,
  setPhoneNumber,
  setSimState,
  openApp,
  requestUnlock,
  setLostMode,
  setFlashlight,
} from "@/store/phoneSlice";
import { upsertContact } from "@/store/contactsSlice";
import {
  setTDropResult,
  type TDropResultStatus,
} from "@/store/tdropSlice";
import { upsertNote, type PhoneNote } from "@/store/notesSlice";
import { addGalleryItem, type GalleryItem } from "@/store/gallerySlice";
import { isNotifBlocked } from "@/lib/notifOptions";
import type { PhoneContact } from "@/types/phone";
import { addMessage, setPeerRead, updateMessage } from "@/store/chatSlice";
import { numberRenamed } from "@/store/numberRenamed";
import { activeChatKey, isChatClickData, isViewingChat } from "@/lib/chatApps";
import { playMessageReceived, playNotificationSound } from "@/lib/sound";
import {
  setCallMinimized,
  setCallState,
  setRecordingNotice,
  setTalking,
  showCameraNotice,
} from "@/store/activeCallSlice";
import { onVideoSignal, startVideo, syncPeers } from "@/lib/videoCall";
import { invalidateRecents } from "@/store/callsSlice";
import { setVoiceTalking } from "@/lib/voiceLevel";
import { onVoiceFileChunk } from "@/lib/voiceTransfer";
import { upsertMemo, type VoiceMemo } from "@/store/voiceSlice";
import type { PhoneCallView } from "@/types/phone";
import type { VideoSignal } from "@lib-shared/video/mesh";
import type { ChatMessage } from "@/types/phone";
import store from "@/app/store";
import { dispatchBatched, phoneStateActions } from "@/lib/phoneState";
import {
  addNotification,
  removeNotification,
  setNotifications,
  type PhoneNotification,
} from "@/store/notifSlice";
import type { LoadUiDataPayload, PhoneStatePayload } from "@/types/phone";
import { MOCK_LOAD_UI_DATA, MOCK_PHONE_STATE } from "@/dev/mockNui";
import Phone from "@/components/Phone";
import LookLayer from "@/components/LookLayer";
import PhoneMover from "@/components/PhoneMover";
import MediaFullscreen from "@/components/MediaFullscreen";
import EmojiPickerPanel from "@/components/emojiPanel/EmojiPickerPanel";
import RepaintSweeper from "@/components/RepaintSweeper";
import { callOngoing, putPhoneAway } from "@/lib/putPhoneAway";
import ShopPanel from "@/components/shop/ShopPanel";
import { openShop, closeShop } from "@/store/shopSlice";
import type { ShopData } from "@/types/shop";
import type { SimStatePayload } from "@/types/phone";
import { applyBankDelta } from "@/store/bankSlice";
import { applyBillingDelta, openInvoice } from "@/store/billingSlice";
import PosPanel from "@/components/pos/PosPanel";
import PaperPanel from "@/components/paper/PaperPanel";
import { setMoneyLocale } from "@/lib/money";
import type { BillingDelta } from "@/types/billing";
import type { BankDelta } from "@/types/bank";
import { applySocialDelta } from "@/store/socialSlice";
import type { SocialDelta } from "@/types/social";
import { applyCalendarDelta } from "@/store/calendarSlice";
import type { CalendarDelta } from "@/types/calendar";
import { normalizeCalendarEvent } from "@/components/apps/calendar/useCalendarData";
import { applyMailDelta } from "@/store/mailSlice";
import type { MailDelta } from "@/types/mail";
import { useHomeWidgetsFeed } from "@/components/home/widgets/useHomeWidgetsFeed";
import { useReadOnAppOpen } from "@/hooks/useReadOnAppOpen";
import { useLbCompatEvents } from "@/components/compat/useLbCompatEvents";
import { useBatteryEvents } from "@/lib/battery";
import { useSignalEvents } from "@/lib/signal";
import { useAppRegistryEvents } from "@/hooks/useAppRegistryEvents";
import { useSocialAuthEvents } from "@/components/social/auth/useSocialAuthEvents";
import { useOtpFeed } from "@/lib/otp/useOtpFeed";
import { useContactPhotoEvents } from "@/hooks/useContactPhotoEvents";
import { setAppConfig } from "@/store/appsSlice";
import { useClockEvents } from "@/components/apps/clock/useClockEvents";
import { setAppCall } from "@/store/appCallSlice";
import { toAppCallView, type AppCallInput } from "@/lib/appCall";
import { setPulsePetto, type PulsePetto } from "@/lib/pulsePetto";
import { setFrameOverride } from "@/lib/frameOverride";
import { onScreenEvents, onShareState, onShareView } from "@/lib/screenShare";
import NearbyScreens from "@/components/screenShare/NearbyScreens";
import LookTutorial from "@/components/LookTutorial";
import { setGlassConfig } from "@/components/glass/glassConfig";

// Test panel (config.devPanel): its own chunk, loaded only when it is on
const DevPanel = lazy(() => import("@/dev/DevPanel"));


export default function App() {
  const dispatch = useAppDispatch();
  const open = useAppSelector((s) => s.phone.open);
  const devPanel = useAppSelector((s) => s.phone.devPanel);
  const glassQuality = useAppSelector((s) => s.settings.glassQuality);
  useEffect(() => setGlassConfig({ quality: glassQuality }), [glassQuality]);
  useHomeWidgetsFeed();
  useReadOnAppOpen();
  useLbCompatEvents();
  useBatteryEvents();
  useSignalEvents();
  useAppRegistryEvents();
  useSocialAuthEvents();
  useOtpFeed();
  useContactPhotoEvents();
  useClockEvents();

  useNuiEvent<void>("open", () => {
    dispatch(openPhone());
    // Picking the phone up during a call brings the call screen back
    if (callOngoing(store.getState())) dispatch(setCallMinimized(false));
  });

  // Pocket peek: only the pulse strip shows, no focus. A call going on moves into the pulse.
  useNuiEvent<void>("peek", () => {
    dispatch(openPhone({ peek: true }));
    if (callOngoing(store.getState())) dispatch(setCallMinimized(true));
  });

  // A call of another resource's phone app (WhatsUp...): shown in the pulse like the phone's own calls
  useNuiEvent<AppCallInput | false>("appCall", (input) => {
    dispatch(
      setAppCall(
        input ? toAppCallView(input, store.getState().appCall.call) : null,
      ),
    );
  });

  // The Petto pet chosen for the pulse (tgiann-phone-apps) takes the pulse pet's place
  useNuiEvent<PulsePetto | false>("pulsePetto", (data) => setPulsePetto(data || null));

  // The case on the phone (tgiann-phone-accessories) paints the frame while it is on
  useNuiEvent<unknown>("frameOverride", (data) => setFrameOverride(data));

  useNuiEvent<void>("close", () => {
    dispatch(closePhone());
  });

  useNuiEvent<PhoneNotification>("addNotification", (data) => {
    if (!data?.app || !data.title) return;
    // Per-app notification permission and muted types (settings app)
    if (isNotifBlocked(store.getState(), data)) return;
    // Already reading that conversation: the message itself is enough
    if (
      isChatClickData(data.clickData) &&
      isViewingChat(
        store.getState(),
        data.clickData.app,
        data.clickData.conversationId,
      )
    )
      return;
    dispatch(addNotification(data));
    playNotificationSound(data);
  });

  useNuiEvent<PhoneNotification[]>("setNotifications", (data) => {
    dispatch(setNotifications(data));
  });

  useNuiEvent<number>("removeNotification", (id) => {
    if (typeof id !== "number") return;
    dispatch(removeNotification(id));
  });

  useNuiEvent<LoadUiDataPayload>(
    "loadUiData",
    (data) => {
      setMoneyLocale(data?.moneyLocale, data?.moneyCurrency, data?.moneyDecimals);
      if (data?.lang) {
        dispatch(
          setLang({ dict: data.lang, currentLang: data.currentLang ?? null }),
        );
      }
      if (data?.languages) dispatch(setAvailableLanguages(data.languages));
      if (data?.emailDomain) dispatch(setEmailDomain(data.emailDomain));
      if (data?.appConfig) dispatch(setAppConfig(data.appConfig));
      dispatch(
        setPhoneMeta({
          ringtones: data?.ringtones,
          textTones: data?.textTones,
          version: data?.version,
          simOperator: data?.simOperator,
          simEnabled: data?.simEnabled,
          avatarUrlBlacklist: data?.avatarUrlBlacklist,
          fixedLines: data?.fixedLines,
          lineInbox: data?.lineInbox,
          voiceMaxSeconds: data?.voiceMaxSeconds,
          videoCalls: data?.videoCalls,
          showPhoneNearby: data?.showPhoneNearby,
          locationSharing: data?.locationSharing,
          numberMinLength: data?.numberMinLength,
          callSounds: data?.callSounds,
          itemImageUrl: data?.itemImageUrl,
          unavailableApps: data?.unavailableApps,
          devPanel: data?.devPanel,
        }),
      );
    },
    { mockData: MOCK_LOAD_UI_DATA, mockDelay: 0 },
  );

  useNuiEvent<PhoneStatePayload>(
    "phoneState",
    (data) => {
      if (!data?.status) return;
      dispatchBatched(dispatch, phoneStateActions(data, store.getState()));
      if (data.status === "setup" || data.status === "locked") return;
      // A call may already be running (phone re-opened mid-call)
      fetchNui<PhoneCallView | false>("callCurrent", {}, { mockData: false })
        .then((view) => {
          if (view && view.id) dispatch(setCallState(view));
        })
        .catch(() => {});
    },
    { mockData: MOCK_PHONE_STATE, mockDelay: 50 },
  );

  useNuiEvent<{ lostMode: { message: string; number?: string } | null }>(
    "lostModeChanged",
    (data) => {
      const lost = data?.lostMode;
      dispatch(
        setLostMode(
          lost?.message
            ? { message: lost.message, number: lost.number || undefined }
            : null,
        ),
      );
    },
  );

  useNuiEvent<PhoneCallView>("callState", (view) => {
    if (!view?.id) return;
    const state = store.getState();
    const fresh = state.activeCall.call?.id !== view.id;
    dispatch(setCallState(view));
    // A ring while the phone is in use (unlocked, in the hand) or peeking from the pocket stays in the pulse
    if (
      fresh &&
      view.status === "ringing" &&
      view.direction === "incoming" &&
      (state.phone.peek ||
        (view.phoneWasOpen && state.phone.lockState === "unlocked"))
    ) {
      dispatch(setCallMinimized(true));
    }
    // Video: connect to whoever streams, and a video call turns our camera on as soon as it connects
    syncPeers(view);
    const wasActive = state.activeCall.call?.status === "active" && !fresh;
    if (
      view.status === "active" &&
      !wasActive &&
      view.video &&
      store.getState().phone.videoCalls.active
    ) {
      const joinedByInvite =
        !fresh && state.activeCall.call?.invite !== undefined;
      dispatch(setCallMinimized(false));
      void startVideo().then((on) => {
        if (on && joinedByInvite) dispatch(showCameraNotice(Date.now()));
      });
    }
    if (view.status === "ended") dispatch(invalidateRecents());
  });

  useNuiEvent<{ number: string; talking: boolean }>("callTalking", (data) => {
    if (data?.number)
      dispatch(
        setTalking({ number: data.number, talking: data.talking === true }),
      );
  });

  useNuiEvent<VideoSignal>("videoSignal", (signal) => {
    if (signal?.from && signal.type) void onVideoSignal(signal);
  });

  useNuiEvent<{ owner: number; seq: number; data: string; packed?: boolean }>("screenEvents", (data) => {
    if (data?.owner) onScreenEvents(data);
  });

  useNuiEvent<{ on: boolean; viewers?: number[] }>("screenShareState", (data) => {
    if (data) onShareState(data);
  });

  useNuiEvent<{ owner: number; on: boolean; name?: string }>("screenShareView", (data) => {
    if (data?.owner) onShareView(data);
  });

  useNuiEvent<boolean>("flashlight", (on) => {
    dispatch(setFlashlight(on === true));
  });

  useNuiEvent<string>("callRecordingNotice", (by) => {
    if (typeof by === "string") dispatch(setRecordingNotice(by));
  });

  // Voice Recorder: who-is-talking for the waveform
  useNuiEvent<boolean>("voiceLevel", (talking) => {
    setVoiceTalking(talking === true);
  });

  // A recording filed server-side (call recording) lands in the open Voice list
  useNuiEvent<VoiceMemo>("voiceMemoAdded", (memo) => {
    if (!memo?.id || !store.getState().voice.loaded) return;
    dispatch(upsertMemo(memo));
  });

  // A server-stored recording arriving for playback (see lib/voiceTransfer.ts)
  useNuiEvent<{ id: number; index: number; total: number; data: string }>(
    "voiceFileChunk",
    (chunk) => {
      if (chunk?.id) onVoiceFileChunk(chunk);
    },
  );

  // Live message from any Messenger instance (sms, whatsapp...)
  useNuiEvent<{ app: string; message: ChatMessage }>("chatMessage", (data) => {
    if (!data?.app || !data.message?.conversationId) return;
    const own =
      data.message.sender === store.getState().chat.apps[data.app]?.myAddress;
    dispatch(addMessage({ app: data.app, message: data.message, own }));
    if (
      !own &&
      isViewingChat(store.getState(), data.app, data.message.conversationId)
    )
      playMessageReceived(data.message.sender);
  });

  useNuiEvent<{ app: string; conversationId: number; readId: number }>(
    "chatRead",
    (data) => {
      if (!data?.app || typeof data.readId !== "number") return;
      dispatch(
        setPeerRead({
          app: data.app,
          conversationId: data.conversationId,
          readId: data.readId,
        }),
      );
    },
  );

  useNuiEvent<{ app: string; message: ChatMessage }>(
    "chatMessageUpdated",
    (data) => {
      if (!data?.app || !data.message?.id) return;
      dispatch(updateMessage({ app: data.app, message: data.message }));
    },
  );

  // Server keeps the conversation in front of the player so its messages skip the notification
  const chatKey = useAppSelector(activeChatKey);
  useEffect(() => {
    if (!chatKey) {
      fetchNui("chatActive", {}).catch(() => {});
      return;
    }
    const [app, conversationId] = chatKey.split(":");
    fetchNui("chatActive", {
      app,
      conversationId: Number(conversationId),
    }).catch(() => {});
  }, [chatKey]);

  // Sender-side outcome of an TDrop request
  useNuiEvent<{ requestId: number; status: TDropResultStatus }>(
    "tdropResult",
    (data) => {
      if (typeof data?.requestId !== "number" || !data.status) return;
      dispatch(setTDropResult(data));
    },
  );

  // A contact was saved server-side (TDrop accept) — sync the open contacts list
  useNuiEvent<PhoneContact>("contactUpserted", (contact) => {
    if (!contact?.id || !store.getState().contacts.loaded) return;
    dispatch(upsertContact(contact));
  });

  // A photo / video was saved server-side (TDrop accept) — sync the loaded gallery
  useNuiEvent<GalleryItem>("galleryAdded", (item) => {
    if (!item?.id || !store.getState().gallery.loaded) return;
    dispatch(addGalleryItem(item));
  });

  // A note was saved server-side (TDrop accept) — sync the open notes list
  useNuiEvent<PhoneNote>("noteUpserted", (note) => {
    if (!note?.id || !store.getState().notes.loaded) return;
    dispatch(upsertNote(note));
  });

  // The inserted SIM lost service (replaced at the store) while the phone is in use
  useNuiEvent<SimStatePayload>("simState", (sim) => {
    if (!sim?.number) return;
    dispatch(setSimState(sim));
  });

  // An admin gave the account a new number (SIM cards off): the own address changes in place, like other people's
  useNuiEvent<string>("phoneNumber", (number) => {
    if (typeof number !== "string" || number === "") return;
    const old = store.getState().phone.phoneNumber;
    dispatch(setPhoneNumber(number));
    if (old && old !== number) dispatch(numberRenamed({ old, new: number }));
  });

  // Someone this phone knows got a new number: contacts, calls, blocks, voicemails and Messages show the new one
  useNuiEvent<{ old: string; new: string }>("numberRenamed", (data) => {
    if (typeof data?.old !== "string" || typeof data?.new !== "string") return;
    dispatch(numberRenamed(data));
  });

  // SIM & phone store (NPC) — a game-wide panel, opens with the phone put away
  useNuiEvent<ShopData>("shopOpen", (data) => {
    if (!data?.ok) return;
    dispatch(openShop(data));
  });

  useNuiEvent<void>("shopClose", () => {
    dispatch(closeShop());
  });

  // Bank: live deltas from the tgiann-bank hooks (balance, history, requests, accounts, shared users)
  useNuiEvent<BankDelta>("bankDelta", (delta) => {
    if (!delta?.type || !store.getState().bank.loaded) return;
    dispatch(applyBankDelta(delta));
  });

  // Billing: invoice upserts and summary totals pushed by the server
  useNuiEvent<BillingDelta>("billingDelta", (delta) => {
    if (!delta?.type || !store.getState().billing.loaded) return;
    dispatch(applyBillingDelta(delta));
  });

  // Kiwitter: new posts, removals and own profile changes pushed by the server
  useNuiEvent<SocialDelta>("kiwitterDelta", (delta) => {
    if (!delta?.type || !store.getState().social.apps.kiwitter?.loaded) return;
    dispatch(applySocialDelta({ app: "kiwitter", delta }));
  });

  // Calendar: personal changes from another session and tgiann-event public events
  useNuiEvent<CalendarDelta>("calendarDelta", (delta) => {
    if (
      !delta?.type ||
      !store.getState().calendar.boot ||
      (delta.type === "upsert" && !delta.event?.key)
    )
      return;
    dispatch(
      applyCalendarDelta(
        delta.type === "upsert"
          ? { type: "upsert", event: normalizeCalendarEvent(delta.event) }
          : delta,
      ),
    );
  });

  // Mail: new mails, read state and deletions from the server (other sessions, scripts)
  useNuiEvent<MailDelta>("mailDelta", (delta) => {
    if (!delta?.type || !delta.address || !store.getState().mail.boot) return;
    if (
      delta.type === "new"
        ? !delta.mail || typeof delta.mail.id !== "number"
        : !Array.isArray(delta.ids)
    )
      return;
    dispatch(applyMailDelta(delta));
  });

  // Paper invoice used from the inventory: the phone opens on that invoice
  useNuiEvent<{ id: number }>("openBillingInvoice", (data) => {
    if (typeof data?.id !== "number") return;
    dispatch(openInvoice(data.id));
    dispatch(openApp("billing"));
    if (store.getState().phone.lockState !== "unlocked")
      dispatch(requestUnlock());
  });

  useNuiEvent<void>("clearUiStorage", () => {
    localStorage.clear();
  });

  useNuiEvent<LoadUiDataPayload>("changeLanguage", (data) => {
    if (data?.lang) {
      dispatch(
        setLang({ dict: data.lang, currentLang: data.currentLang ?? null }),
      );
    }
  });

  const posOpen = useAppSelector((st) => st.pos.open);
  const paperOpen = useAppSelector((st) => st.paper.open);
  useKeys(
    {
      keys: {
        // ESC always puts the phone away, it never navigates inside an app
        Escape: putPhoneAway,
      },
    },
    open && !posOpen && !paperOpen,
  );

  useEffect(() => {
    fetchNui("uiLoaded").catch(() => {});
  }, []);

  // Typing in any text field hands the keyboard to the page; otherwise the
  // player keeps walking with the phone open (Lua keeps game input alive)
  useEffect(() => {
    const isTextField = (el: EventTarget | null) => {
      const node = el as HTMLElement | null;
      if (!node || typeof node.tagName !== "string") return false;
      const tag = node.tagName.toLowerCase();
      return tag === "input" || tag === "textarea" || node.isContentEditable;
    };
    const onFocusIn = (e: FocusEvent) => {
      if (isTextField(e.target))
        fetchNui("inputFocus", { focused: true }).catch(() => {});
    };
    const onFocusOut = (e: FocusEvent) => {
      if (isTextField(e.target))
        fetchNui("inputFocus", { focused: false }).catch(() => {});
    };
    document.addEventListener("focusin", onFocusIn);
    document.addEventListener("focusout", onFocusOut);
    return () => {
      document.removeEventListener("focusin", onFocusIn);
      document.removeEventListener("focusout", onFocusOut);
    };
  }, []);

  return (
    <div
      className={
        import.meta.env.DEV
          ? "relative size-full bg-[#101014]"
          : "relative size-full"
      }
    >
      {(import.meta.env.DEV || (devPanel && open)) && (
        <Suspense fallback={null}>
          <DevPanel />
        </Suspense>
      )}
      <LookLayer />
      <LookTutorial />
      <Phone />
      <EmojiPickerPanel />
      <MediaFullscreen />
      <PhoneMover />
      <ShopPanel />
      <PosPanel />
      <PaperPanel />
      <NearbyScreens />
      <RepaintSweeper />
    </div>
  );
}
