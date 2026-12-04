import { useEffect, useState } from "react";
import { MailQuestion } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { useLang } from "@/hooks/useLang";
import { useIsAppPreview } from "@/lib/appPreview";
import { mailKey, popMailView } from "@/store/mailSlice";
import type { Mail } from "@/types/mail";
import { loadMail } from "@/components/apps/mail/mailActions";
import { useMailTheme } from "@/components/apps/mail/mailTheme";
import MailScreen, { MAIL_TOP } from "@/components/apps/mail/MailScreen";
import MailContent from "@/components/apps/mail/view/MailContent";
import MailToolbar from "@/components/apps/mail/view/MailToolbar";
import { Spinner, StateMessage } from "@/components/apps/mail/parts";

type Failure = "missing" | "error" | null;

/** An opened mail. Keeps showing the last loaded copy while it leaves the stack (deleted, restored). */
export default function MailView({ address, id }: { address: string; id: number }) {
  const t = useMailTheme();
  const lang = useLang();
  const dispatch = useAppDispatch();
  const preview = useIsAppPreview();
  const stored = useAppSelector((s) => s.mail.mails[mailKey(address, id)]);
  const [shown, setShown] = useState<Mail | undefined>(stored);
  const [failure, setFailure] = useState<Failure>(null);
  const [attempt, setAttempt] = useState(0);
  if (stored && stored !== shown) setShown(stored);
  const mail = stored ?? shown;
  const needsLoad = !mail && failure === null;

  useEffect(() => {
    if (preview || !needsLoad) return;
    let alive = true;
    dispatch(loadMail(address, id))
      .then((ok) => {
        if (alive && !ok) setFailure("missing");
      })
      .catch(() => {
        if (alive) setFailure("error");
      });
    return () => {
      alive = false;
    };
  }, [address, id, attempt, preview, needsLoad, dispatch]);

  const retry = () => {
    setFailure(null);
    setAttempt((n) => n + 1);
  };

  return (
    <MailScreen
      title={mail ? mail.subject.trim() || lang("UI_MAIL_NO_SUBJECT") : ""}
      bg={t.page}
      resetKey={`${address}|${id}`}
      onBack={() => dispatch(popMailView())}
      backLabel={lang("UI_MAIL_BACK")}
      overlay={mail && <MailToolbar mail={mail} address={address} />}
    >
      {(onScroll) =>
        mail ? (
          <div className="ph-scroll absolute inset-0 overflow-y-auto" onScroll={onScroll} style={{ paddingTop: `calc(var(--u) * ${MAIL_TOP})`, paddingBottom: "calc(var(--u) * 120)" }}>
            <MailContent mail={mail} address={address} />
          </div>
        ) : failure === "missing" ? (
          <StateMessage icon={MailQuestion} title={lang("UI_MAIL_NOT_FOUND_TITLE")} desc={lang("UI_MAIL_ERR_NOT_FOUND")} className="pt-[calc(var(--u)*170)]" />
        ) : failure === "error" ? (
          <StateMessage title={lang("UI_MAIL_LOAD_FAILED")} desc={lang("UI_MAIL_ERR_FAILED")} onRetry={retry} className="pt-[calc(var(--u)*170)]" />
        ) : (
          <Spinner className="pt-[calc(var(--u)*200)]" />
        )
      }
    </MailScreen>
  );
}
