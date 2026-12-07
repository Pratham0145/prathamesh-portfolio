/** Tiny browser-safe frontmatter parser: scalars, booleans, numbers, [a, b] and "- item" lists. */
export type FrontmatterValue = string | number | boolean | string[];
export type Frontmatter = Record<string, FrontmatterValue>;

const unquote = (v: string) => v.trim().replace(/^(['"])(.*)\1$/, "$2");

function scalar(raw: string): FrontmatterValue {
  const v = raw.trim();
  if (v.startsWith("[") && v.endsWith("]")) {
    const inner = v.slice(1, -1).trim();
    return inner ? inner.split(",").map(unquote).filter(Boolean) : [];
  }
  if (v === "true") return true;
  if (v === "false") return false;
  if (/^-?\d+(\.\d+)?$/.test(v)) return Number(v);
  return unquote(v);
}

export function parseFrontmatter(raw: string): { data: Frontmatter; body: string } {
  const match = raw.match(/^\uFEFF?---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!match) return { data: {}, body: raw.trim() };
  const data: Frontmatter = {};
  const lines = (match[1] ?? "").split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i] ?? "";
    const kv = line.match(/^([A-Za-z_][\w-]*)\s*:\s*(.*)$/);
    if (!kv) continue;
    const key = kv[1] as string;
    const value = kv[2] ?? "";
    if (value.trim() === "") {
      const items: string[] = [];
      while (i + 1 < lines.length && /^\s*-\s+/.test(lines[i + 1] ?? "")) {
        items.push(unquote((lines[++i] ?? "").replace(/^\s*-\s+/, "")));
      }
      data[key] = items.length ? items : "";
    } else data[key] = scalar(value);
  }
  return { data, body: (match[2] ?? "").trim() };
}
