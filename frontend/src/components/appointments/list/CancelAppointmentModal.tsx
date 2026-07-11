import { AlertCircle, Ban, Loader2, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { CancelAppointmentModalProps } from '../types';
import { formatDateTime } from '../utils/list-utils';

export function CancelAppointmentModal({
  appointment,
  cancelReason,
  error,
  loading,
  onCancelReasonChange,
  onConfirm,
  onClose,
}: CancelAppointmentModalProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div
        className="w-full max-w-md rounded-lg border shadow-xl flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200"
        style={{
          backgroundColor: 'var(--st-card-bg)',
          borderColor: 'var(--st-card-border)',
        }}
      >
        <div
          className="flex items-center justify-between px-5 py-4 border-b"
          style={{ borderColor: 'var(--st-card-border)' }}
        >
          <div className="flex items-center gap-2 text-red-500">
            <Ban size={18} />
            <h3 className="font-semibold" style={{ color: 'var(--st-header-color)' }}>
              Cancelar Agendamento
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-md hover:bg-black/5 dark:hover:bg-white/5 opacity-55 hover:opacity-100 transition-opacity"
          >
            <X size={16} />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {error && (
            <div className="flex items-center gap-2 p-3 text-xs bg-red-50 border border-red-200 text-red-700 rounded-md dark:bg-red-950/20 dark:border-red-800 dark:text-red-300">
              <AlertCircle size={16} className="shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <p className="text-sm opacity-80">
            Cancelar agendamento de <strong>{appointment.patient.name}</strong> em{' '}
            <strong>{formatDateTime(appointment.scheduledAt)}</strong>?
          </p>

          <div>
            <label className="text-xs font-medium opacity-50 block mb-1">Motivo do cancelamento *</label>
            <textarea
              value={cancelReason}
              onChange={(e) => onCancelReasonChange(e.target.value)}
              rows={3}
              placeholder="Informe o motivo..."
              className="w-full text-sm px-3 py-2 rounded-md border bg-transparent resize-none"
              style={{ borderColor: 'var(--st-card-border)', color: 'var(--st-header-color)' }}
            />
          </div>

          <div className="border-t pt-4 flex justify-end gap-2" style={{ borderColor: 'var(--st-card-border)' }}>
            <Button variant="outline" onClick={onClose}>
              Voltar
            </Button>
            <Button variant="destructive" onClick={onConfirm} disabled={loading || !cancelReason.trim()}>
              {loading ? (
                <span className="flex items-center gap-1">
                  <Loader2 className="animate-spin" size={14} />
                  Cancelando...
                </span>
              ) : (
                'Confirmar Cancelamento'
              )}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
