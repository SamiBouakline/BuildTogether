"use client";

import { useEffect } from "react";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error("[BuildTogether] Application error:", error);
  }, [error]);

  return (
    <main className="flex min-h-screen items-center justify-center bg-canvas px-5 py-10">
      <section className="w-full max-w-xl rounded-xl border border-line bg-white p-7 shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-wider text-rose-600">Application error</p>
        <h1 className="mt-3 text-xl font-semibold text-ink">BuildTogether couldn’t load this page.</h1>
        <p className="mt-2 text-sm leading-6 text-muted">The application caught an error instead of leaving you with a blank screen. You can retry, or share the diagnostic message when asking for help.</p>
        <pre className="mt-5 max-h-48 overflow-auto whitespace-pre-wrap break-words rounded-lg bg-slate-50 p-3 text-xs leading-5 text-slate-700">{error.message || "An unexpected application error occurred."}</pre>
        {error.digest && <p className="mt-2 text-[11px] text-muted">Error reference: {error.digest}</p>}
        <button onClick={() => reset()} className="mt-5 h-10 rounded-md bg-ink px-4 text-xs font-semibold text-white hover:bg-slate-700">Try again</button>
      </section>
    </main>
  );
}
