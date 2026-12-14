import { useState, type ReactElement } from "react";
import { Camera, Images } from "lucide-react";
import { useAppDispatch } from "@/app/hooks";
import { addComposerMedia } from "@/store/socialSlice";
import MediaPickerSheet from "@/components/MediaPickerSheet";
import { useLang } from "@/hooks/useLang";
import { openCameraForCapture } from "@/lib/cameraCapture";
import { useSocial } from "@/components/social/SocialContext";
import SocialMenu from "@/components/social/SocialMenu";

interface ComposerMediaMenuProps {
  /** The composer Image chip. */
  trigger: ReactElement;
  /** Pictures still allowed on the draft. */
  remaining: number;
  mediaMax: number;
}

/** Image chip menu of the composer: gallery picker or a camera round trip (the draft waits in the store). */
export default function ComposerMediaMenu({ trigger, remaining, mediaMax }: ComposerMediaMenuProps) {
  const dispatch = useAppDispatch();
  const lang = useLang();
  const { app } = useSocial();
  const [pickerOpen, setPickerOpen] = useState(false);
  const attach = (urls: string[]) => dispatch(addComposerMedia({ app, urls, max: mediaMax }));

  return (
    <>
      <SocialMenu
        trigger={trigger}
        align="start"
        side="top"
        items={[
          { key: "gallery", label: lang("UI_SOCIAL_COMPOSE_GALLERY"), icon: Images, onSelect: () => setPickerOpen(true) },
          { key: "camera", label: lang("UI_SOCIAL_COMPOSE_CAMERA"), icon: Camera, onSelect: () => openCameraForCapture(app, (url) => attach([url])) },
        ]}
      />
      <MediaPickerSheet open={pickerOpen} onClose={() => setPickerOpen(false)} max={Math.max(1, remaining)} theme={app} onDone={(urls) => urls.length > 0 && attach(urls)} />
    </>
  );
}
