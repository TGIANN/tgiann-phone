/* Right click on a text field opens an edit bar (Cut, Copy, Paste, Delete, Select All). Plain DOM so every
 * phone page (phone, apps, lib) can install it without sharing a React copy. NUI pages cannot read the system
 * clipboard, so Paste falls back to what was last cut or copied on this page. */

export interface EditMenuLabels {
  cut: string;
  copy: string;
  paste: string;
  delete: string;
  selectAll: string;
}

type Field = HTMLInputElement | HTMLTextAreaElement;

const TEXT_TYPES = new Set(["text", "search", "email", "url", "tel", "number", "password", ""]);
const MENU_ID = "tgiann-edit-menu";

let buffer = "";

function fieldOf(target: EventTarget | null): Field | null {
  if (target instanceof HTMLTextAreaElement) return target;
  if (target instanceof HTMLInputElement && TEXT_TYPES.has(target.type)) return target;
  return null;
}

function selectionOf(field: Field) {
  const start = field.selectionStart ?? 0;
  const end = field.selectionEnd ?? 0;
  return { start, end, text: field.value.slice(start, end) };
}

function copyOut(text: string) {
  buffer = text;
  const helper = document.createElement("textarea");
  helper.value = text;
  helper.style.cssText = "position:fixed;opacity:0;pointer-events:none;";
  document.body.appendChild(helper);
  // execCommand copies only from a focused selection; the field gets its focus back
  const previous = document.activeElement;
  helper.focus({ preventScroll: true });
  helper.select();
  document.execCommand("copy");
  helper.remove();
  if (previous instanceof HTMLElement) previous.focus({ preventScroll: true });
}

function insert(field: Field, text: string) {
  field.focus();
  if (!document.execCommand("insertText", false, text)) {
    const { start, end } = selectionOf(field);
    field.setRangeText(text, start, end, "end");
    field.dispatchEvent(new Event("input", { bubbles: true }));
  }
}

async function readClipboard(): Promise<string> {
  try {
    const text = await navigator.clipboard?.readText();
    if (text) return text;
  } catch {
    /* NUI has no clipboard read permission */
  }
  return buffer;
}

function close() {
  document.getElementById(MENU_ID)?.remove();
}

function open(field: Field, x: number, y: number, labels: EditMenuLabels) {
  close();
  const { text } = selectionOf(field);
  const readOnly = field.readOnly || field.disabled;
  const secret = field instanceof HTMLInputElement && field.type === "password";
  const actions: { label: string; enabled: boolean; run: () => void | Promise<void> }[] = [
    {
      label: labels.cut,
      enabled: !!text && !readOnly && !secret,
      run: () => {
        copyOut(text);
        insert(field, "");
      },
    },
    { label: labels.copy, enabled: !!text && !secret, run: () => copyOut(text) },
    {
      label: labels.paste,
      enabled: !readOnly,
      run: async () => {
        const value = await readClipboard();
        if (value) insert(field, value);
      },
    },
    { label: labels.delete, enabled: !!text && !readOnly, run: () => insert(field, "") },
    {
      label: labels.selectAll,
      enabled: field.value.length > 0 && text.length < field.value.length,
      run: () => {
        field.focus();
        field.select();
      },
    },
  ];

  const menu = document.createElement("div");
  menu.id = MENU_ID;
  menu.setAttribute("role", "menu");
  menu.style.cssText = [
    "position:fixed",
    "z-index:2147483647",
    "display:flex",
    "align-items:stretch",
    "border-radius:calc(var(--u, 1px) * 12)",
    "background:#262628",
    "box-shadow:0 calc(var(--u, 1px) * 8) calc(var(--u, 1px) * 24) rgba(0,0,0,0.35)",
    "overflow:hidden",
    "font-family:inherit",
    "user-select:none",
  ].join(";");

  for (const action of actions.filter((a) => a.enabled)) {
    const button = document.createElement("button");
    button.type = "button";
    button.setAttribute("role", "menuitem");
    button.textContent = action.label;
    button.style.cssText = [
      "all:unset",
      "cursor:pointer",
      "padding:0 calc(var(--u, 1px) * 12)",
      "height:calc(var(--u, 1px) * 38)",
      "display:flex",
      "align-items:center",
      "color:#ffffff",
      "font-size:calc(var(--u, 1px) * 14)",
      "font-weight:500",
      "white-space:nowrap",
      "border-left:1px solid rgba(255,255,255,0.12)",
    ].join(";");
    button.addEventListener("mouseenter", () => (button.style.background = "rgba(255,255,255,0.1)"));
    button.addEventListener("mouseleave", () => (button.style.background = ""));
    button.addEventListener("mousedown", (e) => e.preventDefault());
    button.addEventListener("click", () => {
      close();
      void action.run();
    });
    menu.appendChild(button);
  }
  const first = menu.firstElementChild as HTMLElement | null;
  if (!first) return;
  first.style.borderLeft = "none";

  document.body.appendChild(menu);
  const rect = menu.getBoundingClientRect();
  const left = Math.min(Math.max(4, x - rect.width / 2), window.innerWidth - rect.width - 4);
  const top = y - rect.height - 10 >= 4 ? y - rect.height - 10 : y + 14;
  menu.style.left = `${left}px`;
  menu.style.top = `${top}px`;
}

/** Installs the edit bar on this page; `labels` is read on every open so a language change applies. */
export function installEditMenu(labels: () => EditMenuLabels) {
  const onContext = (e: MouseEvent) => {
    const field = fieldOf(e.target);
    if (!field) return close();
    e.preventDefault();
    open(field, e.clientX, e.clientY, labels());
  };
  const onDown = (e: Event) => {
    const menu = document.getElementById(MENU_ID);
    if (menu && !menu.contains(e.target as Node)) close();
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.key === "Escape") close();
  };
  const onCopy = () => {
    const field = fieldOf(document.activeElement);
    if (field) buffer = selectionOf(field).text || buffer;
  };
  document.addEventListener("contextmenu", onContext);
  document.addEventListener("pointerdown", onDown, true);
  document.addEventListener("keydown", onKey, true);
  document.addEventListener("copy", onCopy);
  document.addEventListener("cut", onCopy);
  window.addEventListener("blur", close);
  document.addEventListener("scroll", close, true);
  return () => {
    close();
    document.removeEventListener("contextmenu", onContext);
    document.removeEventListener("pointerdown", onDown, true);
    document.removeEventListener("keydown", onKey, true);
    document.removeEventListener("copy", onCopy);
    document.removeEventListener("cut", onCopy);
    window.removeEventListener("blur", close);
    document.removeEventListener("scroll", close, true);
  };
}
