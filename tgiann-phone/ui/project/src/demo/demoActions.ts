import type { IconDefinition } from "@fortawesome/fontawesome-svg-core";
import {
  faBell,
  faBox,
  faCashRegister,
  faCircleHalfStroke,
  faFileInvoiceDollar,
  faHourglassHalf,
  faKey,
  faLock,
  faMapLocationDot,
  faMicrophone,
  faMobileScreen,
  faPaw,
  faPhoneVolume,
  faShieldHalved,
  faShop,
  faTabletScreenButton,
  faUserShield,
  faVideo,
} from "@fortawesome/free-solid-svg-icons";
import store from "@/app/store";
import { lockPhone, openPhone, setDeviceLocked, setLockedHasSim, setLostMode, showPinScreen } from "@/store/phoneSlice";
import { foldPhone } from "@/store/foldActions";
import { setTheme } from "@/store/settingsSlice";
import { openShop } from "@/store/shopSlice";
import { openPaper } from "@/store/paperSlice";
import { openPos, setPosResult } from "@/store/posSlice";
import { MOCK_BILLING_DATA, MOCK_POS_SENDERS, MOCK_SHOP_DATA } from "@/dev/mockNui";
import { SETUP_DEV_ACTIONS } from "@/dev/setupDevActions";
import { PULSE_DEV_ACTIONS } from "@/dev/pulseDevActions";
import { NOTIF_DEV_ACTIONS } from "@/dev/notifDevActions";
import { OTP_DEV_ACTIONS } from "@/dev/otpDevActions";
import { openDemoAdmin } from "@/demo/demoAdmin";
import { setPulsePetto, type PulsePetto } from "@/lib/pulsePetto";

/** Petto's pet the way tgiann-phone-apps hands it to the pulse (SetPulsePetto). */
const DEMO_PETTO: PulsePetto = { name: "Mochi", genome: "p1|bunny|ffd1dc|ffb3c6|belly|sparkle|none|4021", stage: "child", form: "plain", accessories: ["bow"], moods: ["happy"], walking: false, steps: 0 };
let pettoStep = 0;

export interface DemoAction {
  id: string;
  icon: IconDefinition;
  title: string;
  text: string;
  run: () => void;
}

export interface DemoActionGroup {
  title: string;
  actions: DemoAction[];
}

type DevAction = { label: string; run: (dispatch: typeof store.dispatch, state: ReturnType<typeof store.getState>) => void };

/** Runs one of the dev panel's scenarios by its label. */
function dev(list: DevAction[], label: string) {
  return () => list.find((a) => a.label === label)?.run(store.dispatch, store.getState());
}

/** Most scenarios show on the phone: bring it up first. */
function onPhone(fn: () => void) {
  return () => {
    if (!store.getState().phone.open) store.dispatch(openPhone());
    fn();
  };
}

const POS_PAID_MS = 2500;
let posTimer = 0;

// Nobody stands at the terminal in the browser: the charge is paid a moment after it is sent
store.subscribe(() => {
  const { pos } = store.getState();
  if (pos.stage !== "waiting" || pos.requestId === null || posTimer) return;
  const requestId = pos.requestId;
  posTimer = window.setTimeout(() => {
    posTimer = 0;
    if (store.getState().pos.requestId === requestId) store.dispatch(setPosResult({ requestId, status: "paid" }));
  }, POS_PAID_MS);
});

