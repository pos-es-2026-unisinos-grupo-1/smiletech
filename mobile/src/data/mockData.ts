import type {
  AnamnesisRecord,
  Appointment,
  PatientDocument,
  PatientProfile,
  Payment,
} from '../types';

export const patientProfile: PatientProfile = {
  name: 'Maria Eduarda Santos',
  cpf: '111.222.333-99',
  birthDate: '22/10/1992',
  phone: '(51) 97777-7777',
  email: 'maria.eduarda@gmail.com',
  address: 'Av. Unisinos, 950, Apt 45B, São Leopoldo, RS',
};

export const dentists = ['Dr. Cássio Fluza', 'Dra. Juliana Matos'];

export const timeSlots = ['08:00', '09:00', '10:30', '14:00', '15:30', '16:30'];

export const appointments: Appointment[] = [
  {
    id: '1',
    title: 'Limpeza / Profilaxia',
    dentist: 'Dr. Cássio Fluza',
    dateLabel: 'qua., 15 de jul. de 2026',
    time: '09:00',
    status: 'Confirmado',
    group: 'upcoming',
    clinicId: 'mock-clinic-id',
    scheduledAt: '2026-07-15T09:00:00.000Z',
  },
  {
    id: '2',
    title: 'Consulta de Avaliação',
    dentist: 'Dra. Juliana Matos',
    dateLabel: 'seg., 03 de ago. de 2026',
    time: '14:30',
    status: 'Agendado',
    group: 'upcoming',
    clinicId: 'mock-clinic-id',
    scheduledAt: '2026-08-03T14:30:00.000Z',
  },
  {
    id: '3',
    title: 'Restauração Resina',
    dentist: 'Dr. Cássio Fluza',
    dateLabel: 'sáb., 20 de jun. de 2026',
    time: '10:00',
    status: 'Atendido',
    group: 'history',
    clinicId: 'mock-clinic-id',
    scheduledAt: '2026-06-20T10:00:00.000Z',
  },
  {
    id: '4',
    title: 'Canal Molar',
    dentist: 'Dra. Juliana Matos',
    dateLabel: 'ter., 12 de mai. de 2026',
    time: '15:00',
    status: 'Cancelado',
    group: 'history',
    clinicId: 'mock-clinic-id',
    scheduledAt: '2026-05-12T15:00:00.000Z',
  },
];

export const openPayments: Payment[] = [
  {
    id: 'p1',
    title: 'Tratamento de Canal — Molar',
    amount: 1800,
    dueDate: '20 de jul. de 2026',
    status: 'Em aberto',
    installment: 'Parcela 2/3',
    pixCode: '00020126580014br.gov.bcb.pix0136123e4567-e12b-12d1-a456-426655440000',
    boletoLine: '23790.00100 10000.000001 00000.000000 1 00 000000018000',
  },
  {
    id: 'p2',
    title: 'Restauração Resina',
    amount: 380,
    dueDate: '05 de jul. de 2026',
    status: 'Vencido',
    pixCode: '00020126580014br.gov.bcb.pix0136123e4567-e12b-12d1-a456-426655440001',
    boletoLine: '23790.00100 10000.000001 00000.000000 1 00 000000003800',
  },
];

export const paymentHistory: Payment[] = [
  { id: 'h1', title: 'Limpeza / Profilaxia', amount: 150, dueDate: '20 de jun. de 2026', status: 'Pago' },
  { id: 'h2', title: 'Consulta de Avaliação', amount: 200, dueDate: '15 de jun. de 2026', status: 'Pago' },
  { id: 'h3', title: 'Aplicação de Flúor', amount: 120, dueDate: '10 de jun. de 2026', status: 'Pago' },
];

export const anamnesisRecords: AnamnesisRecord[] = [
  {
    id: 'a1',
    title: 'Anamnese Geral',
    date: '10 de mar. de 2026',
    summary: 'Sem alergias a medicamentos conhecidas. Histórico de hipertensão leve.',
  },
  {
    id: 'a2',
    title: 'Anamnese Odontológica',
    date: '05 de nov. de 2025',
    summary: 'Bruxismo noturno. Sensibilidade dentária em molares superiores.',
  },
];

export const patientDocuments: PatientDocument[] = [
  { id: 'd1', title: 'Raio-X Panorâmico', type: 'Exame', date: '15 de jun. de 2026', icon: 'tooth' },
  { id: 'd2', title: 'Orçamento — Canal Molar', type: 'Documento', date: '20 de mar. de 2026', icon: 'folder' },
  { id: 'd3', title: 'Foto Intraoral — Molar 36', type: 'Exame', date: '10 de nov. de 2025', icon: 'camera' },
  { id: 'd4', title: 'Declaração de Comparecimento', type: 'Documento', date: '02 de ago. de 2025', icon: 'clipboard' },
];

export function formatCurrency(value: number) {
  return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

export const totalOpenAmount = openPayments.reduce((sum, payment) => sum + payment.amount, 0);
