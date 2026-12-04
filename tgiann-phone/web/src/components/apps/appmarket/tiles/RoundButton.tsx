import type { ReactNode } from "react";
import IconButton from "@/components/common/IconButton";
import type { StoreTheme } from "@/components/apps/appmarket/appMarketTheme";

interface RoundButtonProps {
  label: string;
  t: StoreTheme;
  onPress: () => void;
  children: ReactNode;
  /** Red unread dot (bell). */
  dot?: boolean;
}

/** 44u round header control: white in light, raised dark glass in dark (Figma back / more / bell). */
export default function RoundButton({ label, t, onPress, children, dot }: RoundButtonProps) {
  return (
    <IconButton label={label} size={44} onClick={onPress} className="relative" style={{ background: t.button, boxShadow: t.buttonShadow, color: t.text }}>
      {children}
      {dot && <span className="absolute top-[calc(var(--u)*11)] right-[calc(var(--u)*12)] size-[calc(var(--u)*7)] rounded-full bg-[#ff3b30]" style={{ boxShadow: `0 0 0 calc(var(--u) * 1.5) ${t.button}` }} />}
    </IconButton>
  );
}
