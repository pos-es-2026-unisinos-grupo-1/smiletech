export interface CalendarBlock {
  id: string;
  startAt: string;
  endAt: string;
  reason: string | null;
  dentist: { id: string; name: string };
  createdBy: { id: string; name: string };
}

export interface CalendarAppointment {
  id: string;
  scheduledAt: string;
  durationMinutes: number;
  procedureType: string;
  status: string;
  patient: { id: string; name: string };
  dentist: { id: string; name: string };
}

export type CalendarView = 'day' | 'week' | 'month';

export interface DayViewProps {
  day: Date;
  appointments: CalendarAppointment[];
  blocks: CalendarBlock[];
  onSelect: (apt: CalendarAppointment) => void;
  onSelectBlock: (block: CalendarBlock) => void;
}

export interface WeekViewProps {
  days: Date[];
  appointments: CalendarAppointment[];
  blocks: CalendarBlock[];
  onSelect: (apt: CalendarAppointment) => void;
  onSelectBlock: (block: CalendarBlock) => void;
}

export interface MonthViewProps {
  days: Date[];
  currentMonth: number;
  appointments: CalendarAppointment[];
  onSelectDay: (day: Date) => void;
  onSelect: (apt: CalendarAppointment) => void;
}

export interface BlockDetailModalProps {
  block: CalendarBlock;
  canRemove: boolean;
  deleteLoading: boolean;
  onDelete: () => void;
  onClose: () => void;
}

export interface AppointmentDetailModalProps {
  appointment: CalendarAppointment;
  onClose: () => void;
}

export interface BlockFormWrapperProps {
  defaultDentistId?: string;
  defaultDate: Date;
  dentists: { id: string; name: string }[];
  onSuccess: (message: string) => void;
  onClose: () => void;
}
