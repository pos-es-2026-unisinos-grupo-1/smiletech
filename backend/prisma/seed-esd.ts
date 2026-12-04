import { PrismaClient } from '@prisma/client';
import { hashPassword } from '../src/common/utils/crypto';

/**
 * Seed idempotente dedicado ao ambiente distribuído ESD (`compose.esd.yml`).
 *
 * Diferente do `seed.ts` padrão (que limpa tabelas com `deleteMany`), este script
 * pode ser reexecutado com segurança a cada inicialização do container `migrate`,
 * garantindo o estado mínimo de demonstração sem apagar dados já criados:
 * - Clínica ativa ("Clínica SmileTech Central")
 * - Usuários ADMIN, DENTIST e RECEPTIONIST ativos
 * - Grade semanal completa do dentista (Domingo a Sábado, 08:00-18:00, slots de 30 min)
 * - Pacientes ativos com e-mail válido para disparo assíncrono via RabbitMQ -> Mailpit
 */
const prisma = new PrismaClient();

async function ensurePatient(params: {
  clinicId: string;
  name: string;
  email: string;
  phone: string;
  cpf: string;
}) {
  const existing = await prisma.patient.findFirst({
    where: {
      clinicId: params.clinicId,
      email: params.email,
    },
  });

  if (existing) {
    return prisma.patient.update({
      where: { id: existing.id },
      data: {
        name: params.name,
        phone: params.phone,
        active: true,
      },
    });
  }

  return prisma.patient.create({
    data: {
      clinicId: params.clinicId,
      name: params.name,
      email: params.email,
      phone: params.phone,
      cpf: params.cpf,
      active: true,
    },
  });
}

async function main() {
  console.log(
    '[SEED-ESD] Garantindo dados iniciais idempotentes para o ambiente ESD...',
  );

  const defaultPasswordHash = hashPassword('Senha123');

  // 1. Garante clínica principal ativa
  let clinic = await prisma.clinic.findFirst({
    where: {
      OR: [{ cnpj: '12345678000199' }, { name: 'Clínica SmileTech Central' }],
    },
  });

  if (!clinic) {
    clinic = await prisma.clinic.create({
      data: {
        name: 'Clínica SmileTech Central',
        cnpj: '12345678000199',
        phone: '51999999999',
        email: 'central@smiletech.com',
        address: 'Av. Unisinos, 950 - São Leopoldo, RS',
        active: true,
      },
    });
  } else if (!clinic.active) {
    clinic = await prisma.clinic.update({
      where: { id: clinic.id },
      data: { active: true },
    });
  }

  // 2. Garante usuário ADMIN
  const adminUser = await prisma.user.upsert({
    where: { email: 'admin@smiletech.com' },
    update: {
      active: true,
      blockedUntil: null,
      clinics: { connect: { id: clinic.id } },
    },
    create: {
      email: 'admin@smiletech.com',
      name: 'Admin SmileTech',
      passwordHash: defaultPasswordHash,
      role: 'ADMIN',
      active: true,
      clinics: { connect: { id: clinic.id } },
    },
  });

  if (!clinic.createdById) {
    await prisma.clinic.update({
      where: { id: clinic.id },
      data: { createdById: adminUser.id },
    });
  }

  // 3. Garante usuário DENTIST ativo vinculado à clínica
  const dentistUser = await prisma.user.upsert({
    where: { email: 'dentista@smiletech.com' },
    update: {
      active: true,
      blockedUntil: null,
      clinics: { connect: { id: clinic.id } },
    },
    create: {
      email: 'dentista@smiletech.com',
      name: 'Dr. Cassio Fiuza',
      passwordHash: defaultPasswordHash,
      role: 'DENTIST',
      active: true,
      createdById: adminUser.id,
      clinics: { connect: { id: clinic.id } },
    },
  });

  // 4. Garante usuário RECEPTIONIST ativo vinculado à clínica
  await prisma.user.upsert({
    where: { email: 'recepcao@smiletech.com' },
    update: {
      active: true,
      blockedUntil: null,
      clinics: { connect: { id: clinic.id } },
    },
    create: {
      email: 'recepcao@smiletech.com',
      name: 'Ana Recepcionista',
      passwordHash: defaultPasswordHash,
      role: 'RECEPTIONIST',
      active: true,
      createdById: adminUser.id,
      clinics: { connect: { id: clinic.id } },
    },
  });

  // 5. Garante grade de horários ativa para TODOS os 7 dias da semana (0 = Dom .. 6 = Sáb)
  for (let dayOfWeek = 0; dayOfWeek <= 6; dayOfWeek++) {
    await prisma.dentistSchedule.upsert({
      where: {
        clinicId_dentistId_dayOfWeek: {
          clinicId: clinic.id,
          dentistId: dentistUser.id,
          dayOfWeek,
        },
      },
      update: {
        startTime: '08:00',
        endTime: '18:00',
        slotIntervalMinutes: 30,
      },
      create: {
        clinicId: clinic.id,
        dentistId: dentistUser.id,
        dayOfWeek,
        startTime: '08:00',
        endTime: '18:00',
        slotIntervalMinutes: 30,
      },
    });
  }

  // 6. Garante pacientes ativos com e-mail válido para notificação assíncrona
  await ensurePatient({
    clinicId: clinic.id,
    name: 'Carlos Alberto Silva',
    email: 'carlos.alberto@gmail.com',
    phone: '51988888888',
    cpf: '12345678909',
  });

  await ensurePatient({
    clinicId: clinic.id,
    name: 'Maria Eduarda Santos',
    email: 'maria.santos@yahoo.com.br',
    phone: '51977777777',
    cpf: '11122233396',
  });

  console.log(
    `[SEED-ESD] Concluído com sucesso (clinicId=${clinic.id}, dentistId=${dentistUser.id}).`,
  );
}

main()
  .catch((error) => {
    console.error('[SEED-ESD] Falha ao executar seed idempotente:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
