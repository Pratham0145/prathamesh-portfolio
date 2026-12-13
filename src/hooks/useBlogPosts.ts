import { useEffect, useSyncExternalStore } from "react";
import { localPosts } from "@/lib/content";
import { mergePosts } from "@/lib/postParser";
import { fetchRemotePosts } from "@/lib/remotePosts";
import type { BlogPost } from "@/types/portfolio";

const CACHE_KEY = "blog-posts-v1";
const TTL = 10 * 60 * 1000;

export type BlogStatus = "loading" | "ready" | "error";
interface State {
  posts: BlogPost[];
  status: BlogStatus;
}

const initial: State = { posts: localPosts, status: "loading" };
let state = initial;
let started = false;
let inflight: Promise<void> | null = null;
const listeners = new Set<() => void>();
const set = (next: State) => {
  state = next;
  listeners.forEach((l) => l());
};

function readCache(): { at: number; posts: BlogPost[] } | null {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}
function writeCache(posts: BlogPost[]) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify({ at: Date.now(), posts }));
  } catch {
    /* storage full or blocked */
  }
}

function refresh(): Promise<void> {
  inflight ??= fetchRemotePosts()
    .then((remote) => {
      writeCache(remote);
      set({ posts: mergePosts(remote, localPosts), status: "ready" });
    })
    .catch(() => set({ ...state, status: state.status === "ready" ? "ready" : "error" }))
    .finally(() => {
      inflight = null;
    });
  return inflight;
}

function start() {
  if (started) return;
  started = true;
  const cached = readCache();
  if (cached) set({ posts: mergePosts(cached.posts, localPosts), status: "ready" });
  if (!cached || Date.now() - cached.at > TTL) void refresh();
}

export function retryBlogPosts() {
  set({ ...state, status: "loading" });
  void refresh();
}

/** Local Markdown posts merged with posts read live from the blog repo (browser only). */
export function useBlogPosts(): State & { retry: () => void } {
  const s = useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => state,
    () => initial,
  );
  useEffect(start, []);
  return { ...s, retry: retryBlogPosts };
}
