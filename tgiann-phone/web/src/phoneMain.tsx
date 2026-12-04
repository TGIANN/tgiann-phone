import "@/demo/demoStorage";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { Provider } from "react-redux";
import store from "@/app/store";
import App from "@/App";
import "@/index.css";
import { installEditMenu } from "@lib-shared/input/editMenu";

installEditMenu(() => {
  const dict = store.getState().lang.dict;
  return {
    cut: dict.UI_EDIT_CUT ?? "Cut",
    copy: dict.UI_EDIT_COPY ?? "Copy",
    paste: dict.UI_EDIT_PASTE ?? "Paste",
    delete: dict.UI_EDIT_DELETE ?? "Delete",
    selectAll: dict.UI_EDIT_SELECT_ALL ?? "Select All",
  };
});

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Provider store={store}>
      <App />
    </Provider>
  </StrictMode>
);

// Website demo overlay (package panel, background); `?demo` shows it in vite dev. Inline check: the game build drops the chunk
if (import.meta.env.MODE === "demo" || (import.meta.env.DEV && window.location.search.includes("demo"))) {
  import("@/demo").then(({ startDemo }) => setTimeout(startDemo, 0));
}
