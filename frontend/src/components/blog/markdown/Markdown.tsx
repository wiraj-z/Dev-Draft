import ReactMarkdown, { type Components, type Options } from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeHighlight from "rehype-highlight";
import rehypeSlug from "rehype-slug";
import { Link2 } from "lucide-react";
import { CodeBlock } from "./CodeBlock";
import { Equation } from "./Equation";
import { safeUrl } from "./url";
import "./markdown.css";

// Keep currency in existing articles literal. Use $$...$$ for inline math.
const remarkPlugins: Options["remarkPlugins"] = [
  remarkGfm,
  [remarkMath, { singleDollarTextMath: false }],
];
const rehypePlugins: Options["rehypePlugins"] = [
  [rehypeSlug, { prefix: "section-" }],
  rehypeHighlight,
];

function heading(Tag: "h1" | "h2" | "h3" | "h4" | "h5" | "h6"): Components["h1"] {
  return function Heading({ id, children, className }) {
    return (
      <Tag id={id} className={className}>
        {children}
        {id?.startsWith("section-") && (
          <a
            href={`#${id}`}
            className="section-anchor"
            aria-label={`Link to ${id.slice(8).replaceAll("-", " ")}`}
          >
            <Link2 size={17} />
          </a>
        )}
      </Tag>
    );
  };
}

const components: Components = {
  h1: heading("h1"),
  h2: heading("h2"),
  h3: heading("h3"),
  h4: heading("h4"),
  h5: heading("h5"),
  h6: heading("h6"),
  input({ checked }) {
    return <input type="checkbox" aria-label="Task" checked={checked} disabled />;
  },
  img({ src, alt, title }) {
    if (!src) return <span>{alt}</span>;
    // Article URLs come from authors and may point to any HTTP(S) host.
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={src} alt={alt || ""} title={title} loading="lazy" referrerPolicy="no-referrer" />
    );
  },
  table({ children }) {
    return (
      <div className="table-scroll" role="region" aria-label="Table" tabIndex={0}>
        <table>{children}</table>
      </div>
    );
  },
  pre({ node, children }) {
    const code = node?.children[0];
    const classes = code?.type === "element" ? code.properties.className : null;
    const language =
      Array.isArray(classes) && classes.find((c) => String(c).startsWith("language-"));
    if (
      code?.type === "element" &&
      language === "language-math" &&
      code.children[0]?.type === "text"
    ) {
      return <Equation source={code.children[0].value} display />;
    }
    return (
      <CodeBlock language={language ? String(language).slice(9) : "text"}>{children}</CodeBlock>
    );
  },
  code({ children, className }) {
    if (className?.includes("math-inline") && typeof children === "string") {
      return <Equation source={children} />;
    }
    return <code className={className}>{children}</code>;
  },
};

export function Markdown({ content, excerpt = false }: { content: string; excerpt?: boolean }) {
  return (
    <div
      className={
        excerpt ? "line-clamp-3 text-sm leading-relaxed text-muted wrap-anywhere" : "markdown"
      }
    >
      <ReactMarkdown
        remarkPlugins={remarkPlugins}
        rehypePlugins={excerpt ? undefined : rehypePlugins}
        components={excerpt ? undefined : components}
        disallowedElements={excerpt ? ["pre", "table", "img", "input"] : undefined}
        urlTransform={safeUrl}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
