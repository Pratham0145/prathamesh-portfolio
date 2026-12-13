import { Link } from "@tanstack/react-router";
import { splitPostTags } from "@/lib/contentUtils";
import { SkillLogo } from "./SkillLogo";

export function PostTags({ tags, compact = false }: { tags: string[]; compact?: boolean }) {
  const { tools, topics } = splitPostTags(tags);
  const chip = `group inline-flex items-center gap-1.5 rounded-full border border-border px-2.5 py-1 ${compact ? "text-[11px]" : "text-xs"} text-muted-foreground transition hover:border-primary/50 hover:text-foreground`;
  const label = "mr-1 text-[9px] font-medium uppercase tracking-[0.2em] text-muted-foreground";
  return (
    <div className="space-y-2.5">
      {tools.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className={label}>Tools</span>
          {tools.map((tag) => (
            <Link
              key={tag}
              to="/blog"
              search={{ tag }}
              className={chip}
              aria-label={`Filter writing by ${tag}`}
            >
              <SkillLogo name={tag} className="h-3 w-3 text-[6px]" />
              {tag}
            </Link>
          ))}
        </div>
      )}
      {topics.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className={label}>Topics</span>
          {topics.map((tag) => (
            <Link
              key={tag}
              to="/blog"
              search={{ tag }}
              className={chip}
              aria-label={`Filter writing by ${tag}`}
            >
              {tag}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
