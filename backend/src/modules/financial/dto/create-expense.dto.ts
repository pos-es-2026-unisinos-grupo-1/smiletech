export class CreateExpenseDto {
  category: string;
  description: string;
  amountCents: number;
  date: string; // Formato ISO ou YYYY-MM-DD
}
