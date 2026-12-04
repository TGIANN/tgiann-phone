import type { ReactNode } from "react";
import { useLang } from "@/hooks/useLang";
import SocialTopBar, { SOCIAL_TOPBAR_H } from "@/components/social/SocialTopBar";
import { useSocialTheme } from "@/components/social/socialTheme";
import type { SocialAuthBrand } from "@/components/social/auth/authTypes";

interface AuthPageProps {
  brand: SocialAuthBrand;
  title: string;
  description?: ReactNode;
  onBack?: () => void;
  children?: ReactNode;
  /** Pinned under the scrolling body (main action). */
  footer?: ReactNode;
}

/** Sign-in screen shell: back bar, the app mark, title and lead, a scrolling form and a pinned action. */
export default function AuthPage({ brand, title, description, onBack, children, footer }: AuthPageProps) {
  const lang = useLang();
  const t = useSocialTheme();
  const { Mark } = brand;
  return (
    <div className="absolute inset-0 flex flex-col" style={{ background: t.bg }}>
      <div className="ph-scroll min-h-0 flex-1 overflow-y-auto px-[calc(var(--u)*24)] pb-[calc(var(--u)*24)]" style={{ paddingTop: `calc(var(--u) * ${SOCIAL_TOPBAR_H + 12})` }}>
        <Mark color={t.accent} className="size-[calc(var(--u)*40)]" />
        <h1 className="mt-[calc(var(--u)*18)] text-[calc(var(--u)*26)] leading-[calc(var(--u)*32)] font-bold tracking-[-0.01em] text-balance" style={{ color: t.text }}>
          {title}
        </h1>
        {description && (
          <p className="mt-[calc(var(--u)*8)] text-[calc(var(--u)*15)] leading-[calc(var(--u)*21)] text-pretty" style={{ color: t.muted }}>
            {description}
          </p>
        )}
        {children && <div className="mt-[calc(var(--u)*28)]">{children}</div>}
      </div>
      {footer && <div className="flex flex-col gap-[calc(var(--u)*8)] px-[calc(var(--u)*24)] pt-[calc(var(--u)*8)] pb-[calc(var(--u)*34)]">{footer}</div>}
      <SocialTopBar title="" onBack={onBack} backLabel={lang("UI_SOCIAL_BACK")} />
    </div>
  );
}
