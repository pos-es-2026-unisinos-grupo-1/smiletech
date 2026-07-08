export class CreateInvoiceDto {
  patientId: string;
  description: string;
  amountCents: number;
  dueDate: string; // Formato ISO ou YYYY-MM-DD
  method: string; // "Pix" | "Boleto" | "Cartão" | "Dinheiro"
  installments?: number; // Se > 1, gera N cobranças mensais divididas
}
