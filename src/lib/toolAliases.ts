/** Tool name → Simple Icons slug. Keys are normalised names; null = no official logo (text badge). */
export const toolAliases: Record<string, string | null> = {
  n8n: "n8n",
  scikitlearn: "scikitlearn",
  huggingface: "huggingface",
  singlestoredb: "singlestore",
  airflow: "apacheairflow",
  rag: null,
  // Not in Simple Icons — skip the request, show the text badge.
  xgboost: null,
  llamaindex: null,
  chroma: null,
  firecrawl: null,
  pinecone: null,
  transformers: null,
};

export function normalizeTool(name: string): string {
  return name.toLowerCase().replace(/\+/g, "plus").replace(/[\s.\-_]/g, "");
}

/** Slug for https://cdn.simpleicons.org/<slug>, or null when there is no logo to try. */
export function toolSlug(name: string): string | null {
  const key = normalizeTool(name);
  if (key in toolAliases) return toolAliases[key] ?? null;
  return key || null;
}
