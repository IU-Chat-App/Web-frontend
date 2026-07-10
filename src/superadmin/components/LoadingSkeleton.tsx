interface Props {
  className?: string;
}

export default function LoadingSkeleton({ className = 'h-4 w-full' }: Props) {
  return <div className={`rounded-lg skeleton-shimmer ${className}`} />;
}

export function SkeletonRows({ count = 5 }: { count?: number }) {
  return (
    <div className="space-y-2">
      {Array.from({ length: count }).map((_, i) => (
        <LoadingSkeleton key={i} className="h-14 w-full rounded-xl" />
      ))}
    </div>
  );
}

export function SkeletonCards({ count = 6 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="rounded-card border border-border-light dark:border-slate-800 p-5 space-y-3">
          <LoadingSkeleton className="h-3 w-20" />
          <LoadingSkeleton className="h-9 w-24" />
          <LoadingSkeleton className="h-3 w-16" />
        </div>
      ))}
    </div>
  );
}
