import { Reveal } from "./Reveal";

export function PullQuote({ text }: { text: string }) {
  return (
    <Reveal className="mx-auto max-w-3xl px-6 py-10 text-center">
      <p className="eyebrow mb-4">Thought of the day</p>
      <p className="font-display text-2xl italic leading-snug text-foreground/80 md:text-3xl">“{text}”</p>
    </Reveal>
  );
}
