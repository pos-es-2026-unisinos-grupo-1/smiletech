// Camada de dados do módulo Financeiro — consome a API real do backend.

export type InvoiceStatus = 'PAID' | 'PENDING' | 'OVERDUE';
export type PaymentMethod = 'Pix' | 'Boleto' | 'Cartão' | 'Dinheiro';

export interface Invoice {
  id: string;
  patientId: string;
  patientName: string;
  description: string;
  amountCents: number;
  method: PaymentMethod;
  dueDate: string; // YYYY-MM-DD
  status: InvoiceStatus;
  paidAt: string | null;
}

export interface Expense {
  id: string;
  category: string;
  description: string;
  amountCents: number;
  date: string; // YYYY-MM-DD
}

export interface MonthlyPoint {
  label: string;
  revenueCents: number;
  expenseCents: number;
}

export interface FinancialSummary {
  totalReceivedCents: number;
  totalPendingCents: number;
  totalOverdueCents: number;
  totalExpensesCents: number;
  paidCount: number;
  pendingCount: number;
  overdueCount: number;
  expenseCount: number;
  monthly: MonthlyPoint[];
}

export interface DashboardAppointment {
  id: string;
  time: string;
  patient: string;
  procedure: string;
  status: string;
  statusLabel: string;
}

export interface DashboardSummary {
  todayAppointments: {
    total: number;
    completed: number;
    pending: number;
  };
  activePatients: number;
  newPatientsThisWeek: number;
  attendanceRate: number;
  upcomingToday: DashboardAppointment[];
  totalReceivedCents: number;
  pendingCount: number;
  overdueCount: number;
}

export interface PatientOption {
  id: string;
  name: string;
}

export interface EconomicIndicator {
  nome: string; // "Selic" | "CDI" | "IPCA"
  valor: number; // percentual (ex.: 14.25)
}

export interface CreateInvoicePayload {
  patientId: string;
  description: string;
  amountCents: number;
  dueDate: string;
  method: PaymentMethod;
  installments: number;
}

export interface UpdateInvoicePayload {
  patientId: string;
  description: string;
  amountCents: number;
  dueDate: string;
  method: PaymentMethod;
}

export interface CreateExpensePayload {
  category: string;
  description: string;
  amountCents: number;
  date: string;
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

const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

export function formatCents(cents: number): string {
  return brl.format(cents / 100);
}

export function formatDate(iso: string | null): string {
  if (!iso) return '—';
  const [year, month, day] = iso.split('-');
  return `${day}/${month}/${year}`;
}

export function todayIso(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

// Remove acentos e caixa para uma busca tolerante ("joao" acha "João").
export function normalizeText(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

// Converte o texto digitado (ex.: "80" ou "80,5") em centavos inteiros.
export function parseAmountToCents(raw: string): number {
  const num = parseFloat(raw.replace(',', '.'));
  return isFinite(num) ? Math.round(num * 100) : 0;
}

// Formata o texto digitado para sempre exibir 2 casas com vírgula ("80" -> "80,00").
export function formatCurrencyInput(raw: string): string {
  if (!raw.trim()) return '';
  const num = parseFloat(raw.replace(',', '.'));
  if (!isFinite(num)) return raw;
  return num.toFixed(2).replace('.', ',');
}

// ===== Chamadas à API =====

function authHeaders(): HeadersInit {
  const token = localStorage.getItem('smiletech_token');
  return { Authorization: `Bearer ${token}` };
}

async function handle<T>(response: Response): Promise<T> {
  if (!response.ok) {
    let message = 'Erro ao comunicar com o servidor.';
    try {
      const body = await response.json();
      message = body.message || message;
    } catch {
      // resposta sem corpo JSON
    }
    throw new Error(message);
  }
  return response.json() as Promise<T>;
}

export async function fetchInvoices(apiUrl: string): Promise<Invoice[]> {
  const res = await fetch(`${apiUrl}/invoices`, { headers: authHeaders() });
  return handle<Invoice[]>(res);
}

export async function fetchExpenses(apiUrl: string): Promise<Expense[]> {
  const res = await fetch(`${apiUrl}/expenses`, { headers: authHeaders() });
  return handle<Expense[]>(res);
}

export async function fetchSummary(apiUrl: string): Promise<FinancialSummary> {
  const res = await fetch(`${apiUrl}/financial/summary`, { headers: authHeaders() });
  return handle<FinancialSummary>(res);
}

export async function fetchDashboardSummary(apiUrl: string): Promise<DashboardSummary> {
  const res = await fetch(`${apiUrl}/dashboard/summary`, { headers: authHeaders() });
  return handle<DashboardSummary>(res);
}

export async function fetchIndicators(apiUrl: string): Promise<EconomicIndicator[]> {
  const res = await fetch(`${apiUrl}/financial/indicators`, { headers: authHeaders() });
  return handle<EconomicIndicator[]>(res);
}

export async function fetchPatientOptions(apiUrl: string): Promise<PatientOption[]> {
  const res = await fetch(`${apiUrl}/patients`, { headers: authHeaders() });
  const patients = await handle<{ id: string; name: string }[]>(res);
  return patients.map((p) => ({ id: p.id, name: p.name }));
}

export async function createInvoice(
  apiUrl: string,
  payload: CreateInvoicePayload,
): Promise<Invoice[]> {
  const res = await fetch(`${apiUrl}/invoices`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify(payload),
  });
  return handle<Invoice[]>(res);
}

export async function updateInvoice(
  apiUrl: string,
  id: string,
  payload: UpdateInvoicePayload,
): Promise<Invoice> {
  const res = await fetch(`${apiUrl}/invoices/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify(payload),
  });
  return handle<Invoice>(res);
}

export async function resendInvoiceEmail(apiUrl: string, id: string): Promise<{ message: string }> {
  const res = await fetch(`${apiUrl}/invoices/${id}/resend-email`, {
    method: 'POST',
    headers: authHeaders(),
  });
  return handle<{ message: string }>(res);
}

export async function fetchExpenseCategories(apiUrl: string): Promise<string[]> {
  const res = await fetch(`${apiUrl}/expenses/categories`, { headers: authHeaders() });
  return handle<string[]>(res);
}

export async function payInvoice(apiUrl: string, id: string): Promise<Invoice> {
  const res = await fetch(`${apiUrl}/invoices/${id}/pay`, {
    method: 'PATCH',
    headers: authHeaders(),
  });
  return handle<Invoice>(res);
}

export async function createExpense(
  apiUrl: string,
  payload: CreateExpensePayload,
): Promise<Expense> {
  const res = await fetch(`${apiUrl}/expenses`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify(payload),
  });
  return handle<Expense>(res);
}
