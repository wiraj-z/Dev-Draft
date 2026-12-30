"use client";

import { useEffect, useRef } from "react";

export function Equation({ source, display = false }: { source: string; display?: boolean }) {
  const target = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const element = target.current!;
    element.textContent = source;
    if (source.length > 5000) return;
    let cancelled = false;
    import("./typeset")
      .then(({ typeset }) => {
        if (!cancelled) typeset(source, element, display);
      })
      .catch(() => {
        if (!cancelled) element.textContent = source;
      });
    return () => {
      cancelled = true;
    };
  }, [source, display]);

  return (
    <span className={display ? "block overflow-x-auto" : undefined}>
      <span ref={target} />
    </span>
  );
}
