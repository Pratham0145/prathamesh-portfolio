/** Keyboard shortcut link: hidden until it receives focus, then shown at the top left. */
export function SkipLink({ href, children }: { href: string; children: string }) {
  return (
    <a href={href} className="skip-link">
      {children}
    </a>
  );
}
