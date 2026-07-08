export type InvoiceStatus = 'PAID' | 'PENDING' | 'OVERDUE';
export type PaymentMethod = 'Pix' | 'Boleto' | 'Cartão' | 'Dinheiro';

export interface Invoice {
  id: number;
  dueDate: string; // ISO yyyy-mm-dd
  patient: string;
  description: string;
  method: PaymentMethod;
  amountCents: number;
  status: InvoiceStatus;
  paidAt?: string;
}

export interface Expense {
  id: number;
  date: string; // ISO yyyy-mm-dd
  category: string;
  description: string;
  amountCents: number;
}

export const PAYMENT_METHODS: PaymentMethod[] = ['Pix', 'Boleto', 'Cartão', 'Dinheiro'];

export const EXPENSE_CATEGORIES = [
  'Aluguel',
  'Materiais',
  'Laboratório',
  'Salários',
  'Serviços',
  'Impostos',
  'Outros',
];

// Demo patient list — mirrors names used across the app's mock screens
export const DEMO_PATIENTS = [
  'Ana Beatriz',
  'Carlos Eduardo',
  'Fernanda Lima',
  'Julio Cezar',
  'Luiza Andrade',
  'Mariana Vasconcelos',
  'Pedro Henrique',
  'Roberto Carlos',
];

export const SEED_INVOICES: Invoice[] = [
  { id: 1, dueDate: '2026-07-02', patient: 'Carlos Eduardo', description: 'Limpeza / Profilaxia', method: 'Pix', amountCents: 18000, status: 'PAID', paidAt: '2026-07-02' },
  { id: 2, dueDate: '2026-07-05', patient: 'Mariana Vasconcelos', description: 'Restauração Resina (2/3)', method: 'Cartão', amountCents: 25000, status: 'PAID', paidAt: '2026-07-04' },
  { id: 3, dueDate: '2026-07-10', patient: 'Julio Cezar', description: 'Tratamento de Canal (1/4)', method: 'Boleto', amountCents: 45000, status: 'PENDING' },
  { id: 4, dueDate: '2026-07-12', patient: 'Ana Beatriz', description: 'Clareamento Dental', method: 'Pix', amountCents: 60000, status: 'PENDING' },
  { id: 5, dueDate: '2026-06-28', patient: 'Roberto Carlos', description: 'Aplicação de Flúor', method: 'Boleto', amountCents: 9000, status: 'OVERDUE' },
  { id: 6, dueDate: '2026-06-20', patient: 'Fernanda Lima', description: 'Extração Siso (2/2)', method: 'Boleto', amountCents: 35000, status: 'OVERDUE' },
  { id: 7, dueDate: '2026-07-15', patient: 'Pedro Henrique', description: 'Avaliação + Raio-X', method: 'Dinheiro', amountCents: 12000, status: 'PENDING' },
  { id: 8, dueDate: '2026-07-01', patient: 'Luiza Andrade', description: 'Manutenção Aparelho', method: 'Pix', amountCents: 15000, status: 'PAID', paidAt: '2026-07-01' },
  { id: 9, dueDate: '2026-07-03', patient: 'Fernanda Lima', description: 'Prótese Fixa (1/2)', method: 'Cartão', amountCents: 120000, status: 'PAID', paidAt: '2026-07-03' },
  { id: 10, dueDate: '2026-07-04', patient: 'Julio Cezar', description: 'Raspagem Periodontal', method: 'Pix', amountCents: 85000, status: 'PAID', paidAt: '2026-07-04' },
  { id: 11, dueDate: '2026-07-06', patient: 'Pedro Henrique', description: 'Aparelho Ortodôntico — Instalação', method: 'Pix', amountCents: 95000, status: 'PAID', paidAt: '2026-07-06' },
  { id: 12, dueDate: '2026-07-07', patient: 'Roberto Carlos', description: 'Restauração (2 dentes)', method: 'Dinheiro', amountCents: 68000, status: 'PAID', paidAt: '2026-07-07' },
];

export const SEED_EXPENSES: Expense[] = [
  { id: 1, date: '2026-07-01', category: 'Aluguel', description: 'Aluguel da sala comercial', amountCents: 320000 },
  { id: 2, date: '2026-07-03', category: 'Materiais', description: 'Resina composta e brocas', amountCents: 87500 },
  { id: 3, date: '2026-07-05', category: 'Laboratório', description: 'Prótese — Lab OrthoDente', amountCents: 64000 },
  { id: 4, date: '2026-07-07', category: 'Serviços', description: 'Manutenção autoclave', amountCents: 28000 },
];

// Static history for the chart (previous months); the current month is computed live
export const REVENUE_HISTORY = [
  { label: 'Fev', revenueCents: 520000, expenseCents: 410000 },
  { label: 'Mar', revenueCents: 610000, expenseCents: 445000 },
  { label: 'Abr', revenueCents: 540000, expenseCents: 430000 },
  { label: 'Mai', revenueCents: 680000, expenseCents: 470000 },
  { label: 'Jun', revenueCents: 590000, expenseCents: 452000 },
];

const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

export function formatCents(cents: number): string {
  return brl.format(cents / 100);
}

export function formatDate(iso: string): string {
  const [year, month, day] = iso.split('-');
  return `${day}/${month}/${year}`;
}

export function todayIso(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

export function addMonths(iso: string, months: number): string {
  const [year, month, day] = iso.split('-').map(Number);
  const date = new Date(year, month - 1 + months, day);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

export function loadStored<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export const INVOICES_STORAGE_KEY = 'smiletech_financial_invoices';
export const EXPENSES_STORAGE_KEY = 'smiletech_financial_expenses';
