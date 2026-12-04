import type { ComponentType } from "react";
import { customAppScreen } from "@/components/customApp/customAppScreens";
import CalculatorApp from "@/components/apps/calculator/CalculatorApp";
import SettingsApp from "@/components/apps/settings/SettingsApp";
import CameraApp from "@/components/apps/camera/CameraApp";
import GalleryApp from "@/components/apps/gallery/GalleryApp";
import NotesApp from "@/components/apps/notes/NotesApp";
import PhoneApp from "@/components/apps/phone/PhoneApp";
import ContactsApp from "@/components/apps/phone/ContactsApp";
import MessagesApp from "@/components/apps/messages/MessagesApp";
import VoiceApp from "@/components/apps/voice/VoiceApp";
import BankApp from "@/components/apps/bank/BankApp";
import BillingApp from "@/components/apps/billing/BillingApp";
import KiwitterApp from "@/components/apps/kiwitter/KiwitterApp";
import CalendarApp from "@/components/apps/calendar/CalendarApp";
import MailApp from "@/components/apps/mail/MailApp";
import AppMarketApp from "@/components/apps/appmarket/AppMarketApp";
import MapsApp from "@/components/apps/maps/MapsApp";
import GarageApp from "@/components/apps/garage/GarageApp";
import ClockApp from "@/components/apps/clock/ClockApp";
import WeatherApp from "@/components/apps/weather/WeatherApp";
import HealthApp from "@/components/apps/health/HealthApp";

/** Built-in app id → screen component. Every new built-in app registers here. */
const BUILTIN_SCREENS: Record<string, ComponentType> = {
  calculator: CalculatorApp,
  settings: SettingsApp,
  camera: CameraApp,
  gallery: GalleryApp,
  notes: NotesApp,
  phone: PhoneApp,
  contacts: ContactsApp,
  messages: MessagesApp,
  voice: VoiceApp,
  bank: BankApp,
  billing: BillingApp,
  kiwitter: KiwitterApp,
  calendar: CalendarApp,
  mail: MailApp,
  appmarket: AppMarketApp,
  maps: MapsApp,
  garage: GarageApp,
  clock: ClockApp,
  weather: WeatherApp,
  health: HealthApp,
};

/** App id → screen component, used by the main screen and the app switcher previews.
 *  Registered custom apps with a `ui` resolve to their iframe host screen. */
export const APP_SCREENS: Record<string, ComponentType> = new Proxy(BUILTIN_SCREENS, {
  get: (target, key) => {
    if (typeof key !== "string") return undefined;
    return Object.prototype.hasOwnProperty.call(target, key) ? target[key] : customAppScreen(key);
  },
});
