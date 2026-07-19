import { useState, useEffect, useCallback } from 'react';
import { User, Clock, Play, CheckCircle, RefreshCw, AlertCircle, Sparkles, QrCode, X, Printer } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ContentHeader } from '@/components/layout/ContentHeader';
import { useApi } from '@/contexts/ApiContext';
import { QRCodeSVG } from 'qrcode.react';
import { generateCheckinQrValue } from './checkin-qr';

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

  // QR Code Modal state
  const [qrModalOpen, setQrModalOpen] = useState(false);
  const [activeClinicId] = useState<string>(() => {
    const userRaw = localStorage.getItem('smiletech_user');
    if (userRaw) {
      try {
        const user = JSON.parse(userRaw);
        return user?.clinicId || '';
      } catch (err) {
        console.error('Erro ao ler clinicId do usuário', err);
      }
    }
    return '';
  });
  const [clinicName, setClinicName] = useState<string>('');

  useEffect(() => {
    let isMounted = true;
    async function fetchClinicName() {
      try {
        const token = localStorage.getItem('smiletech_token');
        if (!token || !activeClinicId) return;

        const response = await fetch(`${apiUrl}/clinics`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
        
        if (response.ok) {
          const clinics = await response.json();
          const activeClinic = clinics.find((c: { id: string; name: string }) => c.id === activeClinicId);
          if (activeClinic && isMounted) {
            setClinicName(activeClinic.name);
          }
        }
      } catch (err) {
        console.error('Erro ao obter dados da clínica', err);
      }
    }

    const timer = setTimeout(() => {
      if (activeClinicId) {
        fetchClinicName();
      }
    }, 0);

    return () => {
      isMounted = false;
      clearTimeout(timer);
    };
  }, [apiUrl, activeClinicId]);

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
    const timer = setTimeout(() => {
      fetchQueue();
    }, 0);

    // Auto refresh every 15 seconds
    const interval = setInterval(() => {
      fetchQueue(true);
    }, 15000);

    return () => {
      clearTimeout(timer);
      clearInterval(interval);
    };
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

  const handlePrint = () => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      alert('Por favor, ative as janelas pop-up para permitir a impressão do QR Code.');
      return;
    }
    const qrSvgElement = document.getElementById('checkin-qr-code-svg');
    const qrSvgHtml = qrSvgElement ? qrSvgElement.outerHTML : '';

    printWindow.document.write(`
      <html>
        <head>
          <title>Imprimir QR Code - ${clinicName || 'SmileTech'}</title>
          <style>
            body {
              font-family: system-ui, -apple-system, sans-serif;
              display: flex;
              flex-direction: column;
              align-items: center;
              justify-content: center;
              min-height: 100vh;
              margin: 0;
              padding: 20px;
              box-sizing: border-box;
              text-align: center;
              color: #0f172a;
              background-color: #ffffff;
            }
            .container {
              max-width: 400px;
              border: 2px dashed #cbd5e1;
              border-radius: 1.5rem;
              padding: 40px;
              background: white;
            }
            h1 {
              font-size: 1.75rem;
              font-weight: 800;
              margin: 0 0 10px 0;
              letter-spacing: -0.025em;
            }
            h2 {
              font-size: 1.125rem;
              color: #0f766e;
              margin: 0 0 30px 0;
              font-weight: 600;
            }
            .qr-wrapper {
              margin-bottom: 30px;
              padding: 15px;
              border: 1px solid #e2e8f0;
              border-radius: 1rem;
              display: inline-block;
              background: #f8fafc;
            }
            .qr-wrapper svg {
              display: block;
              width: 240px;
              height: 240px;
            }
            p {
              font-size: 0.875rem;
              line-height: 1.6;
              color: #475569;
              margin: 0;
            }
            .badge {
              display: inline-block;
              margin-top: 15px;
              font-size: 0.75rem;
              font-weight: 700;
              text-transform: uppercase;
              letter-spacing: 0.05em;
              background-color: #f0fdf4;
              color: #15803d;
              padding: 4px 12px;
              border-radius: 9999px;
            }
            @media print {
              body {
                min-height: auto;
              }
              .container {
                border: none;
                padding: 20px;
              }
            }
          </style>
        </head>
        <body>
          <div class="container">
            <h1>Check-in por QR Code</h1>
            <h2>${clinicName || 'SmileTech'}</h2>
            <div class="qr-wrapper">
              ${qrSvgHtml}
            </div>
            <p>Abra o aplicativo <strong>SmileTech Paciente</strong> no celular e use o leitor de QR Code para confirmar sua presença na fila.</p>
            <div class="badge">Check-in Ativo</div>
          </div>
          <script>
            window.onload = function() {
              window.print();
              setTimeout(function() { window.close(); }, 500);
            };
          </script>
        </body>
      </html>
    `);
    printWindow.document.close();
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
        <div className="flex items-center gap-2">
          {activeClinicId && (
            <div className="relative group">
              <Button
                variant="outline"
                size="sm"
                className="flex items-center gap-1.5 hover:bg-slate-50 dark:hover:bg-slate-900/20"
                onClick={() => setQrModalOpen(true)}
              >
                <QrCode size={14} />
                QR Code de Check-in
              </Button>
              <div className="absolute right-0 top-full mt-2 hidden group-hover:block z-50 w-56 p-2.5 text-[11px] rounded-lg shadow-xl border bg-slate-950 text-slate-100 border-slate-800 pointer-events-none transition-all duration-200 leading-normal">
                Exibe o QR Code na tela para que os pacientes na recepção façam check-in pelo celular.
              </div>
            </div>
          )}

          <div className="relative group">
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
            <div className="absolute right-0 top-full mt-2 hidden group-hover:block z-50 w-56 p-2.5 text-[11px] rounded-lg shadow-xl border bg-slate-950 text-slate-100 border-slate-800 pointer-events-none transition-all duration-200 leading-normal">
              Atualiza a fila de atendimento imediatamente.
              <span className="block mt-1 font-semibold text-[var(--st-primary)] text-[10px]">Atualização automática ativa (a cada 15s).</span>
            </div>
          </div>
        </div>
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

      {/* QR CODE MODAL */}
      {qrModalOpen && activeClinicId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm transition-opacity duration-300"
            onClick={() => setQrModalOpen(false)}
          />

          {/* Dialog Panel */}
          <div
            className="relative w-full max-w-sm rounded-xl border p-6 space-y-6 shadow-xl transform transition-all scale-100 duration-300 flex flex-col items-center text-center animation-fade-in"
            style={{
              backgroundColor: 'var(--st-card-bg)',
              borderColor: 'var(--st-card-border)',
            }}
          >
            <button
              onClick={() => setQrModalOpen(false)}
              className="absolute top-4 right-4 p-1.5 rounded-md opacity-55 hover:opacity-100 hover:bg-black/5 dark:hover:bg-white/5 transition-all cursor-pointer"
              style={{ color: 'var(--st-header-color)' }}
            >
              <X size={16} />
            </button>

            <div className="space-y-1">
              <h2 className="text-base font-bold tracking-tight" style={{ color: 'var(--st-header-color)' }}>
                Check-in por QR Code
              </h2>
              {clinicName && (
                <p className="text-xs font-semibold text-[var(--st-primary)] leading-none">
                  {clinicName}
                </p>
              )}
            </div>

            <div className="bg-white p-4 rounded-xl shadow-inner border border-slate-100 flex items-center justify-center">
              <QRCodeSVG
                id="checkin-qr-code-svg"
                value={generateCheckinQrValue(activeClinicId)}
                size={180}
                level="Q"
                includeMargin={false}
              />
            </div>

            <div className="space-y-3 max-w-[260px]">
              <p className="text-xs opacity-70 leading-relaxed" style={{ color: 'var(--st-header-color)' }}>
                Abra o aplicativo <strong>SmileTech Paciente</strong> no celular e use o leitor de QR Code para confirmar sua presença.
              </p>
              <span className="inline-block text-[10px] uppercase tracking-wider font-bold bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 px-2 py-0.5 rounded-full">
                Check-in Ativo
              </span>
            </div>

            <div className="w-full pt-4 border-t flex gap-2" style={{ borderColor: 'var(--st-card-border)' }}>
              <Button
                type="button"
                variant="outline"
                className="flex-1 flex items-center justify-center gap-1.5"
                onClick={handlePrint}
              >
                <Printer size={14} />
                Imprimir
              </Button>
              <Button
                type="button"
                variant="outline"
                className="flex-1"
                onClick={() => setQrModalOpen(false)}
              >
                Fechar
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
