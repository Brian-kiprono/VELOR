export function PageLoadingScreen() {
  return (
    <div className="min-h-[70vh] flex flex-col items-center justify-center gap-4 px-6">
      <div className="w-10 h-10 rounded-lg border-2 border-white/15 border-t-[#E11D48] animate-spin" />
      <p className="text-sm text-[#A1A1AA] tracking-wide">Loading VELOR</p>
    </div>
  );
}

export function CatalogRowSkeleton() {
  return (
    <div className="space-y-4">
      <div className="h-6 w-48 rounded bg-white/8 animate-pulse" />
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-6 gap-4">
        {Array.from({ length: 6 }).map((_, idx) => (
          <div
            key={idx}
            className="aspect-[2/3] rounded-xl bg-[#121216] border border-white/6 animate-pulse"
          />
        ))}
      </div>
    </div>
  );
}
