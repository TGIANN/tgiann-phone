/* The phone admin panel (tgiann-phone-lib's own page, built into admin/ next to the demo) over the demo page. */

const CLOSE_MESSAGE = "tgiann-admin-demo-close";
let host: HTMLDivElement | null = null;

function close() {
  host?.remove();
  host = null;
  window.removeEventListener("message", onMessage);
}

function onMessage(event: MessageEvent<{ type?: string }>) {
  if (event.data?.type === CLOSE_MESSAGE) close();
}

export function openDemoAdmin() {
  if (host) return;
  host = document.createElement("div");
  host.style.cssText = "position:fixed;inset:0;z-index:2147483000;background:rgba(0,0,0,0.5)";
  const frame = document.createElement("iframe");
  frame.src = "admin/index.html";
  frame.title = "Phone admin panel";
  frame.style.cssText = "width:100%;height:100%;border:0;background:transparent";
  frame.setAttribute("allowtransparency", "true");
  host.appendChild(frame);
  document.body.appendChild(host);
  window.addEventListener("message", onMessage);
  frame.addEventListener("load", () => frame.contentWindow?.focus());
}
