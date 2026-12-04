import { useAppDispatch } from "@/app/hooks";
import store from "@/app/store";
import useLocalStorageState from "use-local-storage-state";
import { ChevronDown, Minus } from "lucide-react";
import { openPhone, closePhone, lockPhone, pinSuccess, showPinScreen } from "@/store/phoneSlice";
import { ICON_STYLES, setIconAppearance, setLockWallpaper, setMotionLevel, setTheme } from "@/store/settingsSlice";
import { startSetup } from "@/store/setupSlice";
import { openShop, closeShop } from "@/store/shopSlice";
import { MOCK_BILLING_DATA, MOCK_POS_SENDERS, MOCK_SHOP_DATA } from "@/dev/mockNui";
import { closePaper, openPaper } from "@/store/paperSlice";
import { closePos, openPos, setPosResult } from "@/store/posSlice";
import { setSimState } from "@/store/phoneSlice";
import { KIWITTER_DEV_ACTIONS } from "@/dev/kiwitterDevActions";
import { HOME_WIDGET_DEV_ACTIONS } from "@/dev/homeWidgetsDev";
import { NOTIF_DEV_ACTIONS } from "@/dev/notifDevActions";
import { PULSE_DEV_ACTIONS } from "@/dev/pulseDevActions";
import { DEVICE_LOCK_DEV_ACTIONS } from "@/dev/deviceLockDevActions";
import { SETUP_DEV_ACTIONS } from "@/dev/setupDevActions";
import { CALENDAR_DEV_ACTIONS } from "@/dev/calendarDevActions";
import { MAIL_DEV_ACTIONS } from "@/dev/mailDevActions";
import { OTP_DEV_ACTIONS } from "@/dev/otpDevActions";
import { APPS_DEV_ACTIONS } from "@/dev/appsDevActions";
import { CUSTOM_APP_DEV_ACTIONS } from "@/dev/customAppDevActions";
import { MAPS_FIND_DEV_ACTIONS } from "@/dev/mapsFindDevActions";
import { GARAGE_DEV_ACTIONS } from "@/dev/garageDevActions";
import type { AppDispatch, RootState } from "@/app/store";


interface DevAction {
  label: string;
  run: (dispatch: AppDispatch, state: RootState) => void;
}

interface DevSection {
  title: string;
  actions: DevAction[];
}

