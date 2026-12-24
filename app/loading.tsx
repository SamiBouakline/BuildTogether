export default function Loading() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-canvas px-5">
      <div className="rounded-xl border border-line bg-white px-6 py-5 text-sm text-muted shadow-sm" role="status" aria-live="polite">
        Loading BuildTogether…
      </div>
    </main>
  );
}
