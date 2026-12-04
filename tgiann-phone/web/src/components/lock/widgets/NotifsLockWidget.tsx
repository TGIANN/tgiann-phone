import { faBell } from "@fortawesome/free-solid-svg-icons";
import { useAppSelector } from "@/app/hooks";
import { useLang } from "@/hooks/useLang";
import { FaIcon } from "@/components/ui/FaIcon";
import { CircleShell, InlineShell } from "@/components/lock/widgets/LockWidgetShell";
import type { LockWidgetProps } from "@/components/lock/widgets/lockWidgetTypes";

/** Notifications waiting on the phone. */
export default function NotifsLockWidget({ size }: LockWidgetProps) {
  const lang = useLang();
  const count = useAppSelector((s) => s.notif.items.length);
  if (size === "inline") return <InlineShell icon={<FaIcon icon={faBell} className="size-[calc(var(--u)*14)]" />} text={lang("UI_LOCKW_NOTIF_COUNT", count)} />;
  return <CircleShell top={<FaIcon icon={faBell} className="size-[calc(var(--u)*13)]" />} value={count} />;
}
