import { useEffect, useState } from "react";
import type { HandleStatus } from "@/components/social/HandleField";
import { PASSWORD_MIN } from "@/components/social/auth/PasswordField";
import { isEmail } from "@/components/social/auth/authErrors";
import type { SocialAuthApi } from "@/components/social/auth/authTypes";
import type { SocialSignupInput } from "@/types/social";

export const NAME_MAX = 40;

/** Sign-up form state: the phone's mailboxes (first one picked), display name, handle, password twice. */
export function useSignupForm(api: SocialAuthApi) {
  const [addresses, setAddresses] = useState<string[] | null>(null);
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [handle, setHandle] = useState("");
  const [handleStatus, setHandleStatus] = useState<HandleStatus>("idle");
  const [password, setPassword] = useState("");
  const [repeat, setRepeat] = useState("");

  useEffect(() => {
    let alive = true;
    api
      .emailOptions()
      .then((res) => {
        if (!alive) return;
        const list = Array.isArray(res?.addresses) ? res.addresses.filter((a) => typeof a === "string") : [];
        setAddresses(list);
        setEmail((cur) => cur || list[0] || "");
      })
      .catch(() => alive && setAddresses([]));
    return () => {
      alive = false;
    };
  }, [api]);

  const displayName = name.trim().replace(/\s+/g, " ");
  const valid = isEmail(email) && displayName.length > 0 && displayName.length <= NAME_MAX && handleStatus === "available" && password.length >= PASSWORD_MIN && repeat === password;
  const input: SocialSignupInput = { email, handle, displayName, password };

  return { addresses, email, setEmail, name, setName, handle, setHandle, setHandleStatus, password, setPassword, repeat, setRepeat, valid, input };
}

export type SignupForm = ReturnType<typeof useSignupForm>;
