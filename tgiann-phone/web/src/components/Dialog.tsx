import type { ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useAnim } from "@/lib/anim";
import { useAppTheme } from "@/components/appTheme";
import { cn } from "@/lib/utils";

export interface DialogAction {
  label: string;
  onPress: () => void;
  /** Highlighted default action. */
  bold?: boolean;
  danger?: boolean;
  disabled?: boolean;
}

interface DialogProps {
  open: boolean;
  title: string;
  message?: string;
  /** Custom content under the message (inputs etc.). */
  children?: ReactNode;
  actions: DialogAction[];
  /** Backdrop tap. */
  onClose?: () => void;
  /** App skin key from `registerAppTheme`, else the settings theme. */
  theme?: string;
  /** Stacks the actions. */
  vertical?: boolean;
}

/** centered alert. Fills the nearest positioned ancestor (render inside the screen). */
export default function Dialog({ open, title, message, children, actions, onClose, theme, vertical = false }: DialogProps) {
  const t = useAppTheme(theme);
  const anim = useAnim();

  return (
    <AnimatePresence>
      {open && (
        <div key="dialog" className="absolute inset-0 z-40 flex items-center justify-center p-[calc(var(--u)*32)]">
          <motion.button {...anim.scrim} className="absolute inset-0 cursor-default bg-black/30" onClick={onClose} />
          <motion.div {...anim.alertPop} className="relative w-[calc(var(--u)*280)] overflow-hidden rounded-[calc(var(--u)*16)]" style={{ background: t.bg }}>
            <div className="flex flex-col items-center gap-[calc(var(--u)*8)] p-[calc(var(--u)*18)] pb-[calc(var(--u)*16)] text-center">
              <p className="text-[calc(var(--u)*16)] font-semibold" style={{ color: t.text }}>
                {title}
              </p>
              {message && (
                <p className="text-[calc(var(--u)*13)] leading-[calc(var(--u)*18)]" style={{ color: t.muted }}>
                  {message}
                </p>
              )}
              {children}
            </div>
            <div className={vertical ? "flex flex-col" : "flex"} style={{ borderTop: `1px solid ${t.divider}` }}>
              {actions.map((action, i) => (
                <button
                  key={action.label}
                  onClick={action.onPress}
                  disabled={action.disabled}
                  className={cn("h-[calc(var(--u)*44)] cursor-pointer text-[calc(var(--u)*15)] transition duration-150 active:opacity-60 disabled:cursor-default disabled:opacity-40", vertical ? "w-full flex-none" : "flex-1")}
                  style={{
                    color: action.danger ? "#ff453a" : t.accent,
                    fontWeight: action.bold ? 600 : 400,
                    borderLeft: !vertical && i > 0 ? `1px solid ${t.divider}` : undefined,
                    borderTop: vertical && i > 0 ? `1px solid ${t.divider}` : undefined,
                  }}
                >
                  {action.label}
                </button>
              ))}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
