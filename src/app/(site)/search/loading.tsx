const ROWS = ["a", "b", "c", "d"];

export default function Loading() {
  return (
    <div role="status" className="mx-auto max-w-5xl px-4 py-10 sm:px-8 sm:py-14">
      <span className="sr-only">Chargement des trajets</span>
      <div className="h-12 w-72 max-w-full animate-pulse rounded-field bg-raised" />
      <div className="mt-8 h-64 animate-pulse rounded-panel bg-asphalt" />
      <div className="mt-20 flex flex-col gap-3">
        {ROWS.map((row) => (
          <div key={row} className="h-36 animate-pulse rounded-panel bg-asphalt" />
        ))}
      </div>
    </div>
  );
}
