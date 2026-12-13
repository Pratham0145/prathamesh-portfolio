/** Tool name → Simple Icons slug. Keys are normalised names; null = not in Simple Icons, so no CDN request. */
export const toolAliases: Record<string, string | null> = {
  n8n: "n8n",
  scikitlearn: "scikitlearn",
  huggingface: "huggingface",
  transformers: "huggingface",
  gemini: "googlegemini",
  superset: "apachesuperset",
  makecom: "make",
  airflow: "apacheairflow",
  singlestoredb: "singlestore",
  postgres: "postgresql",
  flaskjs: "flask",
  githubactions: "githubactions",
  gcp: "googlecloud",
  googlecloud: "googlecloud",
  react: "react",
  reactjs: "react",
  html: "html5",
  css: "css",
  // Concepts or tools that are not in Simple Icons: a custom icon or file (customIcons.ts, customLogos.ts) or a text badge.
  rag: null,
  ann: null,
  rnn: null,
  lstm: null,
  matplotlib: null,
  patchright: null,
  simai: null,
  xgboost: null,
  chroma: null,
  pinecone: null,
  llamaindex: null,
  firecrawl: null,
  playwright: null,
  aws: null,
  groq: null,
  langfuse: null,
};

export function normalizeTool(name: string): string {
  return name
    .toLowerCase()
    .replace(/\+/g, "plus")
    .replace(/[\s.\-_]/g, "");
}

/** Slug for https://cdn.simpleicons.org/<slug>, or null when there is no logo to try. */
export function toolSlug(name: string): string | null {
  const key = normalizeTool(name);
  if (key in toolAliases) return toolAliases[key] ?? null;
  return key || null;
}
