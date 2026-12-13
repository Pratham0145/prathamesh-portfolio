import type { ReactNode } from "react";
import type { SceneType } from "@/lib/scenes";

const ICONS: Record<SceneType, ReactNode> = {
  tower: (
    <>
      <path d="M12 8 7 21h10L12 8Z" />
      <path d="M9.2 15h5.6" />
      <path d="M8.5 6.5a5 5 0 0 1 7 0" />
      <path d="M6.2 4.2a8.2 8.2 0 0 1 11.6 0" />
    </>
  ),
  radar: (
    <>
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="5" />
      <path d="M12 12 18.4 5.6" />
      <circle cx="15.5" cy="14.5" r="0.9" fill="currentColor" />
    </>
  ),
  graph: (
    <>
      <path d="M6 7l6 5 6-6M12 12l-5 6M12 12l6 5" />
      <circle cx="6" cy="7" r="1.8" />
      <circle cx="18" cy="6" r="1.8" />
      <circle cx="12" cy="12" r="2.2" />
      <circle cx="7" cy="18" r="1.8" />
      <circle cx="18" cy="17" r="1.8" />
    </>
  ),
  ribbon: (
    <>
      <path d="M3 4v16h18" />
      <path d="M5 15c2-6 4-6 6-2s4 3 5-1 2-5 4-6" />
    </>
  ),
  orb: (
    <>
      <circle cx="12" cy="12" r="4.5" fill="currentColor" fillOpacity="0.35" />
      <circle cx="12" cy="12" r="9" strokeDasharray="2 3" />
    </>
  ),
  hub: (
    <>
      <circle cx="12" cy="12" r="2.6" fill="currentColor" fillOpacity="0.35" />
      <path d="M12 9.4V4M14.5 11.2l5.1-1.7M13.5 14.1l3.2 4.4M10.5 14.1l-3.2 4.4M9.5 11.2 4.4 9.5" />
      <circle cx="12" cy="3.5" r="1.3" />
      <circle cx="20.1" cy="9.3" r="1.3" />
      <circle cx="17" cy="19" r="1.3" />
      <circle cx="7" cy="19" r="0.8" />
      <circle cx="3.9" cy="9.3" r="1.3" />
    </>
  ),
  ledger: (
    <>
      <rect x="3" y="4" width="18" height="16" rx="1.5" />
      <path d="M9 4v16M15 4v16M3 9h18M3 14h18" />
      <rect x="15.9" y="9.9" width="4.2" height="3.2" fill="currentColor" fillOpacity="0.45" />
    </>
  ),
  platform: (
    <>
      <path d="M3 18.5 12 22l9-3.5M3 18.5l9-3.5 9 3.5" />
      <rect x="5" y="8" width="4" height="6" />
      <rect x="10" y="4" width="4" height="8.5" />
      <rect x="15" y="8" width="4" height="6" />
    </>
  ),
};

/** Small static stand-in for a 3D instrument (mobile and reduced motion). */
export function SceneIcon({
  scene,
  className = "h-6 w-6",
}: {
  scene: SceneType;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden
      data-scene={scene}
    >
      {ICONS[scene]}
    </svg>
  );
}