export const DEMO_ACTION_GROUPS: DemoActionGroup[] = [
  {
    title: "Screens",
    actions: [
      {
        id: "fold",
        icon: faTabletScreenButton,
        title: "Fold or unfold (F7)",
        text: "Opens like a book: full screen apps, side by side or stacked windows",
        run: onPhone(() => store.dispatch(foldPhone())),
      },
      {
        id: "admin",
        icon: faUserShield,
        title: "Admin panel",
        text: "Change phone settings live in game, review reports, manage businesses",
        run: openDemoAdmin,
      },
      {
        id: "setup",
        icon: faMobileScreen,
        title: "New phone setup",
        text: "The first start of a phone: language, SIM, TGI Face, passcode",
        run: onPhone(dev(SETUP_DEV_ACTIONS, "Setup: SIM on")),
      },
      {
        id: "shop",
        icon: faShop,
        title: "Phone store",
        text: "Buy phones, SIM cards and accessories at the counter",
        run: () => {
          if (MOCK_SHOP_DATA) store.dispatch(openShop(MOCK_SHOP_DATA));
        },
      },
      {
        id: "pos",
        icon: faCashRegister,
        title: "Card terminal",
        text: "Businesses charge nearby players from a POS device",
        run: () => store.dispatch(openPos({ senders: MOCK_POS_SENDERS, timeout: 30 })),
      },
      {
        id: "paper",
        icon: faFileInvoiceDollar,
        title: "Paper invoice",
        text: "A printed bill with installments and a signature",
        run: () => {
          const invoices = MOCK_BILLING_DATA?.received?.invoices ?? [];
          const invoice = invoices.find((inv) => (inv.installments?.length ?? 0) > 1 && inv.signature) ?? invoices[0];
          if (invoice) store.dispatch(openPaper({ invoice, mine: true }));
        },
      },
    ],
  },
  {
    title: "Calls and alerts",
    actions: [
      { id: "call", icon: faPhoneVolume, title: "Incoming call", text: "Someone rings you", run: onPhone(dev(PULSE_DEV_ACTIONS, "Pulse: incoming call")) },
      { id: "video", icon: faVideo, title: "Incoming video call", text: "A group video call invite", run: onPhone(dev(PULSE_DEV_ACTIONS, "Call: video invite (incoming)")) },
      { id: "notif", icon: faBell, title: "Notification", text: "A new message drops in", run: onPhone(dev(NOTIF_DEV_ACTIONS, "Add avatar notif")) },
      { id: "tdrop", icon: faBox, title: "TDrop request", text: "A nearby player shares a contact", run: onPhone(dev(NOTIF_DEV_ACTIONS, "Add TDrop request")) },
      { id: "otp", icon: faKey, title: "Code AutoFill", text: "A login code arrives by SMS", run: onPhone(dev(OTP_DEV_ACTIONS, "OTP: SMS with code")) },
      { id: "timer", icon: faHourglassHalf, title: "Timer on TGI Pulse", text: "A running timer in the TGI Pulse", run: onPhone(dev(PULSE_DEV_ACTIONS, "Pulse: running timer")) },
      { id: "memo", icon: faMicrophone, title: "Voice memo", text: "Recording shows in the TGI Pulse", run: onPhone(dev(PULSE_DEV_ACTIONS, "Pulse: voice memo")) },
      {
        id: "petto",
        icon: faPaw,
        title: "Petto on TGI Pulse",
        text: "Your Petto pet lives in the TGI Pulse, then goes for a walk (tap again)",
        run: onPhone(() => {
          pettoStep = (pettoStep + 1) % 3;
          setPulsePetto(pettoStep === 0 ? null : { ...DEMO_PETTO, walking: pettoStep === 2, steps: pettoStep === 2 ? 1240 : 0 });
        }),
      },
    ],
  },
  {
    title: "Lock and security",
    actions: [
      {
        id: "pin",
        icon: faLock,
        title: "Passcode",
        text: "Lock the phone and ask for the passcode (1234)",
        run: onPhone(() => {
          store.dispatch(lockPhone());
          store.dispatch(showPinScreen());
        }),
      },
      {
        id: "lost",
        icon: faMapLocationDot,
        title: "Lost Mode",
        text: "The owner marked the phone as lost from Find",
        run: onPhone(() => {
          const lost = store.getState().phone.lostMode;
          store.dispatch(setLostMode(lost ? null : { message: "This phone has been lost. Please call me, reward offered.", number: "5551230142" }));
          if (!lost) store.dispatch(lockPhone());
        }),
      },
      {
        id: "locked",
        icon: faShieldHalved,
        title: "Locked to its owner",
        text: "A stolen phone stays locked to the owner's account (password 123456)",
        run: onPhone(() => {
          if (store.getState().phone.deviceLockedBy) return void store.dispatch(setDeviceLocked(null));
          store.dispatch(setLockedHasSim(true));
          store.dispatch(setDeviceLocked("nova.reed@loco.mail"));
        }),
      },
      {
        id: "theme",
        icon: faCircleHalfStroke,
        title: "Light / dark",
        text: "Switch the whole phone's look",
        run: onPhone(() => store.dispatch(setTheme(store.getState().settings.theme === "dark" ? "light" : "dark"))),
      },
    ],
  },
];
