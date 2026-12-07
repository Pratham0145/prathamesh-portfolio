import { useEffect, useState } from "react";
import { formatDuration } from "@/lib/duration";

/** Render dates only after mount so server and client clocks cannot mismatch. */
export function Duration({ start, end }: { start: string; end?: string }) {
  const [duration, setDuration] = useState("");
  useEffect(() => {
    setDuration(formatDuration(start, end ? new Date(`${end}T00:00:00`) : undefined));
  }, [start, end]);
  return <>{duration || "\u00a0"}</>;
}
