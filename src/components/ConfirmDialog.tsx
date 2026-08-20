"use client";

export default function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = "Confirm",
  destructive = true,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 bg-navy-950/50 flex items-center justify-center px-4"
      role="dialog"
      aria-modal="true"
      onKeyDown={(e) => e.key === "Escape" && onCancel()}
    >
      <div className="bg-white rounded-card shadow-card max-w-sm w-full p-6">
        <h2 className="font-display font-semibold text-navy-900">{title}</h2>
        <p className="text-sm text-navy-700/60 mt-2">{description}</p>
        <div className="flex gap-3 mt-6">
          <button onClick={onCancel} className="btn-ghost flex-1">Cancel</button>
          <button
            onClick={onConfirm}
            className={`flex-1 rounded-full px-5 py-2.5 text-sm font-medium text-white ${
              destructive ? "bg-red-600 hover:bg-red-700" : "bg-navy-900 hover:bg-navy-800"
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
