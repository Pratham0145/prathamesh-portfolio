import { normalizeTool } from "./toolAliases";

export const CATEGORY_ORDER = [
  "Machine Learning",
  "Generative AI & Agents",
  "Data & Vector DBs",
  "Backend & UI",
  "Automation, MLOps & Cloud",
] as const;
export const MORE_TOOLS = "More tools";

/** Tool name → category. Anything missing lands in "More tools". */
export const toolCategories: Record<string, (typeof CATEGORY_ORDER)[number]> = {
  // Machine Learning
  Pandas: "Machine Learning", NumPy: "Machine Learning", Matplotlib: "Machine Learning",
  "Scikit-learn": "Machine Learning", XGBoost: "Machine Learning", PyTorch: "Machine Learning",
  TensorFlow: "Machine Learning", ANN: "Machine Learning", RNN: "Machine Learning",
  LSTM: "Machine Learning", Transformers: "Machine Learning",

  // Generative AI & Agents
  LangGraph: "Generative AI & Agents", LangChain: "Generative AI & Agents", LlamaIndex: "Generative AI & Agents",
  "Hugging Face": "Generative AI & Agents", RAG: "Generative AI & Agents", Firecrawl: "Generative AI & Agents",
  Playwright: "Generative AI & Agents", Patchright: "Generative AI & Agents",

  // Data & Vector DBs
  Chroma: "Data & Vector DBs", Pinecone: "Data & Vector DBs", Supabase: "Data & Vector DBs",
  Redis: "Data & Vector DBs", MySQL: "Data & Vector DBs", PostgreSQL: "Data & Vector DBs",
  SingleStoreDB: "Data & Vector DBs",

  // Backend & UI
  Python: "Backend & UI", FastAPI: "Backend & UI", Flask: "Backend & UI", Streamlit: "Backend & UI",
  React: "Backend & UI", HTML: "Backend & UI", CSS: "Backend & UI",

  // Automation, MLOps & Cloud
  n8n: "Automation, MLOps & Cloud", "Make.com": "Automation, MLOps & Cloud", "Sim.ai": "Automation, MLOps & Cloud",
  Airflow: "Automation, MLOps & Cloud", MLflow: "Automation, MLOps & Cloud", Metabase: "Automation, MLOps & Cloud",
  Superset: "Automation, MLOps & Cloud", Docker: "Automation, MLOps & Cloud", Git: "Automation, MLOps & Cloud",
  "GitHub Actions": "Automation, MLOps & Cloud", Linux: "Automation, MLOps & Cloud",
  AWS: "Automation, MLOps & Cloud", GCP: "Automation, MLOps & Cloud",
};

const byKey = new Map(Object.entries(toolCategories).map(([k, v]) => [normalizeTool(k), v]));

export function categoryOf(name: string): string | undefined {
  return byKey.get(normalizeTool(name));
}