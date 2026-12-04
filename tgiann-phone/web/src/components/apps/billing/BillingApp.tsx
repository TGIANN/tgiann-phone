import { useDeferredValue } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useAppSelector } from "@/app/hooks";
import { useAnim } from "@/lib/anim";
import { useLang } from "@/hooks/useLang";
import NavStack, { type NavScreen } from "@/components/nav/NavStack";
import { ScrollEdgeHeader } from "@/components/ScrollEdge";
import { useScrollEdge } from "@/components/useScrollEdge";
import { APP_TOP_INSET, BANK } from "@/components/apps/bank/bankIcons";
import BillingTabBar from "@/components/apps/billing/BillingTabBar";
import SummaryPage from "@/components/apps/billing/SummaryPage";
import InvoicesPage from "@/components/apps/billing/InvoicesPage";
import CreateWizard from "@/components/apps/billing/create/CreateWizard";
import InvoiceDetailScreen from "@/components/apps/billing/InvoiceDetailScreen";
import PricePickerScreen from "@/components/apps/billing/create/PricePickerScreen";
import BusinessPage from "@/components/apps/billing/business/BusinessPage";
import PriceListScreen from "@/components/apps/billing/business/PriceListScreen";
import RolesScreen from "@/components/apps/billing/business/RolesScreen";
import BrandScreen from "@/components/apps/billing/business/BrandScreen";
import BusinessInvoicesScreen from "@/components/apps/billing/business/BusinessInvoicesScreen";
import CitizenLookupScreen from "@/components/apps/billing/city/CitizenLookupScreen";
import CitizenDebtsScreen from "@/components/apps/billing/city/CitizenDebtsScreen";
import PayAllScreen from "@/components/apps/billing/payAll/PayAllScreen";
import { useBillingLoad } from "@/components/apps/billing/useBilling";
import "@/components/apps/billing/billingTheme";

const BUSINESS_SCREENS = { prices: PriceListScreen, roles: RolesScreen, brand: BrandScreen, invoices: BusinessInvoicesScreen };

/** Billing app: dark finance skin shared with Bank. Summary / Invoices / New (+ Business for bosses) tabs, invoice, pickers and business editors as pushed screens. */
export default function BillingApp() {
  const anim = useAnim();
  const lang = useLang();
  useBillingLoad();
  const loaded = useDeferredValue(useAppSelector((s) => s.billing.loaded));
  const tab = useAppSelector((s) => s.billing.tab);
  const openId = useAppSelector((s) => s.billing.openInvoiceId);
  const pricePickerOpen = useAppSelector((s) => s.billing.pricePickerOpen);
  const businessScreen = useAppSelector((s) => s.billing.businessScreen);
  const citizenLookupOpen = useAppSelector((s) => s.billing.citizenLookupOpen);
  const citizenDebts = useAppSelector((s) => s.billing.citizenDebts);
  const createStep = useAppSelector((s) => s.billing.createStep);
  const payAllOpen = useAppSelector((s) => s.billing.payAllOpen);
  const edge = useScrollEdge(tab === "create" ? `create-${createStep}` : tab);

  const screens: NavScreen[] = [];
  if (pricePickerOpen) screens.push({ key: "price-picker", node: <PricePickerScreen /> });
  if (businessScreen) {
    const Screen = BUSINESS_SCREENS[businessScreen];
    screens.push({ key: `business-${businessScreen}`, node: <Screen /> });
  }
  if (citizenLookupOpen) screens.push({ key: "citizen-lookup", node: <CitizenLookupScreen /> });
  if (citizenLookupOpen && citizenDebts) screens.push({ key: `citizen-${citizenDebts.citizenid}`, node: <CitizenDebtsScreen /> });
  if (payAllOpen) screens.push({ key: "pay-all", node: <PayAllScreen /> });
  if (openId !== null) screens.push({ key: `invoice-${openId}`, node: <InvoiceDetailScreen /> });

  // The invoices tab and the wizard scroll inside their own lists; the other tabs scroll their container.
  const listTab = tab === "invoices" || tab === "create";

  return (
    <div className="absolute inset-0 overflow-hidden" style={{ background: BANK.bg }}>
      <NavStack screens={screens}>
        <div className="absolute inset-0 flex flex-col">
          {/* the invoices tab keeps its Received / Sent switch fixed under the status bar, so its dim stops there */}
          <ScrollEdgeHeader dimRef={edge.dimRef} titleRef={edge.titleRef} bg={BANK.bg} color="#ffffff" title={lang("UI_BILLING_TITLE")} height={listTab ? APP_TOP_INSET + 12 : undefined} />
          <div className="relative min-h-0 flex-1">
            <AnimatePresence initial={false}>
              <motion.div key={tab} {...anim.bankTab} onScroll={listTab ? undefined : edge.onScroll} className={listTab ? "absolute inset-0 overflow-hidden" : "ph-scroll absolute inset-0 overflow-y-auto"} style={{ paddingTop: `calc(var(--u) * ${APP_TOP_INSET})` }}>
                {!loaded ? (
                  <p className="pt-[calc(var(--u)*80)] text-center text-[calc(var(--u)*15)]" style={{ color: BANK.text50 }}>
                    {lang("UI_BILLING_LOADING")}
                  </p>
                ) : tab === "summary" ? (
                  <SummaryPage />
                ) : tab === "invoices" ? (
                  <InvoicesPage topInset={APP_TOP_INSET} onScroll={edge.onScroll} />
                ) : tab === "business" ? (
                  <BusinessPage />
                ) : (
                  <CreateWizard onScroll={edge.onScroll} />
                )}
              </motion.div>
            </AnimatePresence>
          </div>
          <BillingTabBar />
        </div>
      </NavStack>
    </div>
  );
}
