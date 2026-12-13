import type { Profile } from "@/types/portfolio";

import { Link } from "@tanstack/react-router";

const links = [
  ["home", "Home"],
  ["company", "Company"],
  ["projects", "Projects"],
  ["skills", "Skills"],
  ["writing", "Writing"],
  ["contact", "Contact"],
];

export function Footer({ profile }: { profile: Profile }) {
  return (
    <footer className="relative border-t border-border py-8">
      <div className="mx-auto flex max-w-6xl flex-col px-6 gap-5 md:flex-row md:items-center md:justify-between">
        <div>
          <p className="font-display text-xl tracking-tight text-foreground">
            {profile.shortName}
            <span className="text-primary">.</span>
          </p>
          <p className="mt-1 text-xs text-muted-foreground">{profile.location}</p>
        </div>
        <nav aria-label="Footer navigation">
          <ul className="flex flex-wrap gap-x-5 gap-y-2">
            {links.map(([href, label]) => (
              <li key={href}>
                {href === "writing" ? (
                  <Link
                    to="/blog"
                    className="text-xs text-muted-foreground transition hover:text-foreground"
                  >
                    {label}
                  </Link>
                ) : (
                  <Link
                    to="/"
                    hash={href}
                    className="text-xs text-muted-foreground transition hover:text-foreground"
                  >
                    {label}
                  </Link>
                )}
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </footer>
  );
}
