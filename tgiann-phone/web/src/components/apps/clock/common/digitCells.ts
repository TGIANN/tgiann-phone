/* Readouts that change every frame keep each character in a cell of fixed width, so a centered
   time never shifts sideways when a narrow digit (1) replaces a wide one (the font's digits are not tabular here). */

const DIGIT_EM = 0.6;
const SEPARATOR_EM = 0.3;

const cellWidth = (char: string) => `${/\d/.test(char) ? DIGIT_EM : SEPARATOR_EM}em`;

/** Writes `text` into `el` one fixed-width cell per character, touching only the cells that changed. */
export function writeFixedDigits(el: HTMLElement | null, text: string) {
  if (!el) return;
  if (el.childElementCount !== text.length) {
    el.textContent = "";
    for (const char of text) {
      const cell = document.createElement("span");
      cell.style.display = "inline-block";
      cell.style.textAlign = "center";
      cell.style.width = cellWidth(char);
      cell.textContent = char;
      el.appendChild(cell);
    }
    return;
  }
  for (let i = 0; i < text.length; i++) {
    const cell = el.children[i] as HTMLElement;
    if (cell.textContent !== text[i]) {
      cell.textContent = text[i];
      cell.style.width = cellWidth(text[i]);
    }
  }
}
