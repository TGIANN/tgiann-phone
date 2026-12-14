import { CircleAlert, CircleCheck, CircleX, Hourglass, type LucideIcon } from "lucide-react";
import type { PosStatus } from "@/store/posSlice";

export const POS = {
  body: "#151618",
  screen: "#0f1115",
  green: "#36ff9f",
  greenText: "#0d2419",
  red: "#ff453a",
  amber: "#ff9f0a",
  text50: "rgba(255,255,255,0.5)",
  text70: "rgba(255,255,255,0.7)",
  line: "rgba(255,255,255,0.08)",
  paperInk: "#1c1c1e",
  paperMuted: "#6e6e73",
  paperGreen: "#0e8f52",
  paperRed: "#d70015",
} as const;

/** Mirrors config.billing.pos.timeout; posOpen does not carry it. */

export const POS_LABEL_MAX = 40;

export const POS_STATUS: Record<PosStatus, { icon: LucideIcon; color: string; paper: string; langKey: string }> = {
  paid: { icon: CircleCheck, color: POS.green, paper: POS.paperGreen, langKey: "UI_BILLING_POS_PAID" },
  declined: { icon: CircleX, color: POS.red, paper: POS.paperRed, langKey: "UI_BILLING_POS_DECLINED" },
  expired: { icon: Hourglass, color: POS.amber, paper: POS.paperRed, langKey: "UI_BILLING_POS_EXPIRED" },
  failed: { icon: CircleAlert, color: POS.red, paper: POS.paperRed, langKey: "UI_BILLING_POS_FAILED" },
};

export const isTypingTarget = () => {
  const el = document.activeElement;
  return el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement || (el instanceof HTMLElement && el.isContentEditable);
};

export const isButtonTarget = () => document.activeElement instanceof HTMLButtonElement;
