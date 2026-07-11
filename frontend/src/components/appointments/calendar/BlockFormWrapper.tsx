import { Ban, X } from 'lucide-react';
import { BlockFormModal } from '../BlockFormModal';
import type { BlockFormWrapperProps } from '../types';

export function BlockFormWrapper({
  defaultDentistId,
  defaultDate,
  dentists,
  onSuccess,
  onClose,
}: BlockFormWrapperProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
      <div
        className="w-full max-w-lg rounded-lg border shadow-xl overflow-hidden"
        style={{
          backgroundColor: 'var(--st-card-bg)',
          borderColor: 'var(--st-card-border)',
        }}
      >
        <div
          className="flex items-center justify-between px-5 py-4 border-b"
          style={{ borderColor: 'var(--st-card-border)' }}
        >
          <div className="flex items-center gap-2 text-[var(--st-primary)]">
            <Ban size={18} />
            <h3 className="font-semibold" style={{ color: 'var(--st-header-color)' }}>
              Bloquear Horário
            </h3>
          </div>
          <button onClick={onClose} className="p-1 rounded-md hover:bg-black/5 opacity-55">
            <X size={16} />
          </button>
        </div>
        <div className="p-5">
          <BlockFormModal
            defaultDentistId={defaultDentistId}
            defaultDate={defaultDate}
            dentists={dentists}
            onSuccess={onSuccess}
            onCancel={onClose}
          />
        </div>
      </div>
    </div>
  );
}
