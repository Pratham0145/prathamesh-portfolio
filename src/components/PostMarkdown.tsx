import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";

const components: Components = {
  a: ({ href, title, children }) =>
    title === "cite" ? (
      <sup className="cite">
        <a href={href} target="_blank" rel="noreferrer">
          {children}
        </a>
      </sup>
    ) : (
      <a
        href={href}
        title={title}
        {...(href?.startsWith("http") ? { target: "_blank", rel: "noreferrer" } : {})}
      >
        {children}
      </a>
    ),
  img: ({ src, alt }) => (
    <img src={typeof src === "string" ? src : undefined} alt={alt ?? ""} loading="lazy" />
  ),
  table: ({ children }) => (
    <div className="table-scroll">
      <table>{children}</table>
    </div>
  ),
};

export function PostMarkdown({ body }: { body: string }) {
  return (
    <div className="prose-paper">
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
        {body}
      </ReactMarkdown>
    </div>
  );
}
