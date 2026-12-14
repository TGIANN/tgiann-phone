// The phone, or a page of the phone admin panel inside tgiann-core's panel (?adminEmbed=<page>). Picked before
// anything else loads: the embed must not start the phone's store, NUI listeners or its "UI loaded" handshake.
const adminEmbed = new URLSearchParams(window.location.search).get("adminEmbed");
if (adminEmbed) {
  // The panel posts the first values on the frame's load event, before the lazy chunk is in: keep them for it
  const early: MessageEvent[] = [];
  const keep = (event: MessageEvent) => void early.push(event);
  window.addEventListener("message", keep);
  void import("@/adminEmbed").then(({ startAdminEmbed }) => {
    window.removeEventListener("message", keep);
    startAdminEmbed(adminEmbed, early);
  });
} else void import("@/phoneMain");
