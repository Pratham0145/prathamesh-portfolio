import type { RefObject } from "react";

export interface Palette {
  ink: string;
  accent: string;
  alert: string;
}
/** Live state of a model's stop, written each frame by ProjectModels.tsx. */
export interface StopState {
  /** 0 = far away, 1 = the camera is right at the stop. */
  near: number;
  /** False while the model is out of sight; it then skips its frame work. */
  shown: boolean;
}
export interface ModelProps {
  palette: Palette;
  stop: RefObject<StopState>;
  /** Phones: fewer parts. */
  lite: boolean;
  /** The project's name and one-liner, shown while the model is being inspected. */
  title?: string;
  subtitle?: string;
}
