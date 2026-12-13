import { useEffect, useRef, type CSSProperties } from "react";
import type { Project } from "@/types/portfolio";
import { pauseSmoothScroll } from "@/lib/smoothScroll";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { ProjectCard } from "../ProjectCard";

/** The detail panel a project stop opens: the project's full card over the scene. The page holds still while it is open. */
export function ProjectPanel({
  project,
  index,
  tint,
  onClose,
}: {
  project: Project | null;
  index: number;
  /** The stop's hue, as a CSS color. */
  tint: string;
  onClose: () => void;
}) {
  const open = project !== null;
  const returnFocus = useRef<HTMLElement | null>(null);
  useEffect(() => {
    if (!open) return;
    pauseSmoothScroll(true);
    return () => pauseSmoothScroll(false);
  }, [open]);
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      {project && (
        <DialogContent
          onOpenAutoFocus={() => {
            returnFocus.current =
              document.activeElement instanceof HTMLElement ? document.activeElement : null;
          }}
          onCloseAutoFocus={(event) => {
            if (returnFocus.current?.isConnected) {
              event.preventDefault();
              returnFocus.current.focus();
            }
          }}
          data-lenis-prevent
          data-project-panel={project.id}
          aria-describedby={undefined}
          style={{ "--primary": tint, "--ring": tint } as CSSProperties}
          className="max-h-[88vh] w-[calc(100%-2rem)] max-w-4xl overflow-y-auto rounded-lg border-border bg-card p-0 text-foreground"
        >
          <DialogTitle className="sr-only">{project.title}</DialogTitle>
          <ProjectCard project={project} index={index} />
        </DialogContent>
      )}
    </Dialog>
  );
}
