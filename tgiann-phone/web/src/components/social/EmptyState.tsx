import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { useSocialTheme } from "@/components/social/socialTheme";
import CommonEmptyState from "@/components/common/EmptyState";

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  desc?: string;
  action?: ReactNode;
  className?: string;
}

/** Social skin of the shared empty state. */
export default function EmptyState({ icon, title, desc, action, className }: EmptyStateProps) {
  const t = useSocialTheme();
  return <CommonEmptyState icon={icon} title={title} desc={desc} action={action} className={className} theme={{ chip: t.chip, text: t.text, muted: t.muted }} />;
}
