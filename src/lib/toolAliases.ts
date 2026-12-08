/** Tool name → Simple Icons slug. Keys are normalised names; null = no official logo (text badge). */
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
  // Concepts or tools without an official logo: text badge.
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