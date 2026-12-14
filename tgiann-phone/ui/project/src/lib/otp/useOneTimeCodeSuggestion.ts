import { useCallback } from "react";
import { otpStore, useOtpCodes, type OtpCode } from "@/lib/otp/otpStore";

/** Newest fresh code for a code field (`length` = the field's fixed digit count); `take` hands it over and retires it. */
export function useOneTimeCodeSuggestion(length?: number): { suggestion: OtpCode | null; take: () => string | null } {
  const codes = useOtpCodes();
  const suggestion = codes.find((c) => !length || c.code.length === length) ?? null;
  const take = useCallback(() => {
    if (!suggestion) return null;
    otpStore.consume(suggestion.ref);
    return suggestion.code;
  }, [suggestion]);
  return { suggestion, take };
}
