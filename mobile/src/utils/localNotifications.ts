import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import type { Appointment } from '../types';

const REMINDER_CHANNEL_ID = 'appointment-reminders';

function notificationId(notificationKey: string) {
  let hash = 0;

  for (const character of notificationKey) {
    hash = (hash * 31 + character.charCodeAt(0)) & 0x7fffffff;
  }

  return hash || 1;
}

export async function sendAppointmentReminder(
  appointment: Appointment,
  options: { delayMs?: number; notificationKey?: string } = {},
) {
  if (!Capacitor.isNativePlatform()) {
    throw new Error('As notificações nativas só podem ser testadas no app Android ou iOS.');
  }

  let permission = await LocalNotifications.checkPermissions();

  if (permission.display === 'prompt' || permission.display === 'prompt-with-rationale') {
    permission = await LocalNotifications.requestPermissions();
  }

  if (permission.display !== 'granted') {
    throw new Error('Permita as notificações nas configurações do aparelho para enviar o lembrete.');
  }

  if (Capacitor.getPlatform() === 'android') {
    await LocalNotifications.createChannel({
      id: REMINDER_CHANNEL_ID,
      name: 'Lembretes de consultas',
      description: 'Avisos sobre consultas, exames e cirurgias agendadas.',
      importance: 5,
      visibility: 1,
      vibration: true,
    });
  }

  await LocalNotifications.schedule({
    notifications: [
      {
        id: notificationId(options.notificationKey ?? appointment.id),
        title: 'Lembrete SmileTech',
        body: `${appointment.title} em ${appointment.dateLabel}, às ${appointment.time}, com ${appointment.dentist}.`,
        schedule: { at: new Date(Date.now() + (options.delayMs ?? 1500)), allowWhileIdle: true },
        channelId: Capacitor.getPlatform() === 'android' ? REMINDER_CHANNEL_ID : undefined,
        extra: { appointmentId: appointment.id },
      },
    ],
  });
}
