import { useState, useCallback } from 'react';
import { useHistory } from 'react-router-dom';
import { IonButton, IonContent, IonIcon, IonPage, IonSpinner, IonToast, useIonViewWillEnter } from '@ionic/react';
import { chevronForwardOutline } from 'ionicons/icons';
import StatusBadge from '../../components/StatusBadge';
import CheckinSheet from '../../components/CheckinSheet';
import { useAuth } from '../../contexts/AuthContext';
import type { Appointment } from '../../types';
import { getAppointmentEmoji, getAppointmentIconColor } from '../../utils/appointments';
import { sendAppointmentReminder } from '../../utils/localNotifications';
import '../../styles/app.css';
import './Agenda.css';

const Agenda: React.FC = () => {
  const history = useHistory();
  const { apiFetch, patientInfo } = useAuth();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [notificationFeedback, setNotificationFeedback] = useState<{
    message: string;
    color: 'success' | 'danger';
  } | null>(null);

  const [checkinAppt, setCheckinAppt] = useState<Appointment | null>(null);
  const [isCheckinOpen, setIsCheckinOpen] = useState(false);

  const loadAgenda = useCallback(async () => {
    try {
      const data = await apiFetch('/v1/bff/agenda');
      setAppointments(data);
    } catch (error) {
      console.error('Falha ao carregar agenda:', error);
    } finally {
      setLoading(false);
    }
  }, [apiFetch]);

  const loadPendingNotifications = useCallback(async () => {
    try {
      const pending = await apiFetch('/v1/bff/notifications') as Array<{
        id: string;
        appointment: Appointment;
      }>;

      let scheduledCount = 0;
      for (const notification of pending) {
        try {
          await sendAppointmentReminder(notification.appointment, {
            delayMs: 15000,
            notificationKey: notification.id,
          });
          await apiFetch(`/v1/bff/notifications/${notification.id}/consume`, {
            method: 'POST',
          });
          scheduledCount += 1;
        } catch (error) {
          console.error('Falha ao agendar notificação pendente:', error);
          setNotificationFeedback({
            message: error instanceof Error ? error.message : 'Não foi possível agendar o lembrete.',
            color: 'danger',
          });
        }
      }

      if (scheduledCount > 0) {
        setNotificationFeedback({
          message: `${scheduledCount} lembrete${scheduledCount > 1 ? 's' : ''} agendado${scheduledCount > 1 ? 's' : ''}. A notificação chegará em 15 segundos.`,
          color: 'success',
        });
      }
    } catch (error) {
      console.error('Falha ao buscar notificações pendentes:', error);
    }
  }, [apiFetch]);

  useIonViewWillEnter(() => {
    void loadAgenda();
    void loadPendingNotifications();
  }, [loadAgenda, loadPendingNotifications]);

  const upcoming = appointments.filter((item) => item.group === 'upcoming');
  const historyItems = appointments.filter((item) => item.group === 'history');
  const firstName = patientInfo?.name ? patientInfo.name.split(' ')[0] : 'Paciente';

  const isToday = (dateString: string) => {
    if (!dateString) return false;
    const apptDate = new Date(dateString);
    const today = new Date();
    return (
      apptDate.getDate() === today.getDate() &&
      apptDate.getMonth() === today.getMonth() &&
      apptDate.getFullYear() === today.getFullYear()
    );
  };

  const todayAppointment = appointments.find(
    (item) =>
      isToday(item.scheduledAt) &&
      (item.status === 'Agendado' || item.status === 'Confirmado')
  );

  return (
    <IonPage>
      <IonContent fullscreen className="app-screen">
        <div className="app-container agenda-page">
          <div className="agenda-header">
            <div>
              <h1 className="app-page-title">Minha Agenda</h1>
              <p className="app-page-subtitle">Olá, {firstName} 👋</p>
            </div>
            <IonButton
              className="agenda-new-button"
              onClick={() => history.push('/app/agenda/nova')}
            >
              Nova consulta
            </IonButton>
          </div>

          {todayAppointment && (
            <div className="agenda-checkin-banner">
              <div className="banner-info">
                <h3>Você tem uma consulta hoje!</h3>
                <p>{todayAppointment.title} às {todayAppointment.time} com {todayAppointment.dentist}</p>
              </div>
              <IonButton
                className="banner-checkin-btn"
                onClick={() => {
                  setCheckinAppt(todayAppointment);
                  setIsCheckinOpen(true);
                }}
              >
                Fazer Check-in
              </IonButton>
            </div>
          )}

          {loading ? (
            <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '200px' }}>
              <IonSpinner color="primary" name="crescent" />
            </div>
          ) : (
            <>
              <h2 className="app-section-label">PRÓXIMAS CONSULTAS</h2>
              {upcoming.length === 0 ? (
                <div className="app-card" style={{ padding: '20px', textAlign: 'center', color: '#64748b' }}>
                  Nenhuma consulta agendada.
                </div>
              ) : (
                upcoming.map((appointment) => (
                  <button
                    key={appointment.id}
                    type="button"
                    className="app-card app-card-clickable"
                    onClick={() => history.push(`/app/agenda/${appointment.id}`)}
                  >
                    <div
                      className="app-card-icon"
                      style={{ background: getAppointmentIconColor(appointment.status) }}
                    >
                      {getAppointmentEmoji(appointment.status)}
                    </div>
                    <div className="app-card-body">
                      <div className="app-card-top">
                        <h3 className="app-card-title">{appointment.title}</h3>
                        <StatusBadge status={appointment.status} />
                      </div>
                      <p className="app-card-meta">{appointment.dentist}</p>
                      <p className="app-card-meta">
                        {appointment.dateLabel} • {appointment.time}
                      </p>
                    </div>
                    <IonIcon icon={chevronForwardOutline} className="app-card-chevron" />
                  </button>
                ))
              )}

              <h2 className="app-section-label">HISTÓRICO</h2>
              {historyItems.length === 0 ? (
                <div className="app-card" style={{ padding: '20px', textAlign: 'center', color: '#64748b' }}>
                  Nenhuma consulta no histórico.
                </div>
              ) : (
                historyItems.map((appointment) => (
                  <button
                    key={appointment.id}
                    type="button"
                    className="app-card app-card-clickable"
                    onClick={() => history.push(`/app/agenda/${appointment.id}`)}
                  >
                    <div
                      className="app-card-icon"
                      style={{ background: getAppointmentIconColor(appointment.status) }}
                    >
                      {getAppointmentEmoji(appointment.status)}
                    </div>
                    <div className="app-card-body">
                      <div className="app-card-top">
                        <h3 className="app-card-title">{appointment.title}</h3>
                        <StatusBadge status={appointment.status} />
                      </div>
                      <p className="app-card-meta">{appointment.dentist}</p>
                      <p className="app-card-meta">
                        {appointment.dateLabel} • {appointment.time}
                      </p>
                    </div>
                    <IonIcon icon={chevronForwardOutline} className="app-card-chevron" />
                  </button>
                ))
              )}
            </>
          )}
          
          <CheckinSheet
            isOpen={isCheckinOpen}
            appointment={checkinAppt}
            onClose={() => setIsCheckinOpen(false)}
            onSuccess={loadAgenda}
          />
          <IonToast
            isOpen={notificationFeedback !== null}
            message={notificationFeedback?.message}
            color={notificationFeedback?.color}
            duration={3000}
            position="bottom"
            onDidDismiss={() => setNotificationFeedback(null)}
          />
        </div>
      </IonContent>
    </IonPage>
  );
};

export default Agenda;
