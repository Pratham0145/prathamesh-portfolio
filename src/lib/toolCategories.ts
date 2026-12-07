import { normalizeTool } from "./toolAliases";

export const CATEGORY_ORDER = ["Generative AI & Agents", "Machine Learning", "Data & Vector DBs", "Backend & UI", "MLOps"] as const;
export const MORE_TOOLS = "More tools";

/** Tool name → category. Anything missing lands in "More tools". */
export const toolCategories: Record<string, (typeof CATEGORY_ORDER)[number]> = {
  LangGraph: "Generative AI & Agents", LangChain: "Generative AI & Agents", LlamaIndex: "Generative AI & Agents",
  "Hugging Face": "Generative AI & Agents", RAG: "Generative AI & Agents", Transformers: "Generative AI & Agents", Firecrawl: "Generative AI & Agents",
  PyTorch: "Machine Learning", TensorFlow: "Machine Learning", "Scikit-learn": "Machine Learning", XGBoost: "Machine Learning",
  Redis: "Data & Vector DBs", Chroma: "Data & Vector DBs", MySQL: "Data & Vector DBs", SingleStoreDB: "Data & Vector DBs",
  Pinecone: "Data & Vector DBs", Supabase: "Data & Vector DBs",
  FastAPI: "Backend & UI", Streamlit: "Backend & UI", Python: "Backend & UI",
  Airflow: "MLOps", MLflow: "MLOps", Docker: "MLOps", N8N: "MLOps", Git: "MLOps", Linux: "MLOps",
};

const byKey = new Map(Object.entries(toolCategories).map(([k, v]) => [normalizeTool(k), v]));

export function categoryOf(name: string): string | undefined {
  return byKey.get(normalizeTool(name));
}
