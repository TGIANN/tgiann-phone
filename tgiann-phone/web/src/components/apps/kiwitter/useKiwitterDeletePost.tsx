import { useState } from "react";
import { useAppDispatch } from "@/app/hooks";
import { useLang } from "@/hooks/useLang";
import { applySocialDelta } from "@/store/socialSlice";
import Dialog from "@/components/Dialog";
import { kiwitterApi } from "@/components/apps/kiwitter/kiwitterApi";
import { KIWITTER_APP } from "@/components/apps/kiwitter/kiwitterAdapter";
import {
  useKiwitterState,
  useKiwitterToast,
} from "@/components/apps/kiwitter/useKiwitterLoad";
import type { SocialPost } from "@/types/social";

/** Delete with a confirm dialog; `canDelete` = own post. Render `dialog` once in the screen. */
export function useKiwitterDeletePost(onDeleted?: () => void) {
  const dispatch = useAppDispatch();
  const lang = useLang();
  const toast = useKiwitterToast();
  const ownId = useKiwitterState()?.profile?.id;
  const [target, setTarget] = useState<SocialPost | null>(null);

  const confirm = () => {
    if (!target) return;
    const id = target.id;
    setTarget(null);
    kiwitterApi
      .deletePost(id)
      .then((res) => {
        if (!toast(res)) return;
        onDeleted?.();
        dispatch(
          applySocialDelta({
            app: KIWITTER_APP,
            delta: { type: "postRemoved", id },
          }),
        );
      })
      .catch(() => toast(undefined));
  };

  const dialog = (
    <Dialog
      open={target !== null}
      theme="kiwitter"
      title={lang("UI_SOCIAL_DELETE_POST_TITLE")}
      message={lang("UI_SOCIAL_DELETE_POST_MSG")}
      onClose={() => setTarget(null)}
      actions={[
        { label: lang("UI_SOCIAL_KEEP"), onPress: () => setTarget(null) },
        {
          label: lang("UI_SOCIAL_DELETE"),
          onPress: confirm,
          bold: true,
          danger: true,
        },
      ]}
    />
  );

  return {
    request: setTarget,
    canDelete: (post: SocialPost) => post.author.id === ownId,
    dialog,
  };
}
