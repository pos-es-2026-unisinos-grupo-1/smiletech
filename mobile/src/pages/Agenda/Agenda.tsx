import { useEffect, useState } from 'react';
import { useHistory } from 'react-router-dom';
import { IonButton, IonContent, IonIcon, IonPage, IonSpinner } from '@ionic/react';
import { chevronForwardOutline } from 'ionicons/icons';
import StatusBadge from '../../components/StatusBadge';
import { useAuth } from '../../contexts/AuthContext';
import type { Appointment } from '../../types';
import { getAppointmentEmoji, getAppointmentIconColor } from '../../utils/appointments';
import '../../styles/app.css';
import './Agenda.css';

const Agenda: React.FC = () => {
  const history = useHistory();
  const { apiFetch, patientInfo } = useAuth();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadAgenda() {
      try {
        const data = await apiFetch('/v1/bff/agenda');
        setAppointments(data);
      } catch (error) {
        console.error('Falha ao carregar agenda:', error);
      } finally {
        setLoading(false);
      }
    }
    loadAgenda();
  }, []);

  const upcoming = appointments.filter((item) => item.group === 'upcoming');
  const historyItems = appointments.filter((item) => item.group === 'history');
  const firstName = patientInfo?.name ? patientInfo.name.split(' ')[0] : 'Paciente';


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
        </div>
      </IonContent>
    </IonPage>
  );
};

export default Agenda;
