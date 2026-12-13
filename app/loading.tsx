/**
 * Route-level loading shell. It mirrors the paper-band rhythm of inner pages so
 * navigation never flashes a blank viewport while a server component resolves.
 */
export default function Loading() {
  return (
    <div className="bg-pixel-cream" aria-busy="true" aria-live="polite">
      <span className="sr-only">Memuat halaman…</span>
      <div className="border-b-4 border-pixel-line bg-pixel-sky">
        <div className="container-page py-10 sm:py-14">
          <div className="h-4 w-32 animate-pulse border-2 border-pixel-line/30 bg-white/60" />
          <div className="mt-4 h-8 w-full max-w-xl animate-pulse border-2 border-pixel-line/30 bg-white/70 sm:h-10" />
          <div className="mt-3 h-4 w-full max-w-lg animate-pulse border-2 border-pixel-line/20 bg-white/50" />
          <div className="mt-3 h-4 w-2/3 max-w-md animate-pulse border-2 border-pixel-line/20 bg-white/50" />
        </div>
      </div>
      <div className="container-page py-8 sm:py-10">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2, 3, 4, 5].map((item) => (
            <div
              key={item}
              className="border-4 border-pixel-line bg-white p-4 shadow-card"
            >
              <div className="h-24 animate-pulse border-2 border-pixel-line/15 bg-pixel-panel" />
              <div className="mt-3 h-3 w-3/4 animate-pulse bg-pixel-panel" />
              <div className="mt-2 h-3 w-1/2 animate-pulse bg-pixel-panel" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
