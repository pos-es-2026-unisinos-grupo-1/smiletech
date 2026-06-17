import { PrismaClient } from '@prisma/client';
import { hashPassword } from '../src/common/utils/crypto';

const prisma = new PrismaClient();

async function main() {
  console.log('Iniciando seed do banco de dados...');

  // Limpar dados antigos
  await prisma.loginAttempt.deleteMany({});
  await prisma.passwordRecoveryToken.deleteMany({});
  await prisma.user.deleteMany({});
  await prisma.clinic.deleteMany({});

  // 1. Criar Clínica de Teste
  const clinic = await prisma.clinic.create({
    data: {
      name: 'Clínica SmileTech Central',
      cnpj: '12345678000199',
      phone: '51999999999',
      email: 'central@smiletech.com',
      address: 'Av. Unisinos, 950 - São Leopoldo, RS',
    },
  });
  console.log(`Clínica criada: ${clinic.name} (${clinic.id})`);

  // Senhas hashadas
  const defaultPasswordHash = hashPassword('Senha123');

  // 2. Criar Usuário Administrador
  const adminUser = await prisma.user.create({
    data: {
      email: 'admin@smiletech.com',
      name: 'Admin SmileTech',
      passwordHash: defaultPasswordHash,
      role: 'ADMIN',
      clinicId: clinic.id,
      active: true,
    },
  });
  console.log(`Usuário ADMIN criado: ${adminUser.email}`);

  // 3. Criar Usuário Dentista (Ativo)
  const dentistUser = await prisma.user.create({
    data: {
      email: 'dentista@smiletech.com',
      name: 'Dr. Cassio Fiuza',
      passwordHash: defaultPasswordHash,
      role: 'DENTIST',
      clinicId: clinic.id,
      active: true,
    },
  });
  console.log(`Usuário DENTIST criado: ${dentistUser.email}`);

  // 4. Criar Usuário Recepcionista (Ativa)
  const receptionistUser = await prisma.user.create({
    data: {
      email: 'recepcao@smiletech.com',
      name: 'Ana Recepcionista',
      passwordHash: defaultPasswordHash,
      role: 'RECEPTIONIST',
      clinicId: clinic.id,
      active: true,
    },
  });
  console.log(`Usuário RECEPTIONIST criado: ${receptionistUser.email}`);

  // 5. Criar Usuário Inativo (para testar UC_001 - FE_04)
  const inactiveUser = await prisma.user.create({
    data: {
      email: 'inativo@smiletech.com',
      name: 'Usuário Desativado',
      passwordHash: defaultPasswordHash,
      role: 'RECEPTIONIST',
      clinicId: clinic.id,
      active: false,
    },
  });
  console.log(`Usuário INATIVO criado: ${inactiveUser.email}`);

  console.log('Seed finalizado com sucesso!');
}

main()
  .catch((e) => {
    console.error('Erro ao rodar o seed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
