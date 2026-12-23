import { X } from 'lucide-react';

interface ConfirmModalProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmModal({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  destructive = false,
  loading = false,
  onConfirm,
  onCancel,
}: ConfirmModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-modal-title"
    >
      <div className="animate-settle w-full max-w-md bg-[#151515] border hairline-gold p-6">
        <div className="flex items-start justify-between gap-4">
          <h3 id="confirm-modal-title" className="text-2xl font-medium text-[#F5F3ED]">
            {title}
          </h3>
          <button
            type="button"
            onClick={onCancel}
            className="text-[#A5A5A5] hover:text-[#F5F3ED] transition-colors"
            aria-label="Close dialog"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <p className="mt-3 text-sm leading-relaxed text-[#A5A5A5]">{description}</p>
        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="px-4 py-2 text-sm text-[#F5F3ED] border border-[#2F2F2F] hover:border-[#A5A5A5]/60 transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className={`px-4 py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 disabled:opacity-50 ${
              destructive
                ? 'bg-[#B91C1C] text-[#F5F3ED] hover:bg-[#991B1B]'
                : 'bg-[#D4AF37] text-[#0B0B0B] hover:bg-[#F0D98A]'
            }`}
          >
            {loading ? 'Processing…' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
