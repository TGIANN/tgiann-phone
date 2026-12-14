import { useState } from "react";
import { useLang } from "@/hooks/useLang";
import Dialog from "@/components/Dialog";
import ReportSheet from "@/components/social/ReportSheet";
import BlockDialog from "@/components/social/BlockDialog";
import { useSocialActions } from "@/components/social/useSocialActions";
import {
  kiwitterNav,
  useKiwitterNav,
} from "@/components/apps/kiwitter/kiwitterNav";
import { useKiwitterAccount } from "@/components/apps/kiwitter/useKiwitterAccount";
import type { SocialReportTarget } from "@/types/social";

/** The one report sheet, block confirm and sign-out confirm of Kiwitter, opened through `kiwitterNav`. */
export default function KiwitterOverlays() {
  const { report, block, signOut } = useKiwitterNav();
  const actions = useSocialActions();
  const account = useKiwitterAccount();
  const lang = useLang();
  const closeSignOut = () => kiwitterNav.setSignOut(false);
  const [shown, setShown] = useState<SocialReportTarget | null>(report);
  if (report && report !== shown) setShown(report);

  return (
    <>
      {shown && (
        <ReportSheet
          open={report !== null}
          onClose={() => kiwitterNav.setReport(null)}
          kind={shown.kind}
          targetId={shown.id}
          targetLabel={shown.label}
          targetSub={shown.sub}
          targetAvatar={shown.avatar}
        />
      )}
      <BlockDialog
        open={block !== null}
        profile={block?.profile ?? null}
        on={block?.on ?? true}
        onClose={() => kiwitterNav.setBlock(null)}
        onConfirm={(profile, on) => {
          const done = block?.onDone;
          void actions.block(profile, on).then((ok) => {
            if (ok) done?.();
          });
        }}
      />
      <Dialog
        open={signOut}
        theme="kiwitter"
        title={lang("UI_SOCIAL_SIGN_OUT_TITLE")}
        message={lang("UI_SOCIAL_SIGN_OUT_MSG")}
        onClose={closeSignOut}
        actions={[
          { label: lang("UI_CANCEL"), onPress: closeSignOut },
          {
            label: lang("UI_SOCIAL_SIGN_OUT"),
            onPress: () => {
              closeSignOut();
              void account.signOut();
            },
            bold: true,
            danger: true,
          },
        ]}
      />
    </>
  );
}
