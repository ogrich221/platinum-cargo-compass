import { useHydrated, useRouterState } from "@tanstack/react-router";

/** One loading screen for the first opening and subsequent page navigation. */
export function PageLoading() {
  const hydrated = useHydrated();
  const loading = useRouterState({ select: (state) => state.isLoading });

  if (hydrated && !loading) return null;

  return (
    <div className="company-page-loading fixed inset-0 z-[100] flex items-center justify-center bg-ink px-6 text-ink-foreground" role="status" aria-label="Loading page" aria-live="polite">
      <div className="flex max-w-sm flex-col items-center text-center">
        <div className="relative flex size-28 items-center justify-center rounded-full border border-accent/20 bg-ink-foreground/5">
          <span className="absolute inset-0 animate-spin rounded-full border-2 border-transparent border-t-accent motion-reduce:animate-none" aria-hidden="true" />
          <img src="/favicon.svg" alt="" width={64} height={64} fetchPriority="high" className="size-16 rounded-lg" />
        </div>
        <p translate="no" className="notranslate mt-7 font-display text-3xl font-semibold leading-tight">Chartered <span className="text-accent">Platinum</span> Cargo</p>
        <p className="mt-4 text-xs uppercase tracking-[0.24em] text-ink-foreground/65">Loading page…</p>
      </div>
    </div>
  );
}