import { PrismaClient } from '@prisma/client';
import { hashPassword } from '../src/common/utils/crypto';

const prisma = new PrismaClient();

async function main() {
  console.log('Iniciando seed do banco de dados...');

  // Limpar dados antigos
  await prisma.loginAttempt.deleteMany({});
  await prisma.passwordRecoveryToken.deleteMany({});
  await prisma.appointment.deleteMany({});
  await prisma.scheduleBlock.deleteMany({});
  await prisma.dentistSchedule.deleteMany({});
  await prisma.document.deleteMany({});
  await prisma.anamnese.deleteMany({});
  await prisma.patient.deleteMany({});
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
      active: true,
    },
  });
  console.log(`Clínica criada: ${clinic.name} (${clinic.id})`);

  // Criar Segunda Clínica (Filial)
  const clinic2 = await prisma.clinic.create({
    data: {
      name: 'Clínica SmileTech Filial',
      cnpj: '98765432000188',
      phone: '51988888888',
      email: 'filial@smiletech.com',
      address: 'Av. Ipiranga, 6681 - Porto Alegre, RS',
      active: true,
    },
  });
  console.log(`Clínica criada: ${clinic2.name} (${clinic2.id})`);

  // Senhas hashadas
  const defaultPasswordHash = hashPassword('Senha123');

  // 2. Criar Usuário Administrador
  const adminUser = await prisma.user.create({
    data: {
      email: 'admin@smiletech.com',
      name: 'Admin SmileTech',
      passwordHash: defaultPasswordHash,
      role: 'ADMIN',
      clinics: {
        connect: [{ id: clinic.id }, { id: clinic2.id }]
      },
      active: true,
    },
  });
  console.log(`Usuário ADMIN criado: ${adminUser.email}`);

  // Vincular as clínicas como criadas pelo adminUser
  await prisma.clinic.update({
    where: { id: clinic.id },
    data: { createdById: adminUser.id },
  });
  await prisma.clinic.update({
    where: { id: clinic2.id },
    data: { createdById: adminUser.id },
  });

  // 3. Criar Usuário Dentista (Ativo)
  const dentistUser = await prisma.user.create({
    data: {
      email: 'dentista@smiletech.com',
      name: 'Dr. Cassio Fiuza',
      passwordHash: defaultPasswordHash,
      role: 'DENTIST',
      clinics: {
        connect: { id: clinic.id }
      },
      createdById: adminUser.id,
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
      clinics: {
        connect: { id: clinic.id }
      },
      createdById: adminUser.id,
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
      clinics: {
        connect: { id: clinic.id }
      },
      createdById: adminUser.id,
      active: false,
    },
  });
  console.log(`Usuário INATIVO criado: ${inactiveUser.email}`);

  // 6. Criar Clientes/Pacientes de Teste
  console.log('Criando pacientes de teste...');

  // Paciente 1: Completo com endereço, anamnese histórica e ativa, e documentos
  const patient1 = await prisma.patient.create({
    data: {
      name: 'Carlos Alberto Silva',
      email: 'carlos.alberto@gmail.com',
      phone: '51988888888',
      cpf: '12345678909',
      birthDate: new Date('1985-05-14'),
      cep: '90010000',
      street: 'Rua dos Andradas',
      number: '1234',
      complement: 'Apto 502',
      neighborhood: 'Centro Histórico',
      city: 'Porto Alegre',
      state: 'RS',
      clinicId: clinic.id,
      active: true,
    },
  });

  // Anamnese antiga (Histórica)
  await prisma.anamnese.create({
    data: {
      patientId: patient1.id,
      fileUrl: 'anamnese/carlos-anamnese-v1.pdf',
      fileName: 'Ficha Anamnese Carlos v1.pdf',
      uploadedById: dentistUser.id,
      active: false,
      createdAt: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000), // 30 dias atrás
    },
  });

  // Anamnese nova (Ativa)
  await prisma.anamnese.create({
    data: {
      patientId: patient1.id,
      fileUrl: 'anamnese/carlos-anamnese-v2.pdf',
      fileName: 'Ficha Anamnese Carlos Atual.pdf',
      uploadedById: dentistUser.id,
      active: true,
      createdAt: new Date(),
    },
  });

  // Documentos de exames do Carlos
  await prisma.document.create({
    data: {
      patientId: patient1.id,
      fileUrl: 'documents/carlos-panoramica.jpg',
      fileName: 'Radiografia Panoramica.jpg',
      fileType: 'RADIOGRAFIA',
      description: 'Radiografia panorâmica da arcada dentária completa',
      uploadedById: dentistUser.id,
      createdAt: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000),
    },
  });

  await prisma.document.create({
    data: {
      patientId: patient1.id,
      fileUrl: 'documents/carlos-exame-sangue.pdf',
      fileName: 'Exame de Sangue Coagulograma.pdf',
      fileType: 'EXAME',
      description: 'Exame de coagulação pré-cirurgia de implante',
      uploadedById: dentistUser.id,
      createdAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
    },
  });

  // Paciente 2: Maria Santos, cadastrada com endereço simplificado e CPF
  const patient2 = await prisma.patient.create({
    data: {
      name: 'Maria Eduarda Santos',
      email: 'maria.santos@yahoo.com.br',
      phone: '51977777777',
      cpf: '11122233396',
      birthDate: new Date('1992-10-22'),
      cep: '01001000',
      street: 'Praça da Sé',
      number: '100',
      complement: 'Sala 4B',
      neighborhood: 'Sé',
      city: 'São Paulo',
      state: 'SP',
      clinicId: clinic.id,
      active: true,
    },
  });

  // Anamnese da Maria (Ativa)
  await prisma.anamnese.create({
    data: {
      patientId: patient2.id,
      fileUrl: 'anamnese/maria-anamnese.pdf',
      fileName: 'Ficha Anamnese Maria.pdf',
      uploadedById: adminUser.id,
      active: true,
    },
  });

  // Paciente 3: João Souza, sem CPF ou e-mail, apenas telefone e endereço parcial (exemplo de cadastro simplificado)
  const patient3 = await prisma.patient.create({
    data: {
      name: 'João Pedro Souza',
      phone: '51966665555',
      birthDate: new Date('1978-01-30'),
      cep: '93022718',
      street: 'Avenida Unisinos',
      number: '950',
      neighborhood: 'Cristo Rei',
      city: 'São Leopoldo',
      state: 'RS',
      clinicId: clinic.id,
      active: true,
    },
  });

  // Paciente 4: Inativo (Soft deleted)
  const patient4 = await prisma.patient.create({
    data: {
      name: 'Mauricio Antigo Inativo',
      email: 'mauricio.inativo@gmail.com',
      phone: '51955554444',
      cpf: '44455566619',
      birthDate: new Date('1965-08-08'),
      clinicId: clinic.id,
      active: false,
    },
  });

  // Paciente 5: Pertence à clínica filial para testar o isolamento e troca de contexto
  const patient5 = await prisma.patient.create({
    data: {
      name: 'Juliana Ferreira',
      email: 'juliana.ferreira@outlook.com',
      phone: '51955551111',
      cpf: '55566677700',
      birthDate: new Date('1990-03-12'),
      clinicId: clinic2.id,
      active: true,
    },
  });

  console.log(`Pacientes criados:`);
  console.log(`- ${patient1.name} (Ativo, Anamneses e Docs)`);
  console.log(`- ${patient2.name} (Ativo, Anamnese)`);
  console.log(`- ${patient3.name} (Ativo, Endereço parcial)`);
  console.log(`- ${patient4.name} (Inativo)`);
  console.log(`- ${patient5.name} (Ativo na Filial)`);

  // 7. Grade de horários do dentista (Seg-Sex, 08:00-18:00, slots de 30 min)
  console.log('Configurando grade de horários do dentista...');
  for (let day = 1; day <= 5; day++) {
    await prisma.dentistSchedule.create({
      data: {
        clinicId: clinic.id,
        dentistId: dentistUser.id,
        dayOfWeek: day,
        startTime: '08:00',
        endTime: '18:00',
        slotIntervalMinutes: 30,
      },
    });
  }

  // 8. Agendamentos de exemplo
  console.log('Criando agendamentos de teste...');
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  tomorrow.setHours(9, 0, 0, 0);

  const nextWeek = new Date();
  nextWeek.setDate(nextWeek.getDate() + 7);
  nextWeek.setHours(14, 30, 0, 0);

  await prisma.appointment.create({
    data: {
      clinicId: clinic.id,
      patientId: patient1.id,
      dentistId: dentistUser.id,
      scheduledAt: tomorrow,
      durationMinutes: 30,
      procedureType: 'Consulta de avaliação',
      notes: 'Primeira consulta - queixa de sensibilidade',
      status: 'SCHEDULED',
      createdById: receptionistUser.id,
    },
  });

  await prisma.appointment.create({
    data: {
      clinicId: clinic.id,
      patientId: patient2.id,
      dentistId: dentistUser.id,
      scheduledAt: nextWeek,
      durationMinutes: 30,
      procedureType: 'Limpeza',
      status: 'CONFIRMED',
      createdById: receptionistUser.id,
    },
  });

  // Bloqueio de horário de exemplo (UC_010)
  const blockStart = new Date(tomorrow);
  blockStart.setHours(12, 0, 0, 0);
  const blockEnd = new Date(tomorrow);
  blockEnd.setHours(13, 0, 0, 0);

  await prisma.scheduleBlock.create({
    data: {
      clinicId: clinic.id,
      dentistId: dentistUser.id,
      startAt: blockStart,
      endAt: blockEnd,
      reason: 'Almoço / intervalo',
      createdById: dentistUser.id,
    },
  });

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
