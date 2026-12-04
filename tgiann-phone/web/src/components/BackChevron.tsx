import { faChevronLeft } from "@fortawesome/free-solid-svg-icons";
import { FaIcon } from "@/components/ui/FaIcon";

/** Back arrow of the round glass buttons. A "<" carries its weight in the arms, so it sits a hair left of the
 *  geometric center to look centered. */
export default function BackChevron() {
  return <FaIcon icon={faChevronLeft} className="size-[calc(var(--u)*17)] translate-x-[calc(var(--u)*-1)]" />;
}
