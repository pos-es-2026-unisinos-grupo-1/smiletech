import { useHistory, useParams } from 'react-router-dom';
import { useEffect, useState } from 'react';
import {
  IonBackButton,
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonPage,
  IonTitle,
  IonToolbar,
  IonSpinner,
} from '@ionic/react';
import StatusBadge from '../../components/StatusBadge';
import { useAuth } from '../../contexts/AuthContext';
import '../../styles/app.css';
import './AppointmentDetail.css';

const AppointmentDetail: React.FC = () => {
  const history = useHistory();
  const { id } = useParams<{ id: string }>();
  const { apiFetch } = useAuth();
  const [appointment, setAppointment] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadDetail() {
      try {
        const data = await apiFetch(`/v1/bff/agenda/${id}`);
        setAppointment(data);
      } catch (err) {
        console.error('Falha ao carregar detalhes da consulta:', err);
      } finally {
        setLoading(false);
      }
    }
    loadDetail();
  }, [id, apiFetch]);

  if (loading) {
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
          <div className="app-container" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '200px' }}>
            <IonSpinner color="primary" name="crescent" />
          </div>
        </IonContent>
      </IonPage>
    );
  }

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
            <div className="appointment-detail-row">
              <span>Clínica</span>
              <strong>{appointment.clinicName}</strong>
            </div>
            {appointment.clinicAddress && (
              <div className="appointment-detail-row">
                <span>Endereço</span>
                <strong>{appointment.clinicAddress}</strong>
              </div>
            )}
            {appointment.notes && (
              <div className="appointment-detail-row" style={{ flexDirection: 'column', alignItems: 'flex-start', borderTop: '1px solid var(--st-border)', paddingTop: '10px', marginTop: '10px' }}>
                <span style={{ marginBottom: '4px' }}>Minhas observações</span>
                <p style={{ margin: 0, fontSize: '0.875rem', color: 'var(--st-text)', lineHeight: 1.4 }}>{appointment.notes}</p>
              </div>
            )}
            {appointment.sessionNotes && (
              <div className="appointment-detail-row" style={{ flexDirection: 'column', alignItems: 'flex-start', borderTop: '1px solid var(--st-border)', paddingTop: '10px', marginTop: '10px', background: 'rgba(236, 253, 245, 0.5)', padding: '10px', borderRadius: '8px' }}>
                <span style={{ color: '#047857', fontWeight: 600, marginBottom: '4px' }}>Resumo do Atendimento (Clínico)</span>
                <p style={{ margin: 0, fontSize: '0.875rem', color: '#065f46', lineHeight: 1.4 }}>{appointment.sessionNotes}</p>
              </div>
            )}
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
