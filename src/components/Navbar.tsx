import { useEffect, useState } from "react";
import { Link, useLocation } from "@tanstack/react-router";
import { Download, Menu, X } from "lucide-react";
import { projects } from "@/lib/content";
import { moreProjects } from "@/lib/moreProjects";

const links = [
  { id: "home", label: "Home" },
  { id: "company", label: "Company" },
  { id: "projects", label: "Projects" },
  { id: "skills", label: "Skills" },
  ...(moreProjects(projects).length ? [{ id: "more-projects", label: "More projects" }] : []),
  { id: "writing", label: "Writing" },
  { id: "contact", label: "Contact" },
];

export function Navbar({ shortName, resume }: { shortName: string; resume: string }) {
  const [scrolled, setScrolled] = useState(false);
  const [active, setActive] = useState("home");
  const [open, setOpen] = useState(false);
  const onBlog = useLocation({ select: (l) => l.pathname.startsWith("/blog") });
  const current = onBlog ? "writing" : active;

  useEffect(() => {
    // The current link is the last section whose top has reached the middle of the window (stop screens overlap a little).
    const onScroll = () => {
      setScrolled(window.scrollY > 12);
      const middle = window.innerHeight * 0.5;
      let id: string | null = null;
      for (const link of links) {
        const element = document.getElementById(link.id);
        if (element && element.getBoundingClientRect().top <= middle) id = link.id;
      }
      if (id) setActive(id);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const linkCls = (id: string) =>
    `text-xs font-medium tracking-[0.2em] uppercase transition ${current === id ? "text-foreground" : "text-muted-foreground hover:text-foreground"}`;

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-all ${scrolled || open ? "border-b border-border bg-background/80 backdrop-blur-md" : ""}`}
    >
      <nav className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
        <Link to="/" hash="home" className="font-display text-lg tracking-tight text-foreground">
          {shortName}
          <span className="text-primary">.</span>
        </Link>
        <ul className="hidden items-center gap-4 lg:flex xl:gap-6">
          {links.map((l) => (
            <li key={l.id} className="relative">
              <NavLink id={l.id} className={linkCls(l.id)} current={current === l.id}>
                {l.label}
              </NavLink>
              {current === l.id && (
                <span className="absolute -bottom-1.5 left-0 h-px w-full bg-primary" />
              )}
            </li>
          ))}
        </ul>
        <div className="flex items-center gap-2">
          <a
            href={resume}
            download
            className="hidden items-center gap-2 rounded-full border border-foreground/80 px-4 py-2 text-xs font-medium tracking-widest text-foreground transition hover:bg-foreground hover:text-background sm:inline-flex"
          >
            <Download className="h-3.5 w-3.5" /> RESUME
          </a>
          <button
            onClick={() => setOpen((o) => !o)}
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            className="rounded-md p-2 text-foreground lg:hidden"
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </nav>
      {open && (
        <ul className="space-y-1 border-t border-border px-6 pb-6 pt-3 lg:hidden">
          {links.map((l) => (
            <li key={l.id}>
              <NavLink
                id={l.id}
                onClick={() => setOpen(false)}
                className={`block py-2 ${linkCls(l.id)}`}
                current={current === l.id}
              >
                {l.label}
              </NavLink>
            </li>
          ))}
          <li className="pt-3">
            <a
              href={resume}
              download
              className="inline-flex items-center gap-2 rounded-full border border-foreground/80 px-4 py-2 text-xs font-medium tracking-widest text-foreground"
            >
              <Download className="h-3.5 w-3.5" /> DOWNLOAD RESUME
            </a>
          </li>
        </ul>
      )}
    </header>
  );
}

function NavLink({
  id,
  className,
  current,
  onClick,
  children,
}: {
  id: string;
  className: string;
  current: boolean;
  onClick?: () => void;
  children: string;
}) {
  const aria = current ? ("true" as const) : undefined;
  if (id === "writing")
    return (
      <Link to="/blog" className={className} aria-current={aria} onClick={onClick}>
        {children}
      </Link>
    );
  return (
    <Link to="/" hash={id} className={className} aria-current={aria} onClick={onClick}>
      {children}
    </Link>
  );
}
