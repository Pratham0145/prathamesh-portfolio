import { useEffect, useRef, useState, type CSSProperties } from "react";
import { toolLogo } from "@/lib/toolLogo";

/** Bundled Simple Icon first, then a custom icon or file, then the Simple Icons CDN, then a two-letter badge. */
export function SkillLogo({ name, className = "h-5 w-5" }: { name: string; className?: string }) {
  const logo = toolLogo(name);
  const slug = logo.kind === "cdn" ? logo.slug : null;
  const [failed, setFailed] = useState(false);
  const ref = useRef<HTMLImageElement>(null);

  useEffect(() => {
    const img = ref.current;
    if (img?.complete && img.naturalWidth === 0) setFailed(true);
  }, [slug]);

  if (logo.kind === "path") {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="currentColor"
        aria-hidden="true"
        className={`tool-svg shrink-0 ${className}`}
        style={{ "--tool-color": logo.color } as CSSProperties}
      >
        <path d={logo.path} fillRule={logo.evenodd ? "evenodd" : undefined} />
      </svg>
    );
  }
  if (logo.kind === "file" && !logo.whiteBase) {
    return (
      <span
        aria-hidden
        className={`tool-mask shrink-0 ${className}`}
        style={{ "--logo": `url("${logo.src}")` } as CSSProperties}
      />
    );
  }
  if (logo.kind === "file") {
    return (
      <img
        src={logo.src}
        alt=""
        aria-hidden
        loading="lazy"
        decoding="async"
        className={`tool-logo shrink-0 ${className}`}
      />
    );
  }
  if (logo.kind === "badge" || failed) {
    return (
      <span
        className={`inline-flex shrink-0 items-center justify-center rounded-md border border-muted-foreground/40 px-1 text-[9px] font-semibold text-muted-foreground ${className}`}
        aria-hidden
      >
        {name.slice(0, 2).toUpperCase()}
      </span>
    );
  }
  return (
    <img
      ref={ref}
      src={`https://cdn.simpleicons.org/${logo.slug}`}
      alt=""
      aria-hidden
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
      className={`tool-logo shrink-0 ${className}`}
    />
  );
}
