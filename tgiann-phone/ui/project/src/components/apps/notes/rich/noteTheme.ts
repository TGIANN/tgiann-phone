import type { EditorThemeClasses } from "lexical";

const CHECK_BOX =
  "relative list-none pl-[calc(var(--u)*24)] outline-none before:absolute before:left-0 before:top-[calc(var(--u)*3)] before:size-[calc(var(--u)*15)] before:cursor-pointer before:rounded-full before:border-[calc(var(--u)*1.4)] before:content-['']";

/** Note text in phone units: Notes sizes for Title / Heading / Subheading / Body, round check boxes. */
export const NOTE_THEME: EditorThemeClasses = {
  paragraph: "m-0",
  heading: {
    h1: "m-0 text-[calc(var(--u)*24)] leading-[calc(var(--u)*30)] font-bold",
    h2: "m-0 text-[calc(var(--u)*19)] leading-[calc(var(--u)*25)] font-bold",
    h3: "m-0 text-[calc(var(--u)*16)] leading-[calc(var(--u)*22)] font-semibold",
  },
  quote:
    "m-0 border-l-[calc(var(--u)*3)] border-[#0089ff] pl-[calc(var(--u)*10)] opacity-80",
  list: {
    ul: "m-0 list-disc pl-[calc(var(--u)*18)]",
    ol: "m-0 list-decimal pl-[calc(var(--u)*20)]",
    checklist: "m-0 pl-0",
    listitem: "my-0",
    listitemUnchecked: `${CHECK_BOX} before:border-[#8e8e93]`,
    listitemChecked: `${CHECK_BOX} line-through opacity-55 before:border-[#0089ff] before:bg-[#0089ff] after:absolute after:left-[calc(var(--u)*5.6)] after:top-[calc(var(--u)*5.2)] after:h-[calc(var(--u)*7)] after:w-[calc(var(--u)*4)] after:border-r-[calc(var(--u)*1.7)] after:border-b-[calc(var(--u)*1.7)] after:border-white after:rotate-45 after:content-['']`,
    nested: { listitem: "list-none" },
  },
  text: {
    bold: "font-bold",
    italic: "italic",
    strikethrough: "line-through",
  },
};
