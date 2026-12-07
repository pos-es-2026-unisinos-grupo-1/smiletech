/** Carga inicial sintética (SPEC, seção 4). Nenhum dado pessoal real. */

interface SeedDentist {
  id: number;
  name: string;
  specialty: string;
  days: number[];
  startTime: string;
  endTime: string;
  slotMinutes: number;
}

export const SEED_DENTISTS: readonly SeedDentist[] = [
  { id: 1, name: 'Dra. Ana Lima', specialty: 'Ortodontia', days: [1, 2, 3, 4, 5], startTime: '08:00', endTime: '17:00', slotMinutes: 30 },
  { id: 2, name: 'Dr. Bruno Souza', specialty: 'Endodontia', days: [2, 4], startTime: '13:00', endTime: '19:00', slotMinutes: 60 },
  { id: 3, name: 'Dra. Carla Menezes', specialty: 'Odontopediatria', days: [1, 3, 5], startTime: '08:00', endTime: '12:00', slotMinutes: 30 },
  { id: 4, name: 'Dr. André Lima', specialty: 'Implantodontia', days: [1, 2, 3, 4], startTime: '14:00', endTime: '20:00', slotMinutes: 60 },
];

export const SEED_PATIENTS: readonly { id: number; name: string; phone: string }[] = [
  { id: 1, name: 'Paciente Um da Silva', phone: '(51) 90000-0001' },
  { id: 2, name: 'Paciente Dois Pereira', phone: '(51) 90000-0002' },
  { id: 3, name: 'Paciente Três Oliveira', phone: '(51) 90000-0003' },
  { id: 4, name: 'Paciente Quatro Santos', phone: '(51) 90000-0004' },
  { id: 5, name: 'Paciente Cinco Costa', phone: '(51) 90000-0005' },
];
