import type { ReactNode } from "react";
import { useSocialTheme } from "@/components/social/socialTheme";
import { InsetGroup } from "@/components/common/InsetGroup";
import { LIST_INSET } from "@/components/common/listTheme";

/** Social skin of the shared inset group: caption over a card, hairlines after the icon column. */
export default function SettingsGroup({
  caption,
  children,
}: {
  caption: string;
  children: ReactNode;
}) {
  const t = useSocialTheme();
  return (
    <InsetGroup caption={caption} theme={t} metrics={LIST_INSET}>
      {children}
    </InsetGroup>
  );
}
