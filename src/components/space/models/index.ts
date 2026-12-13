import type { ComponentType } from "react";
import type { ModelScene } from "@/lib/scenes";
import type { ModelProps } from "./types";
import { CrmAuto } from "./CrmAuto";
import { LedgerAuto, MarketAuto, PlatformAuto, ProductAuto } from "./Autos";

export type { ModelProps, Palette, StopState } from "./types";

/** One detailed procedural model per project scene. Add one: extend MODEL_SCENES in src/lib/scenes.ts and register it here. */
export const projectModels: Record<ModelScene, ComponentType<ModelProps>> = {
  hub: CrmAuto,
  radar: MarketAuto,
  graph: ProductAuto,
  ledger: LedgerAuto,
  platform: PlatformAuto,
};
