export default function CardSkeleton() {
  return (
    <div className="rounded-card border border-mist bg-white overflow-hidden">
      <div className="skeleton h-40 rounded-none" />
      <div className="p-4 space-y-3">
        <div className="skeleton h-4 w-3/4" />
        <div className="skeleton h-3 w-1/2" />
        <div className="skeleton h-8 w-full mt-2" />
      </div>
    </div>
  );
}
