import { Ban, Clock, Loader2, Stethoscope, Trash2, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { BlockDetailModalProps } from '../types';

export function BlockDetailModal({
  block,
  canRemove,
  deleteLoading,
  onDelete,
  onClose,
}: BlockDetailModalProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div
        className="w-full max-w-md rounded-lg border shadow-xl overflow-hidden"
        style={{
          backgroundColor: 'var(--st-card-bg)',
          borderColor: 'var(--st-card-border)',
        }}
      >
        <div
          className="flex items-center justify-between px-5 py-4 border-b"
          style={{ borderColor: 'var(--st-card-border)' }}
        >
          <h3 className="font-semibold flex items-center gap-2" style={{ color: 'var(--st-header-color)' }}>
            <Ban size={16} className="opacity-60" />
            Horário Bloqueado
          </h3>
          <button onClick={onClose} className="p-1 rounded-md hover:bg-black/5 opacity-55">
            <X size={16} />
          </button>
        </div>
        <div className="p-5 space-y-3 text-sm">
          <p className="flex items-center gap-2">
            <Clock size={14} className="opacity-40" />
            {new Date(block.startAt).toLocaleString('pt-BR')} —{' '}
            {new Date(block.endAt).toLocaleString('pt-BR')}
          </p>
          <p className="flex items-center gap-2">
            <Stethoscope size={14} className="opacity-40" />
            {block.dentist.name}
          </p>
          <p>
            <strong>Motivo:</strong> {block.reason || 'Não informado'}
          </p>
          <p className="text-xs opacity-50">Registrado por {block.createdBy.name}</p>
        </div>
        {canRemove && (
          <div
            className="px-5 py-4 border-t flex justify-end"
            style={{ borderColor: 'var(--st-card-border)' }}
          >
            <Button variant="destructive" size="sm" onClick={onDelete} disabled={deleteLoading}>
              {deleteLoading ? (
                <Loader2 className="animate-spin" size={14} />
              ) : (
                <>
                  <Trash2 size={14} />
                  Remover bloqueio
                </>
              )}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
