import { useState } from "react";
import { Camera, Check, Images, Link, Trash2 } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { setBusinessScreen } from "@/store/billingSlice";
import { useLang } from "@/hooks/useLang";
import { openCameraForCapture } from "@/lib/cameraCapture";
import Dialog from "@/components/Dialog";
import MediaPickerSheet from "@/components/MediaPickerSheet";
import BankScreen, { SUB_SCREEN_TOP } from "@/components/apps/bank/BankScreen";
import { BANK } from "@/components/apps/bank/bankIcons";
import { SettingsCard, SettingsGroup, SettingsRow } from "@/components/apps/bank/settingsParts";
import { BrandMark } from "@/components/apps/billing/billingUi";
import { BRAND_COLORS } from "@/components/apps/billing/billingUtils";
import { useBillingToast } from "@/components/apps/billing/useBilling";
import { useBusinessSave, useSelectedBusiness } from "@/components/apps/billing/business/useBusiness";

/** Logo (gallery, camera or link, checked against the phone's image blacklist) and the brand color printed on invoices. */
export default function BrandScreen() {
  const dispatch = useAppDispatch();
  const lang = useLang();
  const toast = useBillingToast();
  const save = useBusinessSave();
  const business = useSelectedBusiness();
  const blacklist = useAppSelector((s) => s.phone.avatarUrlBlacklist);
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [urlOpen, setUrlOpen] = useState(false);
  const [url, setUrl] = useState("");

  if (!business) return null;

  const blocked = (value: string) => {
    const lower = value.toLowerCase();
    return !/^https?:\/\//.test(value) || blacklist.some((entry) => entry && lower.includes(entry.toLowerCase()));
  };
  // Gallery and camera pictures come from the phone's own upload, only pasted links are checked
  const setLogo = (value: string, trusted = false) => {
    if (value !== "" && !trusted && blocked(value)) {
      toast({ ok: false, error: "UI_BILLING_MSG_LOGO_BLOCKED" });
      return;
    }
    void save(business, "brand", { color: business.color ?? "", logo: value });
  };
  const setColor = (color: string) => void save(business, "brand", { color }, true);
  const shown = business.logoPending ?? business.logo;

  return (
    <BankScreen title={lang("UI_BILLING_BIZ_BRAND")} onBack={() => dispatch(setBusinessScreen(null))}>
      {(onScroll) => (
        <>
          <div onScroll={onScroll} className="ph-scroll absolute inset-0 overflow-y-auto px-[calc(var(--u)*16)] pb-[calc(var(--u)*40)]" style={{ paddingTop: `calc(var(--u) * ${SUB_SCREEN_TOP + 8})` }}>
            <div className="flex flex-col items-center gap-[calc(var(--u)*10)] pb-[calc(var(--u)*24)] text-center">
              <BrandMark label={business.label} color={business.color} logo={shown} size={96} />
              <p className="text-[calc(var(--u)*18)] leading-none font-bold text-white">{business.label}</p>
              {business.logoPending && (
                <span
                  className="rounded-full px-[calc(var(--u)*10)] py-[calc(var(--u)*5)] text-[calc(var(--u)*12)] leading-none font-semibold"
                  style={{
                    background: "rgba(255,159,10,0.15)",
                    color: "#ff9f0a",
                  }}
                >
                  {lang("UI_BILLING_BIZ_LOGO_PENDING")}
                </span>
              )}
              {business.logoRejected && !business.logoPending && (
                <span
                  className="rounded-full px-[calc(var(--u)*10)] py-[calc(var(--u)*5)] text-[calc(var(--u)*12)] leading-none font-semibold"
                  style={{
                    background: "rgba(229,35,35,0.15)",
                    color: BANK.red,
                  }}
                >
                  {lang("UI_BILLING_BIZ_LOGO_REJECTED")}
                </span>
              )}
            </div>

            <div className="flex flex-col gap-[calc(var(--u)*22)]">
              <SettingsGroup title={lang("UI_BILLING_BIZ_LOGO")}>
                <SettingsCard>
                  <SettingsRow icon={Images} label={lang("UI_BILLING_BIZ_LOGO_GALLERY")} onPress={() => setGalleryOpen(true)} />
                  <SettingsRow icon={Camera} label={lang("UI_BILLING_BIZ_LOGO_CAMERA")} onPress={() => openCameraForCapture("billing", (url) => setLogo(url, true))} />
                  <SettingsRow
                    icon={Link}
                    label={lang("UI_BILLING_BIZ_LOGO_URL")}
                    onPress={() => {
                      setUrl("");
                      setUrlOpen(true);
                    }}
                    divider={Boolean(shown)}
                  />
                  {shown && <SettingsRow icon={Trash2} tone="red" danger label={lang("UI_BILLING_BIZ_LOGO_REMOVE")} onPress={() => setLogo("")} chevron={false} divider={false} />}
                </SettingsCard>
                {business.brandApproval && (
                  <p className="px-[calc(var(--u)*4)] text-[calc(var(--u)*12)] leading-[calc(var(--u)*16)]" style={{ color: BANK.text50 }}>
                    {lang("UI_BILLING_BIZ_LOGO_APPROVAL")}
                  </p>
                )}
              </SettingsGroup>

              <SettingsGroup title={lang("UI_BILLING_BIZ_COLOR")}>
                <div className="grid grid-cols-5 gap-[calc(var(--u)*12)] rounded-[calc(var(--u)*14)] p-[calc(var(--u)*14)]" style={{ background: BANK.bar }}>
                  {BRAND_COLORS.map((color) => {
                    const active = (business.color ?? "").toLowerCase() === color;
                    return (
                      <button
                        key={color}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setColor(active ? "" : color)}
                        className="flex aspect-square cursor-pointer items-center justify-center rounded-full transition-transform duration-150 active:scale-90"
                        style={{
                          background: color,
                          boxShadow: active ? `0 0 0 calc(var(--u) * 3) ${BANK.bar}, 0 0 0 calc(var(--u) * 5) ${color}` : undefined,
                        }}
                      >
                        {active && <Check className="size-[calc(var(--u)*16)] text-[#171717]" strokeWidth={3} />}
                      </button>
                    );
                  })}
                </div>
              </SettingsGroup>
            </div>
          </div>
          {/* outside the scroller: the picker and the dialog stay fixed while the page scrolls */}
          <MediaPickerSheet
            theme="billing"
            open={galleryOpen}
            max={1}
            onClose={() => setGalleryOpen(false)}
            onDone={(urls) => {
              setGalleryOpen(false);
              if (urls[0]) setLogo(urls[0], true);
            }}
          />
          <Dialog
            theme="billing"
            open={urlOpen}
            title={lang("UI_BILLING_BIZ_LOGO_URL")}
            onClose={() => setUrlOpen(false)}
            actions={[
              { label: lang("UI_CANCEL"), onPress: () => setUrlOpen(false) },
              {
                label: lang("UI_BILLING_BIZ_SAVE"),
                bold: true,
                disabled: url.trim() === "",
                onPress: () => {
                  setUrlOpen(false);
                  setLogo(url.trim());
                },
              },
            ]}
          >
            <input
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://"
              className="w-full rounded-[calc(var(--u)*10)] bg-[rgba(120,120,128,0.24)] px-[calc(var(--u)*10)] py-[calc(var(--u)*8)] text-[calc(var(--u)*14)] text-white outline-none"
            />
          </Dialog>
        </>
      )}
    </BankScreen>
  );
}
