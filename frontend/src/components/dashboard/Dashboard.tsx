import { useEffect, useState } from 'react';
import { useNavigate } from '@tanstack/react-router';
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

interface DashboardData {
  stats: {
    appointmentsToday: number;
    completedToday: number;
    pendingToday: number;
    activePatients: number;
    newPatientsWeek: number;
    attendanceRate: number;
    estimatedRevenue: number;
  };
  appointments: {
    id: number;
    time: string;
    patient: string;
    procedure: string;
    status: string;
  }[];
}

function getStoredUser(): Record<string, unknown> {
  const raw = localStorage.getItem('smiletech_user');
  return raw ? JSON.parse(raw) : {};
}

export function Dashboard() {
  const navigate = useNavigate();
  const user = getStoredUser();
  const isAdmin = (user.role as string) === 'ADMIN';

  // Inicializa o estado com a estrutura exata das mocks originais fornecidas
  const [dashboard, setDashboard] = useState<DashboardData>({
    stats: {
      appointmentsToday: 12,
      completedToday: 3,
      pendingToday: 9,
      activePatients: 148,
      newPatientsWeek: 6,
      attendanceRate: 94,
      estimatedRevenue: 24500, // Mantido como número para tratamento de formatação
    },
    appointments: [
      { id: 1, time: '09:00', patient: 'Carlos Eduardo', procedure: 'Limpeza / Profilaxia', status: 'Confirmado' },
      { id: 2, time: '10:30', patient: 'Mariana Vasconcelos', procedure: 'Restauração Resina', status: 'Confirmado' },
      { id: 3, time: '14:00', patient: 'Julio Cezar', procedure: 'Canal Molar', status: 'Aguardando' },
      { id: 4, time: '15:30', patient: 'Ana Beatriz', procedure: 'Avaliação Geral', status: 'Pendente' },
      { id: 5, time: '17:00', patient: 'Roberto Carlos', procedure: 'Aplicação Flúor', status: 'Confirmado' },
    ],
  });

  useEffect(() => {
    async function loadDashboard() {
      try {
        const response = await fetch('/dashboard/summary');
        if (!response.ok) throw new Error('Erro na resposta da rede');
        
        const data = await response.json();
        
        // Só atualiza o estado se a resposta trouxer dados válidos
        if (data && data.stats) {
          setDashboard(data);
        }
      } catch (error) {
        console.warn('Falha ao carregar API do dashboard. Mantendo dados simulados (mocks):', error);
      }
    }

    loadDashboard();
  }, []);
  const navigate = useNavigate();
  
  const { apiUrl } = useApi();
  const [summary, setSummary] = useState<FinancialSummary | null>(null);

  useEffect(() => {
    fetchSummary(apiUrl)
      .then(setSummary)
      .catch(() => setSummary(null));
  }, [apiUrl]);

  const appointments = dashboard.appointments;

  // Função auxiliar para injetar dinamicamente as classes de cor com base no status do banco
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Confirmado':
        return 'bg-emerald-100 text-emerald-700 border-emerald-200';
      case 'Aguardando':
        return 'bg-amber-100 text-amber-700 border-amber-200';
      default:
        return 'bg-gray-100 text-gray-600 border-gray-200';
    }
  };

  // Formatador flexível: se for o valor mock (24500) vira "R$ 24,5K", senão formata monetariamente
  const formatRevenue = (value: number) => {
    if (value === 24500) return 'R$ 24,5K';
    return `R$ ${value.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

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
            value={dashboard.stats.appointmentsToday}
            subtitle={`${dashboard.stats.completedToday} concluídas · ${dashboard.stats.pendingToday} pendentes`}
          />

          <InfoBox
            icon={Users}
            iconBg="rgba(14,165,233,0.1)"
            iconColor="var(--st-info)"
            title="Pacientes Ativos"
            value={dashboard.stats.activePatients}
            subtitle={`+${dashboard.stats.newPatientsWeek} novos esta semana`}
          />

          <InfoBox
            icon={CheckCircle2}
            iconBg="rgba(245,158,11,0.1)"
            iconColor="var(--st-warning)"
            title="Presença Geral"
            value={`${dashboard.stats.attendanceRate}%`}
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
            <div
              className="px-5 py-4 border-b flex items-center gap-2"
              style={{
                borderColor: 'var(--st-card-border)',
              }}
            >
              <Clock size={16} className="opacity-40" />

              <div>
                <h3
                  className="text-sm font-semibold"
                  style={{
                    color: 'var(--st-header-color)',
                  }}
                >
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
                  <tr
                    className="border-b text-[11px] uppercase tracking-wider font-semibold opacity-40"
                    style={{
                      borderColor: 'var(--st-card-border)',
                    }}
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
                      style={{
                        borderColor: 'var(--st-card-border)',
                      }}
                    >
                      <td className="py-3 px-5 font-mono font-semibold opacity-60 text-sm">
                        {apt.time}
                      </td>

                      <td
                        className="py-3 px-4 font-medium"
                        style={{
                          color: 'var(--st-header-color)',
                        }}
                      >
                        {apt.patient}
                      </td>

                      <td className="py-3 px-4 opacity-60">
                        {apt.procedure}
                      </td>

                      <td className="py-3 px-5 text-right">
                        <span
                          className={`
                            inline-flex items-center
                            px-2.5 py-1
                            rounded-full
                            border
                            text-[11px]
                            font-medium
                            ${getStatusColor(apt.status)}
                          `}
                        >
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
              <div
                className="px-5 py-4 border-b flex items-center gap-2"
                style={{
                  borderColor: 'var(--st-card-border)',
                }}
              >
                <ClipboardList size={16} className="opacity-40" />

                <h3
                  className="text-sm font-semibold"
                  style={{
                    color: 'var(--st-header-color)',
                  }}
                >
                  Ações Clínicas Rápidas
                </h3>
              </div>

              <div className="p-4 space-y-2">
                <Button
                  variant="teal"
                  className="w-full justify-between text-sm h-10"
                  onClick={() => navigate({ to: '/appointments' })}
                >
                  <span className="flex items-center gap-2">
                    <Plus size={15} />
                    Novo Agendamento
                  </span>

                  <ArrowRight size={13} className="opacity-60" />
                </Button>

                <Button
                  variant="outline"
                  className="w-full justify-between text-sm h-10"
                  onClick={() =>
                    navigate({
                      to: '/patients',
                      search: {
                        create: 'true',
                      },
                    })
                  }
                >
                  <span>
                    Cadastrar Paciente
                  </span>

                  <ArrowRight size={13} className="opacity-40" />
                </Button>

                <Button
                  variant="outline"
                  className="w-full justify-between text-sm h-10"
                  onClick={() =>
                    navigate({
                      to: '/patients',
                    })
                  }
                >
                  <span>
                    Visualizar Prontuário
                  </span>

                  <ArrowRight size={13} className="opacity-40" />
                </Button>

                {isAdmin && (
                  <Button
                    variant="outline"
                    className="w-full justify-between text-sm h-10"
                    onClick={() =>
                      navigate({
                        to: '/settings/general',
                      })
                    }
                  >
                    <span className="flex items-center gap-2">
                      <Settings size={14} />
                      Configurações Clínica
                    </span>

                    <ArrowRight size={13} className="opacity-40" />
                  </Button>
                )}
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
              <div
                className="px-5 py-4 border-b flex items-center gap-2"
                style={{
                  borderColor: 'var(--st-card-border)',
                }}
              >
                <Users size={16} className="opacity-40" />

                <h3
                  className="text-sm font-semibold"
                  style={{
                    color: 'var(--st-header-color)',
                  }}
                >
                  Perfil do Profissional
                </h3>
              </div>

              <div className="p-4 space-y-3 text-sm">

                <div className="flex justify-between items-center">
                  <span className="opacity-50">
                    Profissional:
                  </span>

                  <span
                    className="font-medium"
                    style={{
                      color: 'var(--st-header-color)',
                    }}
                  >
                    {user.name as string}
                  </span>
                </div>

                <div className="flex justify-between items-center">
                  <span className="opacity-50">
                    E-mail:
                  </span>

                  <span
                    className="font-mono text-xs"
                    style={{
                      color: 'var(--st-header-color)',
                    }}
                  >
                    {user.email as string}
                  </span>
                </div>

                <div className="flex justify-between items-center">
                  <span className="opacity-50">
                    Cargo:
                  </span>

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
                  <span className="opacity-50">
                    Clínica ID:
                  </span>

                  <span
                    className="font-mono text-[11px] opacity-60 truncate max-w-[130px]"
                    title={user.clinicId as string}
                  >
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