import { AnimatePresence, motion } from "motion/react";
import { useAppSelector } from "@/app/hooks";
import { useAnim } from "@/lib/anim";
import { useSettingsTheme } from "@/components/apps/settings/theme";
import PhoneNav from "@/components/apps/phone/PhoneNav";
import CallsView from "@/components/apps/phone/CallsView";
import ContactsView from "@/components/apps/phone/ContactsView";
import PhoneTabBar from "@/components/apps/phone/PhoneTabBar";
import NoSimView from "@/components/apps/phone/NoSimView";

/** Call app (Figma 273:4528/4715): Calls + Contacts tabs, detail pushes and the editor modal. */
export default function PhoneApp() {
  const anim = useAnim();
  const t = useSettingsTheme();
  const noSim = useAppSelector((s) => s.phone.simEnabled && !s.phone.phoneNumber);
  const tab = useAppSelector((s) => s.calls.tab);

  if (noSim) {
    return (
      <div className="absolute inset-0" style={{ background: t.bg }}>
        <NoSimView />
      </div>
    );
  }

  return (
    <PhoneNav>
      <AnimatePresence initial={false}>
        <motion.div key={tab} {...anim.tabSwitch} className="absolute inset-0">
          {tab === "calls" ? <CallsView /> : <ContactsView />}
        </motion.div>
      </AnimatePresence>
      <PhoneTabBar />
    </PhoneNav>
  );
}
