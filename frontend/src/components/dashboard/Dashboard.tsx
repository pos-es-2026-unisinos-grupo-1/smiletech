import {
  Calendar,
  Users,
  CheckCircle2,
  DollarSign,
  Plus,
  ArrowRight,
  Clock,
  Settings,
  ClipboardList,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { ContentHeader } from '@/components/layout/ContentHeader';
import { InfoBox } from '@/components/widgets/InfoBox';
import { useNavigate } from '@tanstack/react-router';
import { useApi } from '@/contexts/ApiContext';
import { fetchSummary, formatCents, type FinancialSummary } from '@/components/financial/data';

function getStoredUser(): Record<string, unknown> {
  const raw = localStorage.getItem('smiletech_user');
  return raw ? JSON.parse(raw) : {};
}

export function Dashboard() {
  const user = getStoredUser();
  const navigate = useNavigate();
  
  const { apiUrl } = useApi();
  const [summary, setSummary] = useState<FinancialSummary | null>(null);

  useEffect(() => {
    fetchSummary(apiUrl)
      .then(setSummary)
      .catch(() => setSummary(null));
  }, [apiUrl]);

  const appointments = [
    { id: 1, time: '09:00', patient: 'Carlos Eduardo', procedure: 'Limpeza / Profilaxia', status: 'Confirmado', statusColor: 'bg-emerald-100 text-emerald-700 border-emerald-200' },
    { id: 2, time: '10:30', patient: 'Mariana Vasconcelos', procedure: 'Restauração Resina', status: 'Confirmado', statusColor: 'bg-emerald-100 text-emerald-700 border-emerald-200' },
    { id: 3, time: '14:00', patient: 'Julio Cezar', procedure: 'Canal Molar', status: 'Aguardando', statusColor: 'bg-amber-100 text-amber-700 border-amber-200' },
    { id: 4, time: '15:30', patient: 'Ana Beatriz', procedure: 'Avaliação Geral', status: 'Pendente', statusColor: 'bg-gray-100 text-gray-600 border-gray-200' },
    { id: 5, time: '17:00', patient: 'Roberto Carlos', procedure: 'Aplicação Flúor', status: 'Confirmado', statusColor: 'bg-emerald-100 text-emerald-700 border-emerald-200' },
  ];

  return (
    <>
      <ContentHeader
        title="Dashboard"
        breadcrumbs={[
          { label: 'Home', href: '/dashboard' },
          { label: 'Dashboard' },
        ]}
      />

      <div className="p-6 space-y-6">
        {/* Welcome */}
        <div>
          <h2 className="text-xl font-semibold tracking-tight" style={{ color: 'var(--st-header-color)' }}>
            Olá, {user.name as string} 👋
          </h2>
          <p className="text-sm opacity-50 mt-0.5">
            Gerencie seus atendimentos e compromissos clínicos para o dia de hoje.
          </p>
        </div>

        {/* Stats Grid — Info Boxes */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <InfoBox
            icon={Calendar}
            iconBg="rgba(13,148,136,0.1)"
            iconColor="var(--st-primary)"
            title="Consultas Hoje"
            value={12}
            subtitle="3 concluídas · 9 pendentes"
          />
          <InfoBox
            icon={Users}
            iconBg="rgba(14,165,233,0.1)"
            iconColor="var(--st-info)"
            title="Pacientes Ativos"
            value={148}
            subtitle="+6 novos esta semana"
          />
          <InfoBox
            icon={CheckCircle2}
            iconBg="rgba(245,158,11,0.1)"
            iconColor="var(--st-warning)"
            title="Presença Geral"
            value="94%"
            subtitle="Taxa semanal de presença"
          />
          <InfoBox
            icon={DollarSign}
            iconBg="rgba(34,197,94,0.1)"
            iconColor="var(--st-success)"
            title="Faturamento Recebido"
            value={summary ? formatCents(summary.totalReceivedCents) : '—'}
            subtitle={summary ? `${summary.pendingCount + summary.overdueCount} cobranças em aberto` : 'Carregando...'}
          />
        </div>

        {/* Main Content */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          {/* Appointments Table */}
          <div
            className="lg:col-span-2 rounded-lg border overflow-hidden"
            style={{
              backgroundColor: 'var(--st-card-bg)',
              borderColor: 'var(--st-card-border)',
              boxShadow: 'var(--st-card-shadow)',
            }}
          >
            <div className="px-5 py-4 border-b flex items-center gap-2" style={{ borderColor: 'var(--st-card-border)' }}>
              <Clock size={16} className="opacity-40" />
              <div>
                <h3 className="text-sm font-semibold" style={{ color: 'var(--st-header-color)' }}>
                  Próximas Consultas do Dia
                </h3>
                <p className="text-[11px] opacity-40 mt-0.5">
                  Lista ordenada de atendimentos agendados para hoje.
                </p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b text-[11px] uppercase tracking-wider font-semibold opacity-40"
                    style={{ borderColor: 'var(--st-card-border)' }}
                  >
                    <th className="py-3 px-5">Horário</th>
                    <th className="py-3 px-4">Paciente</th>
                    <th className="py-3 px-4">Procedimento</th>
                    <th className="py-3 px-5 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="text-sm">
                  {appointments.map((apt) => (
                    <tr
                      key={apt.id}
                      className="border-b last:border-b-0 hover:bg-black/[0.02] transition-colors"
                      style={{ borderColor: 'var(--st-card-border)' }}
                    >
                      <td className="py-3 px-5 font-mono font-semibold opacity-60 text-sm">{apt.time}</td>
                      <td className="py-3 px-4 font-medium" style={{ color: 'var(--st-header-color)' }}>{apt.patient}</td>
                      <td className="py-3 px-4 opacity-60">{apt.procedure}</td>
                      <td className="py-3 px-5 text-right">
                        <span className={`inline-flex items-center px-2.5 py-1 rounded-full border text-[11px] font-medium ${apt.statusColor}`}>
                          {apt.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Quick Actions + Profile */}
          <div className="space-y-6">
            {/* Quick Actions */}
            <div
              className="rounded-lg border overflow-hidden"
              style={{
                backgroundColor: 'var(--st-card-bg)',
                borderColor: 'var(--st-card-border)',
                boxShadow: 'var(--st-card-shadow)',
              }}
            >
              <div className="px-5 py-4 border-b flex items-center gap-2" style={{ borderColor: 'var(--st-card-border)' }}>
                <ClipboardList size={16} className="opacity-40" />
                <h3 className="text-sm font-semibold" style={{ color: 'var(--st-header-color)' }}>
                  Ações Clínicas Rápidas
                </h3>
              </div>
              <div className="p-4 space-y-2">
                <Button onClick={() => navigate({ to: '/appointments' })} variant="teal" className="w-full justify-between text-sm h-10">
                  <span className="flex items-center gap-2">
                    <Plus size={15} />
                    Novo Agendamento
                  </span>
                  <ArrowRight size={13} className="opacity-60" />
                </Button>

                <Button variant="outline" className="w-full justify-between text-sm h-10">
                  <span>Cadastrar Paciente</span>
                  <ArrowRight size={13} className="opacity-40" />
                </Button>

                <Button variant="outline" className="w-full justify-between text-sm h-10">
                  <span>Visualizar Prontuário</span>
                  <ArrowRight size={13} className="opacity-40" />
                </Button>

                <Button variant="outline" className="w-full justify-between text-sm h-10">
                  <span className="flex items-center gap-2">
                    <Settings size={14} />
                    Configurações Clínica
                  </span>
                  <ArrowRight size={13} className="opacity-40" />
                </Button>
              </div>
            </div>

            {/* Profile Info */}
            <div
              className="rounded-lg border overflow-hidden"
              style={{
                backgroundColor: 'var(--st-card-bg)',
                borderColor: 'var(--st-card-border)',
                boxShadow: 'var(--st-card-shadow)',
              }}
            >
              <div className="px-5 py-4 border-b flex items-center gap-2" style={{ borderColor: 'var(--st-card-border)' }}>
                <Users size={16} className="opacity-40" />
                <h3 className="text-sm font-semibold" style={{ color: 'var(--st-header-color)' }}>
                  Perfil do Profissional
                </h3>
              </div>
              <div className="p-4 space-y-3 text-sm">
                <div className="flex justify-between items-center">
                  <span className="opacity-50">Profissional:</span>
                  <span className="font-medium" style={{ color: 'var(--st-header-color)' }}>{user.name as string}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="opacity-50">E-mail:</span>
                  <span className="font-mono text-xs" style={{ color: 'var(--st-header-color)' }}>{user.email as string}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="opacity-50">Cargo:</span>
                  <span
                    className="px-2 py-0.5 rounded-full text-[11px] font-medium border"
                    style={{
                      backgroundColor: 'rgba(13,148,136,0.08)',
                      color: 'var(--st-primary)',
                      borderColor: 'rgba(13,148,136,0.2)',
                    }}
                  >
                    {user.role as string}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="opacity-50">Clínica ID:</span>
                  <span className="font-mono text-[11px] opacity-60 truncate max-w-[130px]" title={user.clinicId as string}>
                    {user.clinicId as string}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
