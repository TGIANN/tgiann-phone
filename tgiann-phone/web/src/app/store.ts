import { configureStore } from "@reduxjs/toolkit";
import langReducer from "@/store/langSlice";
import phoneReducer from "@/store/phoneSlice";
import settingsReducer from "@/store/settingsSlice";
import notifReducer from "@/store/notifSlice";
import setupReducer from "@/store/setupSlice";
import calculatorReducer from "@/store/calculatorSlice";
import settingsAppReducer from "@/store/settingsAppSlice";
import galleryReducer from "@/store/gallerySlice";
import notesReducer from "@/store/notesSlice";
import calendarReducer from "@/store/calendarSlice";
import callsReducer from "@/store/callsSlice";
import contactsReducer from "@/store/contactsSlice";
import chatReducer from "@/store/chatSlice";
import tdropReducer from "@/store/tdropSlice";
import pulseActivityReducer from "@/store/pulseActivitySlice";
import appCallReducer from "@/store/appCallSlice";
import activeCallReducer from "@/store/activeCallSlice";
import voiceReducer from "@/store/voiceSlice";
import shopReducer from "@/store/shopSlice";
import bankReducer from "@/store/bankSlice";
import billingReducer from "@/store/billingSlice";
import posReducer from "@/store/posSlice";
import paperReducer from "@/store/paperSlice";
import socialReducer from "@/store/socialSlice";
import homeWidgetsReducer from "@/store/homeWidgetsSlice";
import mailReducer from "@/store/mailSlice";
import appsReducer from "@/store/appsSlice";
import mapsReducer from "@/store/mapsSlice";
import screenShareReducer from "@/store/screenShareSlice";
import { watchCustomApps } from "@/lib/customApps";

const store = configureStore({
  reducer: {
    lang: langReducer,
    phone: phoneReducer,
    settings: settingsReducer,
    notif: notifReducer,
    setup: setupReducer,
    calculator: calculatorReducer,
    settingsApp: settingsAppReducer,
    gallery: galleryReducer,
    notes: notesReducer,
    calendar: calendarReducer,
    calls: callsReducer,
    contacts: contactsReducer,
    chat: chatReducer,
    tdrop: tdropReducer,
    pulseActivity: pulseActivityReducer,
    appCall: appCallReducer,
    activeCall: activeCallReducer,
    voice: voiceReducer,
    shop: shopReducer,
    bank: bankReducer,
    billing: billingReducer,
    pos: posReducer,
    paper: paperReducer,
    social: socialReducer,
    homeWidgets: homeWidgetsReducer,
    mail: mailReducer,
    apps: appsReducer,
    screenShare: screenShareReducer,
    maps: mapsReducer,
  },
});

watchCustomApps(store);

export default store;

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
