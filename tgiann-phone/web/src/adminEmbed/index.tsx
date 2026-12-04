import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@/index.css";
import { startBridge } from "@/adminEmbed/bridge";
import SignalEditor from "@/adminEmbed/signal/SignalEditor";

/** A page of the phone admin panel shown inside tgiann-core's panel (?adminEmbed=<page>). The frame is screen tall and
 *  shows its top `h` vh: the body takes that height so fixed layers and menus stay inside the visible part. */
export function startAdminEmbed(page: string, early: MessageEvent[]) {
  startBridge(early);
  const visible = Number(new URLSearchParams(window.location.search).get("h")) || 80;
  const style = document.body.style;
  style.height = `${visible}vh`;
  style.overflow = "hidden";
  style.transform = "translateZ(0)";
  const root = document.getElementById("root")!;
  root.style.height = `${visible}vh`;
  root.style.pointerEvents = "auto";
  createRoot(root).render(<StrictMode>{page === "signal" ? <SignalEditor /> : null}</StrictMode>);
}
