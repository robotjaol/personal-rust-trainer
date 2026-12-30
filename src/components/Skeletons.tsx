export function OverviewSkeleton() {
  return (
    <div className="space-y-8" aria-label="Loading overview">
      <div className="pb-6 border-b border-line space-y-2.5">
        <div className="h-3.5 w-28 rounded skeleton-block" />
        <div className="h-8 w-64 rounded skeleton-block" />
        <div className="h-4 w-96 max-w-full rounded skeleton-block" />
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="p-5 border border-line rounded-[var(--radius-card)] space-y-2.5">
            <div className="h-3 w-20 rounded skeleton-block" />
            <div className="h-7 w-16 rounded skeleton-block" />
            <div className="h-3 w-28 rounded skeleton-block" />
          </div>
        ))}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 h-52 border border-line rounded-[var(--radius-card)] p-6 space-y-4">
          <div className="h-4 w-32 rounded skeleton-block" />
          <div className="h-6 w-72 max-w-full rounded skeleton-block" />
          <div className="h-4 w-full rounded skeleton-block" />
          <div className="h-9 w-36 rounded skeleton-block mt-4" />
        </div>
        <div className="h-52 border border-line rounded-[var(--radius-card)] p-6 space-y-3">
          <div className="h-4 w-28 rounded skeleton-block" />
          {[0, 1, 2, 3, 4].map((j) => (
            <div key={j} className="h-3 w-full rounded skeleton-block" />
          ))}
        </div>
      </div>
    </div>
  );
}

export function PathsSkeleton() {
  return (
    <div className="space-y-8" aria-label="Loading learning paths">
      <div className="pb-6 border-b border-line space-y-2.5">
        <div className="h-8 w-56 rounded skeleton-block" />
        <div className="h-4 w-96 max-w-full rounded skeleton-block" />
      </div>
      <div className="h-10 w-80 max-w-full rounded-[10px] skeleton-block" />
      <div className="space-y-6">
        {[0, 1].map((u) => (
          <div key={u} className="space-y-3">
            <div className="h-5 w-48 rounded skeleton-block" />
            {[0, 1, 2].map((l) => (
              <div
                key={l}
                className="h-20 border border-line rounded-[var(--radius-card)] p-4 flex items-center justify-between"
              >
                <div className="space-y-2 w-2/3">
                  <div className="h-4 w-48 max-w-full rounded skeleton-block" />
                  <div className="h-3 w-72 max-w-full rounded skeleton-block" />
                </div>
                <div className="h-8 w-20 rounded skeleton-block" />
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export function LessonSkeleton() {
  return (
    <div className="max-w-3xl space-y-8" aria-label="Loading lesson">
      <div className="pb-6 border-b border-line space-y-3">
        <div className="h-3.5 w-36 rounded skeleton-block" />
        <div className="h-8 w-80 max-w-full rounded skeleton-block" />
        <div className="h-4 w-full rounded skeleton-block" />
      </div>
      <div className="space-y-3">
        <div className="h-5 w-44 rounded skeleton-block" />
        <div className="h-4 w-full rounded skeleton-block" />
        <div className="h-4 w-5/6 rounded skeleton-block" />
      </div>
      <div className="h-44 border border-line rounded-[var(--radius-card)] skeleton-block" />
      <div className="h-56 border border-line rounded-[var(--radius-card)] skeleton-block" />
    </div>
  );
}

export function LabSkeleton() {
  return (
    <div className="space-y-6" aria-label="Loading interactive lab">
      <div className="pb-6 border-b border-line space-y-2.5">
        <div className="h-8 w-64 rounded skeleton-block" />
        <div className="h-4 w-96 max-w-full rounded skeleton-block" />
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        <div className="lg:col-span-3 h-[420px] border border-line rounded-[var(--radius-card)] skeleton-block" />
        <div className="lg:col-span-2 h-[420px] border border-line rounded-[var(--radius-card)] skeleton-block" />
      </div>
    </div>
  );
}

export function TableSkeleton() {
  return (
    <div className="space-y-6" aria-label="Loading reference table">
      <div className="pb-6 border-b border-line space-y-2.5">
        <div className="h-8 w-64 rounded skeleton-block" />
        <div className="h-4 w-80 max-w-full rounded skeleton-block" />
      </div>
      <div className="border border-line rounded-[var(--radius-card)] overflow-hidden">
        <div className="h-10 bg-subtle border-b border-line skeleton-block" />
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="h-12 border-b border-line last:border-0 px-4 flex items-center gap-4">
            <div className="h-3.5 w-40 rounded skeleton-block" />
            <div className="h-3.5 w-24 rounded skeleton-block" />
            <div className="h-3.5 flex-1 rounded skeleton-block" />
          </div>
        ))}
      </div>
    </div>
  );
}
