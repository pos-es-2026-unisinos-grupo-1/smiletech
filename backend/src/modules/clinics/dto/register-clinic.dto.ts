export class RegisterClinicDto {
  // Dados da Clínica
  clinicName: string;
  cnpj: string;
  clinicPhone?: string;
  clinicEmail?: string;
  clinicAddress?: string;

  // Dados do Administrador
  adminName: string;
  adminEmail: string;
  adminPasswordHash?: string; // Senha em texto claro que será hashada no serviço
  password?: string;
}
