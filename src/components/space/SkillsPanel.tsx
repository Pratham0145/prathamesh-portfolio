import { useEffect, type CSSProperties } from "react";
import { pauseSmoothScroll } from "@/lib/smoothScroll";
import { skillToken } from "@/lib/layers";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { SkillLogo } from "../SkillLogo";

interface Group {
  group: string;
  items: string[];
}

/** Every skill by category, as real text; with `logos` each has its logo (a text badge when there is none). */
export function SkillsList({ groups, logos = true }: { groups: Group[]; logos?: boolean }) {
  return (
    <div className="grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
      {groups.map((group, i) => (
        <div key={group.group}>
          <h3 className="eyebrow" style={{ color: `var(${skillToken(i)})` } as CSSProperties}>
            {group.group}
          </h3>
          <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-3">
            {group.items.map((name) => (
              <li key={name} className="group inline-flex items-center gap-2 text-sm">
                {logos && <SkillLogo name={name} className="h-5 w-5 text-[8px]" />}
                {name}
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

/** The "View all skills" panel: the whole list over the scene. The page holds still while it is open. */
export function SkillsPanel({
  groups,
  open,
  onClose,
}: {
  groups: Group[];
  open: boolean;
  onClose: () => void;
}) {
  useEffect(() => {
    if (!open) return;
    pauseSmoothScroll(true);
    return () => pauseSmoothScroll(false);
  }, [open]);
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent
        data-lenis-prevent
        data-skills-panel
        aria-describedby={undefined}
        className="max-h-[88vh] w-[calc(100%-2rem)] max-w-4xl overflow-y-auto rounded-lg border-border bg-card p-6 text-foreground md:p-8"
      >
        <DialogTitle className="text-2xl uppercase leading-none">All skills</DialogTitle>
        <div className="mt-4">
          <SkillsList groups={groups} />
        </div>
      </DialogContent>
    </Dialog>
  );
}
