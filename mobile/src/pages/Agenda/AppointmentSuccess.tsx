import { useHistory, useLocation } from 'react-router-dom';
import { IonButton, IonContent, IonPage } from '@ionic/react';
import '../../styles/app.css';
import './AppointmentSuccess.css';

interface SuccessState {
  procedure?: string;
  dentist?: string;
  date?: string;
  time?: string;
}

const AppointmentSuccess: React.FC = () => {
  const history = useHistory();
  const location = useLocation<SuccessState>();
  const { procedure = 'Limpeza', dentist = 'Dr. Cássio Fluza', date = 'sáb., 11 de jul. de 2026', time = '15:30' } =
    location.state ?? {};

  return (
    <IonPage>
      <IonContent fullscreen className="app-screen">
        <div className="appointment-success">
          <div className="success-icon">✓</div>
          <h1>Consulta agendada!</h1>
          <p>
            {procedure} com {dentist} em {date} às {time}.
          </p>
          <IonButton
            expand="block"
            className="app-primary-button"
            onClick={() => history.replace('/app/agenda')}
          >
            Ver minha agenda
          </IonButton>
        </div>
      </IonContent>
    </IonPage>
  );
};

export default AppointmentSuccess;
