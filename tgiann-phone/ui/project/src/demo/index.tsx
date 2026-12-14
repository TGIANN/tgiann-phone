import { createRoot } from "react-dom/client";
import { Provider } from "react-redux";
import store from "@/app/store";
import DemoLayer from "@/demo/DemoLayer";
import background from "@/demo/assets/background.webp";
import { DEMO_ACTION_GROUPS } from "@/demo/demoActions";

/** Website demo start: a game screenshot behind the page and the demo overlay in its own root (never part of the
 *  phone's layout). The phone itself opens and boots from its browser mock data like in vite dev. */
export function startDemo() {
  // index.css keeps the page transparent for the game with !important
  document.body.style.setProperty("background", `#111 url("${background}") center / cover no-repeat`, "important");
  // Handle for headless checks of the demo (mock mode only)
  const run = (title: string) => DEMO_ACTION_GROUPS.flatMap((group) => group.actions).find((action) => action.title === title)?.run();
  (window as unknown as { __phoneDemo?: unknown }).__phoneDemo = { store, run };
  const host = document.createElement("div");
  host.id = "demo-root";
  document.body.appendChild(host);
  createRoot(host).render(
    <Provider store={store}>
      <DemoLayer />
    </Provider>
  );
}
