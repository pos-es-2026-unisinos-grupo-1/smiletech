import { useState, useEffect, useCallback } from 'react';
import { User, Clock, Play, CheckCircle, RefreshCw, AlertCircle, Sparkles, HelpCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ContentHeader } from '@/components/layout/ContentHeader';
import { useApi } from '@/contexts/ApiContext';

interface Patient {
  id: string;
  name: string;
  phone: string | null;
  email: string | null;
}

interface Dentist {
  id: string;
  name: string;
}

interface Appointment {
  id: string;
  procedureType: string;
  scheduledAt: string;
  checkedInAt: string | null;
  status: 'WAITING' | 'IN_PROGRESS';
  patient: Patient;
  dentist: Dentist;
}

export function AppointmentQueue() {
  const { apiUrl } = useApi();
  const [queue, setQueue] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Conclude Modal state
  const [concludeModalOpen, setConcludeModalOpen] = useState(false);
  const [selectedAppt, setSelectedAppt] = useState<Appointment | null>(null);
  const [sessionNotes, setSessionNotes] = useState('');
  const [concludeLoading, setConcludeLoading] = useState(false);

  const fetchQueue = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    else setIsRefreshing(true);
    setError(null);

    try {
      const token = localStorage.getItem('smiletech_token');
      const response = await fetch(`${apiUrl}/appointments/queue`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!response.ok) {
        if (response.status === 403) {
          throw new Error('Acesso negado à fila de atendimento.');
        }
        throw new Error('Falha ao obter a fila de atendimento.');
      }

      const data = await response.json();
      setQueue(data);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Erro inesperado.';
      setError(msg);
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  }, [apiUrl]);

  useEffect(() => {
    fetchQueue();

    // Auto refresh every 15 seconds
    const interval = setInterval(() => {
      fetchQueue(true);
    }, 15000);

    return () => clearInterval(interval);
  }, [fetchQueue]);

  const handleCallPatient = async (apptId: string) => {
    setError(null);
    setSuccessMessage(null);
    try {
      const token = localStorage.getItem('smiletech_token');
      const response = await fetch(`${apiUrl}/appointments/${apptId}/call`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.message || 'Falha ao chamar paciente.');
      }

      setSuccessMessage('Paciente chamado para a sala de atendimento!');
      fetchQueue(true);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Erro ao chamar paciente.';
      setError(msg);
    }
  };

  const handleOpenConcludeModal = (appt: Appointment) => {
    setSelectedAppt(appt);
    setSessionNotes('');
    setError(null);
    setConcludeModalOpen(true);
  };

  const handleConcludeAppointment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAppt) return;
    setConcludeLoading(true);
    setError(null);
    setSuccessMessage(null);

    try {
      const token = localStorage.getItem('smiletech_token');
      const response = await fetch(`${apiUrl}/appointments/${selectedAppt.id}/conclude`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          sessionNotes: sessionNotes.trim() || undefined,
        }),
      });

      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.message || 'Falha ao concluir atendimento.');
      }

      setSuccessMessage('Atendimento concluído e agendamento atualizado com sucesso!');
      setConcludeModalOpen(false);
      setSelectedAppt(null);
      fetchQueue(true);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Erro ao concluir atendimento.';
      setError(msg);
    } finally {
      setConcludeLoading(false);
    }
  };

  const formatTime = (isoString: string | null) => {
    if (!isoString) return '--:--';
    const d = new Date(isoString);
    return d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  };

  const waitingList = queue.filter((item) => item.status === 'WAITING');
  const inProgressList = queue.filter((item) => item.status === 'IN_PROGRESS');

  return (
    <div className="space-y-6">
      <ContentHeader
        title="Fila de Atendimento"
        subtitle="Monitore e controle a chegada e chamada dos pacientes em tempo real"
      >
        <Button
          variant="outline"
          size="sm"
          className="flex items-center gap-1.5"
          onClick={() => fetchQueue(true)}
          disabled={isRefreshing}
        >
          <RefreshCw size={14} className={isRefreshing ? 'animate-spin' : ''} />
          {isRefreshing ? 'Atualizando...' : 'Atualizar'}
        </Button>
      </ContentHeader>

      {/* Success/Error Alerts */}
      {successMessage && (
        <div className="bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-900/30 text-emerald-800 dark:text-emerald-300 px-4 py-3 rounded-lg flex items-start gap-2.5 text-sm">
          <CheckCircle size={16} className="mt-0.5 shrink-0" />
          <p>{successMessage}</p>
        </div>
      )}

      {error && (
        <div className="bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-900/30 text-red-800 dark:text-red-300 px-4 py-3 rounded-lg flex items-start gap-2.5 text-sm">
          <AlertCircle size={16} className="mt-0.5 shrink-0" />
          <p>{error}</p>
        </div>
      )}

      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 gap-2">
          <RefreshCw className="animate-spin text-[var(--st-primary)]" size={32} />
          <p className="text-sm opacity-60">Carregando fila de hoje...</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          
          {/* COLUMN 1: WAITING LIST */}
          <div
            className="rounded-lg border p-6 space-y-4 flex flex-col"
            style={{
              backgroundColor: 'var(--st-card-bg)',
              borderColor: 'var(--st-card-border)',
              boxShadow: 'var(--st-card-shadow)',
            }}
          >
            <div className="flex items-center justify-between border-b pb-3" style={{ borderColor: 'var(--st-card-border)' }}>
              <div className="flex items-center gap-2">
                <span className="flex h-2.5 w-2.5 rounded-full bg-amber-500" />
                <h2 className="text-base font-bold" style={{ color: 'var(--st-header-color)' }}>
                  Aguardando Atendimento
                </h2>
              </div>
              <span className="bg-amber-100 dark:bg-amber-950/40 text-amber-800 dark:text-amber-400 text-xs font-semibold px-2 py-0.5 rounded-full">
                {waitingList.length} {waitingList.length === 1 ? 'paciente' : 'pacientes'}
              </span>
            </div>

            {waitingList.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-center gap-2 opacity-50">
                <User size={36} />
                <p className="text-sm">Nenhum paciente aguardando na clínica.</p>
              </div>
            ) : (
              <div className="space-y-3 overflow-y-auto max-h-[500px] pr-1">
                {waitingList.map((appt, index) => (
                  <div
                    key={appt.id}
                    className="border rounded-lg p-4 flex items-start justify-between gap-4 transition-colors hover:bg-slate-50 dark:hover:bg-slate-900/10"
                    style={{ borderColor: 'var(--st-card-border)' }}
                  >
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 w-5 h-5 rounded-full flex items-center justify-center">
                          {index + 1}
                        </span>
                        <h3 className="font-semibold text-sm truncate" style={{ color: 'var(--st-header-color)' }}>
                          {appt.patient.name}
                        </h3>
                      </div>
                      <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs opacity-75">
                        <span className="flex items-center gap-1">
                          <Clock size={12} />
                          Check-in: {formatTime(appt.checkedInAt)}
                        </span>
                        <span>•</span>
                        <span>Agendado: {formatTime(appt.scheduledAt)}</span>
                      </div>
                      <div className="text-xs font-medium text-[var(--st-primary)]">
                        {appt.procedureType} • Dr(a). {appt.dentist.name}
                      </div>
                    </div>
                    
                    <Button
                      variant="teal"
                      size="sm"
                      className="shrink-0 flex items-center gap-1"
                      onClick={() => handleCallPatient(appt.id)}
                    >
                      <Play size={12} fill="currentColor" />
                      Chamar
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* COLUMN 2: IN PROGRESS LIST */}
          <div
            className="rounded-lg border p-6 space-y-4 flex flex-col"
            style={{
              backgroundColor: 'var(--st-card-bg)',
              borderColor: 'var(--st-card-border)',
              boxShadow: 'var(--st-card-shadow)',
            }}
          >
            <div className="flex items-center justify-between border-b pb-3" style={{ borderColor: 'var(--st-card-border)' }}>
              <div className="flex items-center gap-2">
                <span className="flex h-2.5 w-2.5 rounded-full bg-emerald-500 animate-pulse" />
                <h2 className="text-base font-bold" style={{ color: 'var(--st-header-color)' }}>
                  Em Atendimento
                </h2>
              </div>
              <span className="bg-emerald-100 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-400 text-xs font-semibold px-2 py-0.5 rounded-full">
                {inProgressList.length} ativo
              </span>
            </div>

            {inProgressList.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-center gap-2 opacity-50">
                <Sparkles size={36} />
                <p className="text-sm">Nenhum atendimento em andamento no momento.</p>
              </div>
            ) : (
              <div className="space-y-3 overflow-y-auto max-h-[500px] pr-1">
                {inProgressList.map((appt) => (
                  <div
                    key={appt.id}
                    className="border border-emerald-200 dark:border-emerald-900/30 rounded-lg p-4 flex items-start justify-between gap-4 bg-emerald-50/20 dark:bg-emerald-950/5"
                  >
                    <div className="space-y-1.5 min-w-0">
                      <h3 className="font-semibold text-sm truncate" style={{ color: 'var(--st-header-color)' }}>
                        {appt.patient.name}
                      </h3>
                      <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs opacity-75">
                        <span className="flex items-center gap-1">
                          <Clock size={12} />
                          Na sala de Dr(a). {appt.dentist.name}
                        </span>
                      </div>
                      <div className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
                        Procedimento: {appt.procedureType}
                      </div>
                    </div>

                    <Button
                      variant="teal"
                      size="sm"
                      className="shrink-0 flex items-center gap-1 bg-emerald-600 hover:bg-emerald-700 text-white"
                      onClick={() => handleOpenConcludeModal(appt)}
                    >
                      <CheckCircle size={12} />
                      Concluir
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* CONCLUDE APPOINTMENT MODAL */}
      {concludeModalOpen && selectedAppt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm"
            onClick={() => setConcludeModalOpen(false)}
          />

          {/* Dialog Panel */}
          <div
            className="relative w-full max-w-md rounded-xl border p-6 space-y-4 shadow-xl animation-fade-in"
            style={{
              backgroundColor: 'var(--st-card-bg)',
              borderColor: 'var(--st-card-border)',
            }}
          >
            <div>
              <h2 className="text-base font-bold" style={{ color: 'var(--st-header-color)' }}>
                Concluir Atendimento
              </h2>
              <p className="text-xs opacity-65">
                Paciente: {selectedAppt.patient.name} • Dr(a). {selectedAppt.dentist.name}
              </p>
            </div>

            <form onSubmit={handleConcludeAppointment} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold opacity-75">
                  Observações Clínicas / Detalhes do Atendimento (Opcional)
                </label>
                <textarea
                  placeholder="Descreva brevemente o procedimento realizado, recomendações ou próximas etapas do tratamento..."
                  value={sessionNotes}
                  onChange={(e) => setSessionNotes(e.target.value)}
                  rows={4}
                  className="w-full px-3 py-2 text-sm rounded-md border bg-transparent focus:outline-none focus:ring-2 focus:ring-[var(--st-primary)]/30 resize-none"
                  style={{
                    borderColor: 'var(--st-card-border)',
                    color: 'var(--st-header-color)',
                  }}
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t" style={{ borderColor: 'var(--st-card-border)' }}>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setConcludeModalOpen(false)}
                  disabled={concludeLoading}
                >
                  Cancelar
                </Button>
                <Button
                  type="submit"
                  variant="teal"
                  className="bg-emerald-600 hover:bg-emerald-700 text-white"
                  disabled={concludeLoading}
                >
                  {concludeLoading ? 'Salvando...' : 'Finalizar Atendimento'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
