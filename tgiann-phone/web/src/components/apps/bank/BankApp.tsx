import { useDeferredValue } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useAppSelector } from "@/app/hooks";
import { useAnim } from "@/lib/anim";
import { useLang } from "@/hooks/useLang";
import NavStack, { type NavScreen } from "@/components/nav/NavStack";
import { ScrollEdgeHeader } from "@/components/ScrollEdge";
import { useScrollEdge } from "@/components/useScrollEdge";
import { useBankLoad } from "@/components/apps/bank/useBank";
import { APP_TOP_INSET, BANK } from "@/components/apps/bank/bankIcons";
import BankTabBar from "@/components/apps/bank/BankTabBar";
import HomePage from "@/components/apps/bank/HomePage";
import SimpleHomePage from "@/components/apps/bank/SimpleHomePage";
import TransferPage from "@/components/apps/bank/TransferPage";
import BillingsPage from "@/components/apps/bank/BillingsPage";
import SettingsPage from "@/components/apps/bank/SettingsPage";
import HistoryScreen from "@/components/apps/bank/HistoryScreen";
import RequestsScreen from "@/components/apps/bank/RequestsScreen";
import HistoryDetailScreen from "@/components/apps/bank/HistoryDetailScreen";
import ContactsPickerScreen from "@/components/apps/bank/ContactsPickerScreen";
import "@/components/apps/bank/bankTheme";

const PAGES = { home: HomePage, transfer: TransferPage, billings: BillingsPage, settings: SettingsPage };
/** Home is sized to its content; the other tabs scroll under the header dim. */
const SCROLLS: Record<keyof typeof PAGES, boolean> = { home: false, transfer: true, billings: true, settings: true };

/** Bank app (tgiann-bank): dark Fleeca skin. Large title, tab pages, pushed screens for history / requests / contacts. */
export default function BankApp() {
  const anim = useAnim();
  const lang = useLang();
  useBankLoad();
  // The first data load mounts the pages in a background render instead of inside the store update
  const loaded = useDeferredValue(useAppSelector((s) => s.bank.loaded));
  const hasAccounts = useDeferredValue(useAppSelector((s) => s.bank.accounts.length > 0));
  const tab = useAppSelector((s) => s.bank.tab);
  const historyOpen = useAppSelector((s) => s.bank.historyOpen);
  const requestsOpen = useAppSelector((s) => s.bank.requestsOpen);
  const historyDetail = useAppSelector((s) => s.bank.historyDetail);
  const picker = useAppSelector((s) => s.bank.picker);
  const simple = useAppSelector((s) => s.bank.simple);
  const ledger = useAppSelector((s) => s.bank.ledger);
  const edge = useScrollEdge(tab);
  const Page = simple && !ledger && tab === "home" ? SimpleHomePage : PAGES[tab];

  const screens: NavScreen[] = [];
  if (historyOpen) screens.push({ key: "history", node: <HistoryScreen /> });
  if (historyDetail) screens.push({ key: "historyDetail", node: <HistoryDetailScreen row={historyDetail} /> });
  if (requestsOpen) screens.push({ key: "requests", node: <RequestsScreen /> });
  if (picker) screens.push({ key: "contacts", node: <ContactsPickerScreen /> });

  return (
    <div className="absolute inset-0 overflow-hidden" style={{ background: BANK.bg }}>
      <NavStack screens={screens}>
        <div className="absolute inset-0 flex flex-col">
          <ScrollEdgeHeader dimRef={edge.dimRef} titleRef={edge.titleRef} bg={BANK.bg} color="#ffffff" />
          <div className="relative min-h-0 flex-1">
            <AnimatePresence initial={false}>
              <motion.div key={tab} {...anim.bankTab} onScroll={SCROLLS[tab] ? edge.onScroll : undefined} className={SCROLLS[tab] ? "ph-scroll absolute inset-0 overflow-y-auto" : "absolute inset-0 overflow-hidden"} style={{ paddingTop: `calc(var(--u) * ${APP_TOP_INSET})` }}>
                {loaded && hasAccounts ? (
                  <Page />
                ) : (
                  <p className="pt-[calc(var(--u)*80)] text-center text-[calc(var(--u)*15)]" style={{ color: BANK.text50 }}>
                    {lang(loaded ? "UI_BANK_NO_ACCOUNTS" : "UI_BANK_LOADING")}
                  </p>
                )}
              </motion.div>
            </AnimatePresence>
          </div>
          <BankTabBar />
        </div>
      </NavStack>
    </div>
  );
}
