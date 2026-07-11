import { useState } from 'react';
import { useHistory } from 'react-router-dom';
import {
  IonButton,
  IonContent,
  IonIcon,
  IonInput,
  IonPage,
} from '@ionic/react';
import { informationCircleOutline } from 'ionicons/icons';
import SmileTechLogo from '../../components/SmileTechLogo';
import { useAuth } from '../../contexts/AuthContext';
import { formatEmail, isValidEmail } from '../../utils/email';
import '../auth/AuthLayout.css';

const Login: React.FC = () => {
  const history = useHistory();
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);

  const emailIsValid = isValidEmail(email);

  const handleEmailChange = (value: string) => {
    setEmail(formatEmail(value));
  };

  const handleSubmit = async () => {
    if (!emailIsValid || loading) return;

    setLoading(true);
    await new Promise((resolve) => setTimeout(resolve, 600));
    login(email);
    setLoading(false);
    history.push('/verify');
  };

  return (
    <IonPage>
      <IonContent fullscreen className="auth-content">
        <div className="auth-page">
          <header className="auth-header">
            <SmileTechLogo />
            <h1 className="auth-brand">SmileTech</h1>
            <p className="auth-tagline">Cuidamos de você</p>
          </header>

          <main className="auth-body">
            <div className="auth-form">
              <h2 className="auth-title">Acessar minha conta</h2>
              <p className="auth-subtitle">
                Entre com seu e-mail para receber o código de acesso por e-mail.
              </p>

              <label className="auth-label" htmlFor="email-input">
                E-mail
              </label>
              <IonInput
                id="email-input"
                className="auth-input"
                type="email"
                inputMode="email"
                autocomplete="email"
                placeholder="Ex: seu@email.com"
                value={email}
                onIonInput={(event) => handleEmailChange(event.detail.value ?? '')}
              />

              <IonButton
                expand="block"
                className="auth-button"
                disabled={!emailIsValid || loading}
                onClick={handleSubmit}
              >
                {loading ? 'Enviando...' : 'Receber código por e-mail'}
              </IonButton>

              <div className="auth-info-card">
                <IonIcon icon={informationCircleOutline} className="auth-info-icon" />
                <p>
                  Caso ainda não seja paciente, procure uma das clínicas da rede SmileTech
                  para realizar seu cadastro.
                </p>
              </div>
            </div>

            <footer className="auth-footer">
              <div className="auth-footer-links">
                <button type="button">Políticas de privacidade</button>
                <button type="button">Termos e condições de uso</button>
              </div>
            </footer>
          </main>
        </div>
      </IonContent>
    </IonPage>
  );
};

export default Login;