/** Add new debug buttons here (notifications, pin screen, incoming call...). */
const SECTIONS: DevSection[] = [
  {
    title: "Phone",
    actions: [
      {
        label: "Toggle open",
        run: (dispatch, state) => dispatch(state.phone.open ? closePhone() : openPhone()),
      },
      { label: "Lock", run: (dispatch) => dispatch(lockPhone()) },
      { label: "Unlock", run: (dispatch) => dispatch(pinSuccess()) },
      { label: "Show pin screen", run: (dispatch) => dispatch(showPinScreen()) },
      { label: "Start setup", run: (dispatch) => dispatch(startSetup()) },
      {
        label: "Toggle SIM disabled",
        run: (dispatch, state) =>
          dispatch(state.phone.sim?.disabled ? setSimState({ number: "5551230142", disabled: false }) : setSimState({ number: "5551230142", disabled: true })),
      },
    ],
  },
  {
    title: "Panels",
    actions: [
      {
        label: "Toggle store",
        run: (dispatch, state) => {
          if (state.shop.open) dispatch(closeShop());
          else if (MOCK_SHOP_DATA) dispatch(openShop(MOCK_SHOP_DATA));
        },
      },
      {
        label: "Toggle POS panel",
        run: (dispatch, state) => dispatch(state.pos.open ? closePos() : openPos({ senders: MOCK_POS_SENDERS, timeout: 30 })),
      },
      {
        label: "Toggle paper invoice",
        run: (dispatch, state) => {
          if (state.paper.open) return void dispatch(closePaper());
          const invoices = MOCK_BILLING_DATA?.received?.invoices ?? [];
          const invoice = invoices.find((inv) => (inv.installments?.length ?? 0) > 1 && inv.signature) ?? invoices[0];
          if (invoice) dispatch(openPaper({ invoice, mine: true }));
        },
      },
      {
        label: "POS result: paid",
        run: (dispatch, state) => dispatch(setPosResult({ requestId: state.pos.requestId ?? 0, status: "paid" })),
      },
      {
        label: "POS result: declined",
        run: (dispatch, state) => dispatch(setPosResult({ requestId: state.pos.requestId ?? 0, status: "declined" })),
      },
      {
        label: "Store notif",
        run: () => window.postMessage({ action: "shopNotif", data: { text: "Purchase completed, 2 item(s) added to your inventory", type: "success" } }, "*"),
      },
    ],
  },
  { title: "Kiwitter", actions: KIWITTER_DEV_ACTIONS },
  { title: "Widgets, calendar & mail", actions: [...HOME_WIDGET_DEV_ACTIONS, ...CALENDAR_DEV_ACTIONS, ...MAIL_DEV_ACTIONS] },
  {
    title: "Appearance",
    actions: [
      {
        label: "Toggle theme",
        run: (dispatch, state) =>
          dispatch(setTheme(state.settings.theme === "dark" ? "light" : "dark")),
      },
      { label: "Wallpaper: default", run: (dispatch) => dispatch(setLockWallpaper({ id: "dunes" })) },
      { label: "Wallpaper: test light", run: (dispatch) => dispatch(setLockWallpaper({ id: "test_light" })) },
      { label: "Wallpaper: test dark", run: (dispatch) => dispatch(setLockWallpaper({ id: "test_dark" })) },
      {
        label: "Icons: cycle style",
        run: (dispatch, { settings: s }) => {
          const looks = ICON_STYLES.flatMap((style) => (style === "clear" || style === "tinted" ? [`${style}:light`, `${style}:dark`] : [`${style}:light`]));
          const [iconStyle, iconVariant] = looks[(looks.indexOf(`${s.iconStyle}:${s.iconStyle === "clear" || s.iconStyle === "tinted" ? s.iconVariant : "light"}`) + 1) % looks.length].split(":") as [typeof s.iconStyle, typeof s.iconVariant];
          dispatch(setIconAppearance({ iconStyle, iconVariant }));
        },
      },
    ],
  },
  { title: "Notifications", actions: NOTIF_DEV_ACTIONS },
  { title: "Code AutoFill", actions: OTP_DEV_ACTIONS },
  { title: "Pulse", actions: PULSE_DEV_ACTIONS },
  { title: "Device lock", actions: DEVICE_LOCK_DEV_ACTIONS },
  { title: "Setup", actions: SETUP_DEV_ACTIONS },
  { title: "Apps", actions: APPS_DEV_ACTIONS },
  { title: "Custom apps", actions: CUSTOM_APP_DEV_ACTIONS },
  { title: "Maps Find", actions: MAPS_FIND_DEV_ACTIONS },
  { title: "Garage", actions: GARAGE_DEV_ACTIONS },
  {
    title: "Motion",
    actions: [
      { label: "Motion: full", run: (dispatch) => dispatch(setMotionLevel("full")) },
      { label: "Motion: reduced", run: (dispatch) => dispatch(setMotionLevel("reduced")) },
      { label: "Motion: off", run: (dispatch) => dispatch(setMotionLevel("off")) },
    ],
  },
];
export default function DevPanel() {
  const dispatch = useAppDispatch();
  const [minimized, setMinimized] = useLocalStorageState("tgiann-phone.devPanel.minimized", { defaultValue: false });
  const [closed, setClosed] = useLocalStorageState<string[]>("tgiann-phone.devPanel.closed", { defaultValue: [] });
  const allClosed = closed.length === SECTIONS.length;
  const toggleSection = (title: string) => setClosed((prev) => (prev.includes(title) ? prev.filter((t) => t !== title) : [...prev, title]));

  if (minimized) {
    return (
      <button
        type="button"
        onClick={() => setMinimized(false)}
        className="pointer-events-auto absolute left-[2vh] top-[2vh] z-[100] flex items-center gap-[0.6vh] rounded-lg border border-white/10 bg-[#161616] px-[1.2vh] py-[0.8vh] text-[1.2vh] font-semibold uppercase tracking-wider text-white/60 hover:bg-[#1f1f1f] hover:text-white"
      >
        Dev Panel
        <ChevronDown className="size-[1.4vh]" />
      </button>
    );
  }

  return (
    <div className="pointer-events-auto absolute left-[2vh] top-[2vh] z-[100] flex max-h-[96vh] w-[84vh] flex-col rounded-lg border border-white/10 bg-[#161616]">
      <div className="flex shrink-0 items-center gap-[0.8vh] border-b border-white/10 px-[1.2vh] py-[0.9vh]">
        <p className="flex-1 text-[1.3vh] font-semibold uppercase tracking-wider text-white/40">Dev Panel</p>
        <button
          type="button"
          onClick={() => setClosed(allClosed ? [] : SECTIONS.map((section) => section.title))}
          className="rounded-md px-[0.8vh] py-[0.4vh] text-[1.15vh] text-white/60 hover:bg-white/10 hover:text-white"
        >
          {allClosed ? "Expand all" : "Collapse all"}
        </button>
        <button
          type="button"
          aria-label="Minimize"
          onClick={() => setMinimized(true)}
          className="grid size-[2.4vh] place-items-center rounded-md text-white/60 hover:bg-white/10 hover:text-white"
        >
          <Minus className="size-[1.4vh]" />
        </button>
      </div>
      <div className="min-h-0 overflow-y-auto p-[1vh] [&::-webkit-scrollbar]:hidden">
        <div className="columns-3 gap-[1vh]">
          {SECTIONS.map((section) => {
            const open = !closed.includes(section.title);
            return (
              <div key={section.title} className="mb-[1vh] break-inside-avoid rounded-md border border-white/10 bg-white/[0.03]">
                <button
                  type="button"
                  onClick={() => toggleSection(section.title)}
                  className="flex w-full items-center gap-[0.6vh] px-[1vh] py-[0.8vh] text-left hover:bg-white/5"
                >
                  <span className="flex-1 text-[1.2vh] font-medium text-white/80">{section.title}</span>
                  <span className="text-[1.05vh] text-white/35">{section.actions.length}</span>
                  <ChevronDown className="size-[1.4vh] text-white/50 transition-transform duration-150" style={{ transform: open ? "rotate(0deg)" : "rotate(-90deg)" }} />
                </button>
                {open && (
                  <div className="grid grid-cols-2 gap-[0.5vh] px-[0.8vh] pb-[0.8vh]">
                    {section.actions.map((action) => (
                      <button
                        key={action.label}
                        type="button"
                        title={action.label}
                        onClick={() => action.run(dispatch, store.getState())}
                        className="rounded-md border border-white/10 bg-white/5 px-[0.8vh] py-[0.6vh] text-left text-[1.1vh] leading-[1.35vh] text-white/90 hover:bg-white/10 active:opacity-60"
                      >
                        {action.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
