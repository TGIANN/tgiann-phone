import { AnimatePresence, motion } from "motion/react";
import { Feather } from "lucide-react";
import { useAppDispatch } from "@/app/hooks";
import { useAnim } from "@/lib/anim";
import { useLang } from "@/hooks/useLang";
import { applySocialDelta, setComposer } from "@/store/socialSlice";
import Tooltip from "@/components/Tooltip";
import Composer from "@/components/social/Composer";
import { SOCIAL_TABBAR_H } from "@/components/social/SocialTabBar";
import { useSocialTheme } from "@/components/social/socialTheme";
import { KIWITTER_APP } from "@/components/apps/kiwitter/kiwitterAdapter";
import {
  useKiwitterState,
  useKiwitterToast,
} from "@/components/apps/kiwitter/useKiwitterLoad";
import { kiwitterApi } from "@/components/apps/kiwitter/kiwitterApi";

/** Floating accent button over the tab content; opens the composer sheet (also opened from the drawer). `body` pre-fills it. */
export default function ComposeFab({
  visible,
  body,
  bottom = SOCIAL_TABBAR_H + 16,
}: {
  visible: boolean;
  body?: string;
  bottom?: number;
}) {
  const anim = useAnim();
  const lang = useLang();
  const t = useSocialTheme();
  const dispatch = useAppDispatch();
  return (
    <AnimatePresence initial={false}>
      {visible && (
        <motion.div
          key="fab"
          {...anim.socialFab}
          className="absolute right-[calc(var(--u)*16)] z-10"
          style={{ bottom: `calc(var(--u) * ${bottom})` }}
        >
          <Tooltip label={lang("UI_SOCIAL_COMPOSE")} side="left">
            <button
              type="button"
              aria-label={lang("UI_SOCIAL_COMPOSE")}
              onClick={() =>
                dispatch(
                  setComposer({
                    app: KIWITTER_APP,
                    open: true,
                    replyTo: null,
                    quoteId: null,
                    ...(body === undefined
                      ? {}
                      : { body, media: [], poll: null }),
                  }),
                )
              }
              className="flex size-[calc(var(--u)*54)] cursor-pointer items-center justify-center rounded-full text-white shadow-[0_calc(var(--u)*6)_calc(var(--u)*18)_rgba(0,0,0,0.3)] transition-[opacity,transform,translate,scale,rotate] duration-150 hover:opacity-90 active:scale-94"
              style={{ background: t.accent }}
            >
              <Feather className="size-[calc(var(--u)*24)]" strokeWidth={2.2} />
            </button>
          </Tooltip>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/** The composer sheet bound to Kiwitter: the kit reads the draft (reply/quote target, poll, edit id) from the social store. Edits go through `kiwitterEditPost`. */
export function KiwitterComposer() {
  const dispatch = useAppDispatch();
  const toast = useKiwitterToast();
  const state = useKiwitterState();
  if (!state?.limits) return null;
  const edit = (id: number, body: string) =>
    kiwitterApi
      .editPost(id, body)
      .then((res) => {
        if (!toast(res) || !res.post) return false;
        dispatch(
          applySocialDelta({
            app: KIWITTER_APP,
            delta: { type: "post", post: res.post },
          }),
        );
        return true;
      })
      .catch(() => toast(undefined));
  return (
    <Composer
      open={state.composer.open}
      onClose={() => dispatch(setComposer({ app: KIWITTER_APP, open: false }))}
      limits={state.limits}
      onEdit={edit}
    />
  );
}
