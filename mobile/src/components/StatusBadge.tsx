import type { AppointmentStatus, PaymentStatus } from '../types';
import '../styles/app.css';

interface StatusBadgeProps {
  status: AppointmentStatus | PaymentStatus;
}

const statusClassMap: Record<string, string> = {
  Confirmado: 'status-badge--confirmado',
  Agendado: 'status-badge--agendado',
  Atendido: 'status-badge--atendido',
  Cancelado: 'status-badge--cancelado',
  Aguardando: 'status-badge--em-aberto',
  'Em atendimento': 'status-badge--pago',
  'Em aberto': 'status-badge--em-aberto',
  Vencido: 'status-badge--vencido',
  Pago: 'status-badge--pago',
};

const StatusBadge: React.FC<StatusBadgeProps> = ({ status }) => (
  <span className={`status-badge ${statusClassMap[status] ?? ''}`}>{status}</span>
);

export default StatusBadge;
