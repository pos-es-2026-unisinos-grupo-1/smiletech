export class CreatePatientDto {
  name: string;
  email?: string;
  phone?: string;
  cpf?: string;
  birthDate?: string; // Formato ISO ou string YYYY-MM-DD
  cep?: string;
  street?: string;
  number?: string;
  complement?: string;
  neighborhood?: string;
  city?: string;
  state?: string;
}
