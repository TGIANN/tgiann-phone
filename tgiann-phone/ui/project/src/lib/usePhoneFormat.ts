import { formatDigits } from "@/lib/format";
import { maskNumber, useStreamerHides } from "@/lib/streamer";

/** Phone number formatter that redraws the component when streamer mode starts or stops masking numbers. */
export function usePhoneFormat() {
  const hide = useStreamerHides("numbers");
  return (number: string | null | undefined) => (!number ? "" : hide ? maskNumber(number) : formatDigits(number));
}
