import { useEffect, useRef, useState, type CSSProperties } from "react";
import { toolSlug } from "@/lib/toolAliases";
import { bundledToolIcon } from "@/lib/toolIcons";
import { customLogoFile } from "@/lib/customLogos";

/** Bundled icon first, custom file second, CDN third, two-letter badge when none works. */
export function SkillLogo({ name, className = "h-5 w-5" }: { name: string; className?: string }) {
  const bundled = bundledToolIcon(name);
  const file = customLogoFile(name);
  const slug = toolSlug(name);
  const [failed, setFailed] = useState(false);
  const ref = useRef<HTMLImageElement>(null);

  useEffect(() => {
    const img = ref.current;
    if (img?.complete && img.naturalWidth === 0) setFailed(true);
  }, [slug]);

  if (bundled) {
    return (
      <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"
        className={`tool-svg shrink-0 ${className}`}
        style={{ "--tool-color": bundled.color } as CSSProperties}>
        <path d={bundled.path} fillRule={bundled.evenodd ? "evenodd" : undefined} />
      </svg>
    );
  }
  if (file) {
    return <img src={file} alt="" aria-hidden loading="lazy" decoding="async" className={`tool-logo shrink-0 ${className}`} />;
  }
  if (!slug || failed) {
    return (
      <span className={`inline-flex shrink-0 items-center justify-center rounded-md border border-muted-foreground/40 px-1 text-[9px] font-semibold text-muted-foreground ${className}`} aria-hidden>
        {name.slice(0, 2).toUpperCase()}
      </span>
    );
  }
  return (
    <img ref={ref} src={`https://cdn.simpleicons.org/${slug}`} alt="" aria-hidden loading="lazy" decoding="async"
      onError={() => setFailed(true)} className={`tool-logo shrink-0 ${className}`} />
  );
}