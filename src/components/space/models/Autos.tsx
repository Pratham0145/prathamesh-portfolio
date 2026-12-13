import { MarketModel } from "./MarketModel";
import { MarketSolidModel } from "./MarketSolidModel";
import { ProductModel } from "./ProductModel";
import { ProductSolidModel } from "./ProductSolidModel";
import { LedgerModel } from "./LedgerModel";
import { LedgerSolidModel } from "./LedgerSolidModel";
import { PlatformModel } from "./PlatformModel";
import { PlatformSolidModel } from "./PlatformSolidModel";
import type { ModelProps } from "./types";

/** Each project model: the solid, lit one on desktop; the lighter line drawing on phones. */
export function MarketAuto(props: ModelProps) {
  return props.lite ? <MarketModel {...props} /> : <MarketSolidModel {...props} />;
}
export function ProductAuto(props: ModelProps) {
  return props.lite ? <ProductModel {...props} /> : <ProductSolidModel {...props} />;
}
export function LedgerAuto(props: ModelProps) {
  return props.lite ? <LedgerModel {...props} /> : <LedgerSolidModel {...props} />;
}
export function PlatformAuto(props: ModelProps) {
  return props.lite ? <PlatformModel {...props} /> : <PlatformSolidModel {...props} />;
}
