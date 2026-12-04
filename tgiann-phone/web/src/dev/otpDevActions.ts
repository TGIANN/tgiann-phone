import type { AppDispatch, RootState } from "@/app/store";
import { addMessage } from "@/store/chatSlice";
import { addNotification } from "@/store/notifSlice";
import { applyMailDelta } from "@/store/mailSlice";
import { MOCK_MAIL } from "@/dev/mockMail";
import { mockKiwitterLastCode } from "@/dev/mockKiwitterAuth";
import { otpFeed } from "@/lib/otp/otpFeed";

const SMS_SENDER = "5550100";
const SMS_CONVERSATION = 9100;
let smsId = 910_000;
const KIWITTER_SENDER = "kiwitter:2";
const KIWITTER_CONVERSATION = 101;
let kiwitterId = 920_000;

/** The code the Kiwitter mock is waiting for (so a tap really verifies), else a random one. */
const pendingCode = () => mockKiwitterLastCode.code || String(Math.floor(100000 + Math.random() * 900000));

function sms(dispatch: AppDispatch, body: string) {
  smsId += 1;
  const message = { id: smsId, conversationId: SMS_CONVERSATION, sender: SMS_SENDER, body, time: Date.now() };
  dispatch(addMessage({ app: "sms", message, own: false }));
  dispatch(addNotification({ app: "messages", title: SMS_SENDER, message: body, clickData: { app: "sms", conversationId: SMS_CONVERSATION, address: SMS_SENDER } }));
  otpFeed.chat("sms", message);
}

function kiwitterDm(dispatch: AppDispatch, body: string) {
  kiwitterId += 1;
  const message = { id: kiwitterId, conversationId: KIWITTER_CONVERSATION, sender: KIWITTER_SENDER, body, time: Date.now() };
  dispatch(addMessage({ app: "kiwitter", message, own: false }));
  otpFeed.chat("kiwitter", message);
}

function mail(dispatch: AppDispatch, state: RootState, senderName: string, subject: string, message: string) {
  const to = mockKiwitterLastCode.address || MOCK_MAIL?.signedIn()[0];
  const made = to ? MOCK_MAIL?.system(to, senderName, subject, message) : undefined;
  if (!made) return;
  if (state.mail.boot) dispatch(applyMailDelta({ type: "new", address: made.address, mail: made.mail }));
  dispatch(addNotification({ app: "mail", title: senderName, message: subject, clickData: { app: "mail", id: made.mail.id, address: made.address } }));
  otpFeed.mail(made.mail);
}

/** Dev panel buttons for Security Code AutoFill: codes arriving by SMS, Kiwitter DM or mail while a code field is open. */
export const OTP_DEV_ACTIONS: { label: string; run: (dispatch: AppDispatch, state: RootState) => void }[] = [
  {
    label: "OTP: Kiwitter code mail",
    run: (dispatch, state) => {
      const code = pendingCode();
      mail(dispatch, state, "Kiwitter", `Your Kiwitter code: ${code}`, `Hi,\n\nUse this code to finish on Kiwitter:\n\n${code}\n\nIt works for 10 minutes.\n\nKiwitter`);
    },
  },
  {
    label: "OTP: SMS with code",
    run: (dispatch) => sms(dispatch, `${pendingCode().replace(/^(\d{3})(\d{3})$/, "$1-$2")} is your Kiwitter verification code. Don't share it with anyone.`),
  },
  {
    label: "OTP: Kiwitter DM with code",
    run: (dispatch) => kiwitterDm(dispatch, `Your Maze Bank login code is ${pendingCode()}. It expires in 5 minutes.`),
  },
  {
    label: "OTP: TR mail with code",
    run: (dispatch, state) => mail(dispatch, state, "Maze Bank", "Doğrulama kodunuz", `Merhaba,\n\nDoğrulama kodunuz: ${pendingCode()}. Kimseyle paylaşmayın.`),
  },
  {
    label: "OTP: SMS without code",
    run: (dispatch) => sms(dispatch, "You paid $1250 at Ammu-Nation. Not you? Call 555-0142"),
  },
];
