import type { LucideIcon } from "lucide-react";
import { PackageSearch } from "lucide-react";

export default function EmptyState({
  title,
  description,
  icon: Icon = PackageSearch,
  action,
}: {
  title: string;
  description?: string;
  icon?: LucideIcon;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-16 px-6">
      <div className="h-14 w-14 rounded-full bg-mist flex items-center justify-center mb-4">
        <Icon className="h-6 w-6 text-navy-700/50" />
      </div>
      <h3 className="font-display font-semibold text-navy-900">{title}</h3>
      {description && <p className="text-sm text-navy-700/60 mt-1.5 max-w-sm">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
