/** Brand-toned loading placeholders (no text, so no i18n needed). */
const pulse = "animate-pulse bg-muted";

export function HeaderSkeleton() {
  return (
    <div className="sticky top-0 z-40 border-b border-border bg-background/90">
      <div className="container-page flex h-16 items-center justify-between gap-4 md:h-20">
        <div className={`${pulse} size-11 rounded-full`} />
        <div className={`${pulse} hidden h-11 max-w-md flex-1 rounded-full md:block`} />
        <div className="flex gap-2">
          <div className={`${pulse} size-11 rounded-full`} />
          <div className={`${pulse} size-11 rounded-full`} />
        </div>
      </div>
    </div>
  );
}

export function CardSkeleton() {
  return (
    <div>
      <div className={`${pulse} aspect-[3/4] rounded-3xl`} />
      <div className={`${pulse} mt-3 h-4 w-3/4 rounded-full`} />
      <div className={`${pulse} mt-2 h-4 w-1/3 rounded-full`} />
    </div>
  );
}

export function HomeSkeleton() {
  return (
    <div aria-busy="true">
      <HeaderSkeleton />
      <div className="container-page space-y-8 pt-5 md:space-y-12 md:pt-8">
        <div className="overflow-hidden rounded-4xl border border-border bg-rose/60 md:grid md:grid-cols-2">
          <div className="space-y-4 p-6 md:p-10">
            <div className="h-7 w-40 animate-pulse rounded-full bg-surface/80" />
            <div className="h-10 w-4/5 animate-pulse rounded-2xl bg-surface/80" />
            <div className="h-4 w-full animate-pulse rounded-full bg-surface/80" />
            <div className="h-4 w-2/3 animate-pulse rounded-full bg-surface/80" />
            <div className="h-12 w-44 animate-pulse rounded-full bg-primary/15" />
          </div>
          <div className="aspect-[1.55] animate-pulse bg-surface/60 md:aspect-auto md:min-h-80" />
        </div>
        <div className="flex gap-2.5 overflow-hidden">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className={`${i === 0 ? "bg-primary/20" : "bg-muted"} h-11 w-24 shrink-0 animate-pulse rounded-full`} />
          ))}
        </div>
        <div className="grid grid-cols-2 gap-x-3 gap-y-7 sm:gap-x-5 md:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 8 }, (_, i) => (
            <CardSkeleton key={i} />
          ))}
        </div>
      </div>
    </div>
  );
}

export function ProductSkeleton() {
  return (
    <div aria-busy="true" className="container-page pt-4 pb-32 md:pt-8">
      <div className="flex justify-between">
        <div className={`${pulse} size-11 rounded-full`} />
        <div className={`${pulse} size-11 rounded-full`} />
      </div>
      <div className="mt-4 md:grid md:grid-cols-2 md:gap-10 lg:gap-16">
        <div>
          <div className={`${pulse} aspect-[3/4] rounded-3xl`} />
          <div className="mt-3 grid grid-cols-4 gap-2.5 sm:gap-3">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className={`${pulse} aspect-square rounded-2xl`} />
            ))}
          </div>
        </div>
        <div className="mt-6 space-y-4 md:mt-0">
          <div className={`${pulse} h-6 w-24 rounded-full`} />
          <div className={`${pulse} h-10 w-3/4 rounded-2xl`} />
          <div className={`${pulse} h-7 w-32 rounded-full`} />
          <div className={`${pulse} h-4 w-full rounded-full`} />
          <div className={`${pulse} h-4 w-5/6 rounded-full`} />
          <div className="flex gap-3 pt-4">
            {[0, 1, 2].map((i) => (
              <div key={i} className={`${pulse} size-11 rounded-full`} />
            ))}
          </div>
          <div className="flex gap-2.5">
            {[0, 1, 2, 3, 4].map((i) => (
              <div key={i} className={`${pulse} h-11 w-14 rounded-full`} />
            ))}
          </div>
          <div className="h-13 animate-pulse rounded-full bg-primary/15" />
        </div>
      </div>
    </div>
  );
}
