import { Github, Instagram, Linkedin, Mail, Phone, Globe } from "lucide-react";
import type { Social } from "@/types/portfolio";

const items: { key: keyof Social; label: string; icon: typeof Github; href: (v: string) => string }[] = [
  { key: "github", label: "GitHub", icon: Github, href: (v) => v },
  { key: "linkedin", label: "LinkedIn", icon: Linkedin, href: (v) => v },
  { key: "instagram", label: "Instagram", icon: Instagram, href: (v) => v },
  { key: "email", label: "Email", icon: Mail, href: (v) => `mailto:${v}` },
  { key: "phone", label: "Phone", icon: Phone, href: (v) => `tel:${v.replace(/\s+/g, "")}` },
  { key: "website", label: "Website", icon: Globe, href: (v) => v },
];

export function SocialLinks({ social, variant = "pill" }: { social: Social; variant?: "pill" | "row" }) {
  const active = items.filter((i) => social[i.key] && social[i.key]!.trim() !== "");
  if (active.length === 0) return null;

  if (variant === "row") {
    return (
      <ul className="space-y-2">
        {active.map(({ key, label, icon: Icon, href }) => (
          <li key={key}>
            <a
              href={href(social[key]!)}
              target={key === "email" || key === "phone" ? undefined : "_blank"}
              rel="noreferrer"
              className="inline-flex items-center gap-2 text-sm text-muted-foreground transition hover:text-foreground"
            >
              <Icon className="h-4 w-4" />
              <span>{key === "email" || key === "phone" ? social[key] : label}</span>
            </a>
          </li>
        ))}
      </ul>
    );
  }

  return (
    <div className="flex flex-wrap items-center justify-center gap-2">
      {active.map(({ key, label, icon: Icon, href }) => (
        <a
          key={key}
          href={href(social[key]!)}
          target={key === "email" || key === "phone" ? undefined : "_blank"}
          rel="noreferrer"
          aria-label={label}
          className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-4 py-2 text-sm text-foreground shadow-paper transition hover:-translate-y-0.5 hover:shadow-paper-lift"
        >
          <Icon className="h-4 w-4" />
          <span>{label}</span>
        </a>
      ))}
    </div>
  );
}
