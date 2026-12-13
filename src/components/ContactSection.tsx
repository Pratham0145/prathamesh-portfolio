import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, Check, Copy, Download, Github, Linkedin, Mail } from "lucide-react";
import type { Profile } from "@/types/portfolio";
import { Reveal } from "./Reveal";

export function ContactSection({ profile }: { profile: Profile }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const email = profile.social.email;

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  const copyEmail = async () => {
    if (!email) return;
    try {
      await navigator.clipboard.writeText(email);
      setCopied(true);
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <section id="contact" className="mx-auto max-w-5xl px-6 py-28">
      <Reveal>
        <p className="eyebrow mb-6">— Contact</p>
        <h2 className="max-w-3xl text-4xl tracking-tight md:text-6xl">
          Let's build something that thinks
        </h2>
        <p className="mt-5 text-lg text-muted-foreground">
          Open to AI / agent / ML roles and interesting problems
        </p>
      </Reveal>
      {email && (
        <Reveal delay={100}>
          <div className="mt-10 flex flex-col gap-3 sm:flex-row">
            <a
              href={`mailto:${email}`}
              className="inline-flex min-w-0 items-center justify-center gap-3 rounded-full bg-primary px-6 py-4 text-sm font-medium text-primary-foreground shadow-paper transition hover:-translate-y-0.5 hover:shadow-paper-lift sm:px-8"
            >
              <Mail className="h-5 w-5 shrink-0" />
              <span className="truncate">{email}</span>
            </a>
            <button
              type="button"
              onClick={copyEmail}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full border border-border bg-card px-6 py-4 text-sm font-medium text-foreground transition hover:-translate-y-0.5 hover:shadow-paper"
              aria-live="polite"
            >
              {copied ? <Check className="h-4 w-4 text-primary" /> : <Copy className="h-4 w-4" />}
              {copied ? "Copied" : "Copy email"}
            </button>
          </div>
        </Reveal>
      )}
      <Reveal delay={180}>
        <div className="mt-6 flex flex-wrap gap-3">
          {profile.social.linkedin && (
            <a
              href={profile.social.linkedin}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-full border border-border px-5 py-3 text-sm text-foreground transition hover:-translate-y-0.5 hover:bg-card"
            >
              <Linkedin className="h-4 w-4" /> LinkedIn <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
          )}
          {profile.social.github && (
            <a
              href={profile.social.github}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-full border border-border px-5 py-3 text-sm text-foreground transition hover:-translate-y-0.5 hover:bg-card"
            >
              <Github className="h-4 w-4" /> GitHub <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
          )}
          <a
            href={profile.resume}
            download
            className="inline-flex items-center gap-2 rounded-full border border-border px-5 py-3 text-sm text-foreground transition hover:-translate-y-0.5 hover:bg-card"
          >
            <Download className="h-4 w-4" /> Download resume
          </a>
        </div>
      </Reveal>
    </section>
  );
}
