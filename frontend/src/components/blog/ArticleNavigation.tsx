"use client";

import { useEffect, useRef, useState } from "react";

export function ArticleNavigation() {
  const progress = useRef<HTMLDivElement>(null);
  const [headings, setHeadings] = useState<HTMLElement[]>([]);
  const [active, setActive] = useState("");

  useEffect(() => {
    const body = progress.current?.closest("main")?.querySelector("#article-body");
    if (!body) return;
    const sections = Array.from(body.querySelectorAll<HTMLElement>('[id^="section-"]')).filter(
      (section) => section.textContent.trim(),
    );
    setHeadings(sections);

    const measure = () => {
      const { top, height } = body.getBoundingClientRect();
      const distance = height - window.innerHeight + 96;
      const fraction = distance <= 0 ? 1 : Math.max(0, Math.min(1, (96 - top) / distance));
      if (progress.current) progress.current.style.transform = `scaleX(${fraction})`;
      let current = sections[0];
      for (const section of sections) {
        if (section.getBoundingClientRect().top > 115) break;
        current = section;
      }
      setActive((fraction === 1 && distance > 0 ? sections.at(-1) : current)?.id ?? "");
    };

    const observer = new ResizeObserver(measure);
    observer.observe(body);
    window.addEventListener("scroll", measure, { passive: true });
    window.addEventListener("resize", measure);
    measure();
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", measure);
      window.removeEventListener("resize", measure);
    };
  }, []);

  return (
    <>
      <div
        ref={progress}
        aria-hidden
        style={{ transform: "scaleX(0)" }}
        className="fixed inset-x-0 top-0 z-50 h-0.5 origin-left bg-brand-500"
      />
      {headings.length > 0 && (
        <nav
          aria-label="Table of contents"
          className="order-1 mx-auto w-full max-w-3xl border-b border-border pb-5"
        >
          <h2 className="mb-3 text-sm font-medium">On this page</h2>
          <ul className="max-h-[min(40dvh,24rem)] overflow-y-auto">
            {headings.map((section) => (
              <li key={section.id}>
                <a
                  className="block border-l border-border py-1.5 pr-2 text-sm wrap-anywhere text-muted hover:text-foreground aria-[current]:border-brand-500 aria-[current]:text-brand-200"
                  style={{ paddingLeft: 12 + Math.max(0, Number(section.tagName[1]) - 2) * 12 }}
                  href={`#${section.id}`}
                  aria-current={active === section.id ? "location" : undefined}
                >
                  {section.textContent}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </>
  );
}
