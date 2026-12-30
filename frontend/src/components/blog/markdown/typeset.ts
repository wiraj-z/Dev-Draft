import katex from "katex";
import "katex/dist/katex.min.css";

export function typeset(source: string, element: HTMLElement, displayMode: boolean) {
  katex.render(source, element, {
    displayMode,
    trust: false,
    strict: "error",
    throwOnError: true,
    maxExpand: 500,
    maxSize: 10,
  });
}
