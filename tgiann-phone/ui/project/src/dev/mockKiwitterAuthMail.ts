import store from "@/app/store";
import { addNotification } from "@/store/notifSlice";
import { applyMailDelta } from "@/store/mailSlice";
import { MOCK_MAIL } from "@/dev/mockMail";
import { otpFeed } from "@/lib/otp/otpFeed";

/** Kiwitter account mails in browser mode: stored in the Mail mock, pushed live and notified like the server does. */
function send(to: string, subject: string, message: string, actions: string[] = []) {
  window.setTimeout(() => {
    const made = MOCK_MAIL?.system(to, "Kiwitter", subject, message, actions);
    if (!made) return;
    const state = store.getState();
    if (state.mail.boot) store.dispatch(applyMailDelta({ type: "new", address: made.address, mail: made.mail }));
    otpFeed.mail(made.mail);
    if (MOCK_MAIL?.signedIn().includes(to)) store.dispatch(addNotification({ app: "mail", title: "Kiwitter", message: subject, clickData: { app: "mail", id: made.mail.id, address: made.address } }));
  }, 700);
}

export const kiwitterMails = {
  code: (to: string, code: string, purpose: "signup" | "email") =>
    send(to, `Your Kiwitter code: ${code}`, `Hi,\n\nUse this code to ${purpose === "signup" ? "finish creating your Kiwitter account" : "confirm your new e-mail on Kiwitter"}:\n\n${code}\n\nIt works for 10 minutes. If you didn't ask for it, you can ignore this mail.\n\nKiwitter`),
  reset: (to: string, handle: string, code: string) =>
    send(to, `Reset your Kiwitter password`, `Hi @${handle},\n\nSomeone asked to reset the password of your Kiwitter account.\n\nYour code: ${code}\n\nTap Reset password below or type the code in Kiwitter. It works for 10 minutes.\nIf this wasn't you, ignore this mail. Your password stays the same.\n\nKiwitter`, ["Reset password"]),
  welcome: (to: string, handle: string) => send(to, "Welcome to Kiwitter", `Hi @${handle},\n\nYour Kiwitter account is ready. Post, follow people and say hi.\n\nKiwitter`),
  passwordChanged: (to: string, handle: string) => send(to, "Your Kiwitter password was changed", `Hi @${handle},\n\nThe password of your Kiwitter account was just changed. Other phones using it were signed out.\n\nKiwitter`),
  emailChanged: (to: string, handle: string, next: string) => send(to, "Your Kiwitter e-mail was changed", `Hi @${handle},\n\nYour Kiwitter account now uses ${next}. This address won't get Kiwitter mails anymore.\n\nKiwitter`),
};
