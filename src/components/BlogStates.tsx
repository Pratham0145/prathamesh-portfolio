export function PostSkeletons({ count = 3 }: { count?: number }) {
  return (
    <>
      {Array.from({ length: count }, (_, i) => (
        <div
          key={i}
          aria-hidden
          className="flex h-full animate-pulse flex-col rounded-lg border border-border bg-card p-6 shadow-paper"
        >
          <div className="mb-5 aspect-video w-full rounded-md bg-muted" />
          <div className="h-3 w-1/3 rounded bg-muted" />
          <div className="mt-4 h-6 w-4/5 rounded bg-muted" />
          <div className="mt-3 h-3 w-full rounded bg-muted" />
          <div className="mt-2 h-3 w-2/3 rounded bg-muted" />
        </div>
      ))}
    </>
  );
}

export function PostsError({ onRetry }: { onRetry: () => void }) {
  return (
    <div
      role="status"
      className="rounded-lg border border-border bg-card p-8 text-center shadow-paper"
    >
      <p className="text-muted-foreground">Couldn't load posts right now.</p>
      <button
        type="button"
        onClick={onRetry}
        className="mt-4 rounded-full border border-border px-5 py-2 text-sm text-foreground transition hover:border-primary/60"
      >
        Retry
      </button>
    </div>
  );
}
