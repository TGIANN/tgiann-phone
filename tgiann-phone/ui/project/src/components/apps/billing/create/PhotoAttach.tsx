import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Camera, Images } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { addDraftPhotos, removeDraftPhoto } from "@/store/billingSlice";
import { useAnim } from "@/lib/anim";
import { useLang } from "@/hooks/useLang";
import { openCameraForCapture } from "@/lib/cameraCapture";
import MediaPickerSheet from "@/components/MediaPickerSheet";
import { BANK } from "@/components/apps/bank/bankIcons";
import { SettingsRow } from "@/components/apps/bank/settingsParts";
import PhotoGrid from "@/components/apps/billing/PhotoGrid";
import { DRAFT_PHOTO_ID_BASE } from "@/components/apps/billing/billingUtils";

/** Photos attached to the draft (gallery or camera), up to the server's maxPhotos.
 *  Renders rows for the caller's SettingsCard; `divider` draws a line under the camera row.
 *  The urls live in the Redux draft so they survive the camera round trip remounting the app. */
export default function PhotoAttach({ divider = false }: { divider?: boolean }) {
  const dispatch = useAppDispatch();
  const anim = useAnim();
  const lang = useLang();
  const photos = useAppSelector((s) => s.billing.draft.terms.photos);
  const maxPhotos = useAppSelector((s) => s.billing.limits.maxPhotos ?? 5);
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [openedAt] = useState(() => Date.now());
  const full = photos.length >= maxPhotos;

  // Gallery and camera pictures come from the phone's own upload, the server accepts them as they are
  const attach = (urls: string[]) => dispatch(addDraftPhotos(urls));
  const remove = (index: number) => dispatch(removeDraftPhoto(index));

  return (
    <div className="flex flex-col">
      <AnimatePresence initial={false}>
        {photos.length > 0 && (
          <motion.div key="grid" {...anim.bankExpand} className="overflow-hidden">
            <PhotoGrid urls={photos} idBase={DRAFT_PHOTO_ID_BASE} createdAt={openedAt} onRemove={remove} className="py-[calc(var(--u)*12)]" />
          </motion.div>
        )}
      </AnimatePresence>
      <AnimatePresence initial={false}>
        {!full && (
          <motion.div key="pick" {...anim.bankExpand} className="overflow-hidden">
            <SettingsRow icon={Images} label={lang("UI_BILLING_PHOTO_GALLERY")} onPress={() => setGalleryOpen(true)} />
            <SettingsRow icon={Camera} label={lang("UI_BILLING_PHOTO_CAMERA")} onPress={() => openCameraForCapture("billing", (url) => attach([url]))} divider={divider} />
          </motion.div>
        )}
      </AnimatePresence>
      <p className="pt-[calc(var(--u)*8)] pb-[calc(var(--u)*12)] text-[calc(var(--u)*12)] leading-none" style={{ color: BANK.text50 }}>
        {lang("UI_BILLING_PHOTOS_MAX", maxPhotos)}
      </p>

      <MediaPickerSheet
        open={galleryOpen}
        theme="billing"
        max={Math.max(1, maxPhotos - photos.length)}
        onClose={() => setGalleryOpen(false)}
        onDone={(urls) => {
          setGalleryOpen(false);
          if (urls.length) attach(urls);
        }}
      />
    </div>
  );
}
