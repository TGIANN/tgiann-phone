import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { useSocialTheme } from "@/components/social/socialTheme";
import ListRow from "@/components/common/ListRow";
import { LIST_INSET } from "@/components/common/listTheme";

interface SettingsRowProps {
  icon: LucideIcon;
  /** Hex icon colour; the circle behind it is the same colour at 14%. */
  color: string;
  title: string;
  /** Muted text on the right (or under the title when `stacked`). */
  value?: ReactNode;
  /** Extra node before the value (badge seal). */
  lead?: ReactNode;
  /** Long values (bio): shown under the title, two lines at most. */
  stacked?: boolean;
  danger?: boolean;
  chevron?: boolean;
  /** Switch in place of the chevron; the row toggles it. */
  toggle?: { on: boolean; onChange: (on: boolean) => void };
  disabled?: boolean;
  onPress?: () => void;
}

/** Social skin of the shared inset-list row. */
export default function SettingsRow({
  icon,
  color,
  title,
  value,
  lead,
  stacked = false,
  danger = false,
  chevron = true,
  toggle,
  disabled,
  onPress,
}: SettingsRowProps) {
  const t = useSocialTheme();
  return (
    <ListRow
      theme={t}
      metrics={LIST_INSET}
      icon={icon}
      iconBg={`${color}24`}
      iconColor={color}
      title={title}
      description={stacked ? value : undefined}
      value={stacked ? undefined : value}
      lead={stacked ? undefined : lead}
      danger={danger}
      chevron={chevron}
      toggle={toggle}
      disabled={disabled}
      onPress={onPress}
    />
  );
}
