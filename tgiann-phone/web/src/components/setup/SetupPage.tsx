import type { ReactNode } from "react";
import { ChevronLeft, type LucideIcon } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/app/hooks";
import { useLang } from "@/hooks/useLang";
import { useSettingsTheme } from "@/components/apps/settings/theme";
import IconButton from "@/components/common/IconButton";
import { goBack, stepBefore } from "@/components/setup/setupNav";
import { usePageStep } from "@/components/setup/stepContext";
import { PrimaryButton, SecondaryButton, SETUP_ACCENT, type SetupAction } from "@/components/setup/SetupButton";
import { cn } from "@/lib/utils";

interface SetupPageProps {
  icon?: LucideIcon;
  iconBg?: string;
  title: string;
  subtitle?: ReactNode;
  children?: ReactNode;
  /** Muted line above the footer buttons. */
  note?: ReactNode;
  primary?: SetupAction;
  secondary?: SetupAction;
  /** Body fills the free height (lists); otherwise it sits under the title. */
  fill?: boolean;
  /** Header block centered in the free height (closing pages). */
  centered?: boolean;
}

/** Setup page layout: back row, glyph tile, title, subtitle, body, pinned footer. */
export default function SetupPage({ icon: Icon, iconBg = SETUP_ACCENT, title, subtitle, children, note, primary, secondary, fill = false, centered = false }: SetupPageProps) {
  const dispatch = useAppDispatch();
  const t = useSettingsTheme();
  const lang = useLang();
  const pageStep = usePageStep();
  const canBack = useAppSelector((s) => stepBefore(s.setup, pageStep) !== null);

  return (
    <div className="flex size-full flex-col">
      <div className="mt-[calc(var(--u)*54)] flex h-[calc(var(--u)*44)] shrink-0 items-center px-[calc(var(--u)*16)]">
        {canBack && (
          <IconButton label={lang("UI_SETUP_BACK")} size={36} bg={t.card} color={t.text} side="right" onClick={() => dispatch(goBack(pageStep))}>
            <ChevronLeft className="size-[calc(var(--u)*22)]" strokeWidth={2.2} />
          </IconButton>
        )}
      </div>
      <div className={cn("flex min-h-0 flex-1 flex-col items-center px-[calc(var(--u)*24)]", centered ? "justify-center pb-[calc(var(--u)*90)]" : "pt-[calc(var(--u)*6)]")}>
        {Icon && (
          <span
            className="flex size-[calc(var(--u)*64)] shrink-0 items-center justify-center rounded-[calc(var(--u)*18)] text-white shadow-[0_calc(var(--u)*6)_calc(var(--u)*18)_rgba(0,0,0,0.16)]"
            style={{ backgroundColor: iconBg, backgroundImage: "linear-gradient(180deg, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0) 100%)" }}
          >
            <Icon className="size-[calc(var(--u)*32)]" strokeWidth={2} />
          </span>
        )}
        <h1 className={cn("text-center text-[calc(var(--u)*30)] leading-[calc(var(--u)*36)] font-bold tracking-[calc(var(--u)*-0.4)]", Icon && "mt-[calc(var(--u)*20)]")} style={{ color: t.text }}>
          {title}
        </h1>
        {subtitle && (
          <p className="mt-[calc(var(--u)*8)] max-w-[calc(var(--u)*310)] text-center text-[calc(var(--u)*15)] leading-[calc(var(--u)*21)]" style={{ color: t.muted }}>
            {subtitle}
          </p>
        )}
        {children && <div className={cn("mt-[calc(var(--u)*28)] flex w-full flex-col", fill && "min-h-0 flex-1")}>{children}</div>}
      </div>
      {(primary || secondary || note) && (
        <div className="flex shrink-0 flex-col items-center gap-[calc(var(--u)*6)] px-[calc(var(--u)*24)] pt-[calc(var(--u)*12)] pb-[calc(var(--u)*30)]">
          {note && (
            <p className="max-w-[calc(var(--u)*310)] pb-[calc(var(--u)*6)] text-center text-[calc(var(--u)*13)] leading-[calc(var(--u)*18)]" style={{ color: t.muted }}>
              {note}
            </p>
          )}
          {primary && <PrimaryButton {...primary} />}
          {secondary && <SecondaryButton {...secondary} />}
        </div>
      )}
    </div>
  );
}
