import type { AppDispatch, RootState } from "@/app/store";
import { addNotification } from "@/store/notifSlice";
import { applyMailDelta } from "@/store/mailSlice";
import type { MailSummary } from "@/types/mail";
import { MOCK_MAIL } from "@/dev/mockMail";
import { otpFeed } from "@/lib/otp/otpFeed";

/** Server side of a delivery: live delta to the open app plus the phone notification (clickData deep link). */
function deliver(dispatch: AppDispatch, state: RootState, made: { address: string; mail: MailSummary }) {
  if (state.mail.boot) dispatch(applyMailDelta({ type: "new", address: made.address, mail: made.mail }));
  otpFeed.mail(made.mail);
  dispatch(addNotification({ app: "mail", title: made.mail.senderName, message: made.mail.subject, clickData: { app: "mail", id: made.mail.id, address: made.address } }));
}

/** Dev panel buttons for the Mail app mocks. */
export const MAIL_DEV_ACTIONS: { label: string; run: (dispatch: AppDispatch, state: RootState) => void }[] = [
  {
    label: "Mail: new mail",
    run: (dispatch, state) => {
      if (MOCK_MAIL) deliver(dispatch, state, MOCK_MAIL.incoming());
    },
  },
  {
    label: "Mail: script mail with actions",
    run: (dispatch, state) => {
      if (MOCK_MAIL) deliver(dispatch, state, MOCK_MAIL.scripted());
    },
  },
];
