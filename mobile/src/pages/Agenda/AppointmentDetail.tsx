import { useHistory, useParams } from 'react-router-dom';
import {
  IonBackButton,
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonPage,
  IonTitle,
  IonToolbar,
} from '@ionic/react';
import StatusBadge from '../../components/StatusBadge';
import { appointments } from '../../data/mockData';
import '../../styles/app.css';
import './AppointmentDetail.css';

const AppointmentDetail: React.FC = () => {
  const history = useHistory();
  const { id } = useParams<{ id: string }>();
  const appointment = appointments.find((item) => item.id === id);

  if (!appointment) {
    return (
      <IonPage>
        <IonHeader className="stack-header">
          <IonToolbar>
            <IonButtons slot="start">
              <IonBackButton defaultHref="/app/agenda" text="" />
            </IonButtons>
            <IonTitle>Detalhes da consulta</IonTitle>
          </IonToolbar>
        </IonHeader>
        <IonContent className="app-screen">
          <div className="app-container">
            <p className="empty-message">Consulta não encontrada.</p>
          </div>
        </IonContent>
      </IonPage>
    );
  }

  return (
    <IonPage>
      <IonHeader className="stack-header">
        <IonToolbar>
          <IonButtons slot="start">
            <IonBackButton defaultHref="/app/agenda" text="" />
          </IonButtons>
          <IonTitle>Detalhes da consulta</IonTitle>
        </IonToolbar>
      </IonHeader>

      <IonContent fullscreen className="app-screen">
        <div className="app-container appointment-detail">
          <div className="appointment-detail-card">
            <StatusBadge status={appointment.status} />
            <h2>{appointment.title}</h2>

            <div className="appointment-detail-row">
              <span>Data</span>
              <strong>{appointment.dateLabel}</strong>
            </div>
            <div className="appointment-detail-row">
              <span>Horário</span>
              <strong>{appointment.time}</strong>
            </div>
            <div className="appointment-detail-row">
              <span>Profissional</span>
              <strong>{appointment.dentist}</strong>
            </div>
          </div>

          {appointment.group === 'upcoming' && (
            <div className="appointment-detail-actions">
              <IonButton expand="block" fill="outline" className="app-outline-button">
                Reagendar consulta
              </IonButton>
              <IonButton expand="block" fill="outline" className="app-ghost-button">
                Cancelar consulta
              </IonButton>
            </div>
          )}

          {appointment.group === 'history' && (
            <IonButton expand="block" fill="clear" onClick={() => history.push('/app/agenda/nova')}>
              Agendar nova consulta
            </IonButton>
          )}
        </div>
      </IonContent>
    </IonPage>
  );
};

export default AppointmentDetail;
