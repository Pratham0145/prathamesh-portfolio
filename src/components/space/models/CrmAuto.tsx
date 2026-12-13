import { CrmModel } from "./CrmModel";
import { CrmSolidModel } from "./CrmSolidModel";
import type { ModelProps } from "./types";

/** The solid, lit CRM model on desktop; the light line-drawing version on phones. */
export function CrmAuto(props: ModelProps) {
  return props.lite ? <CrmModel {...props} /> : <CrmSolidModel {...props} />;
}
