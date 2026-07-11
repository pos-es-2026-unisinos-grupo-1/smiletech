import { useState } from 'react';
import {
  IonButton,
  IonContent,
  IonIcon,
  IonInput,
  IonPage,
} from '@ionic/react';
import { informationCircleOutline } from 'ionicons/icons';
import SmileTechLogo from '../components/SmileTechLogo';
import './Login.css';
import { formatEmail, isValidEmail } from '../utils/email';

const Login: React.FC = () => {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);

  const emailIsValid = isValidEmail(email);

  const handleEmailChange = (value: string) => {
    setEmail(formatEmail(value));
  };

  const handleSubmit = async () => {
    if (!emailIsValid || loading) return;

    setLoading(true);
    // TODO: integrar com API de magic link do paciente
    await new Promise((resolve) => setTimeout(resolve, 800));
    setLoading(false);
  };

  return (
    <IonPage>
      <IonContent fullscreen className="login-content">
        <div className="login-page">
          <header className="login-header">
            <SmileTechLogo />
            <h1 className="login-brand">SmileTech</h1>
            <p className="login-tagline">Seu sorriso conectado</p>
          </header>

          <main className="login-body">
            <div className="login-form">
              <h2 className="login-title">Acessar minha conta</h2>
              <p className="login-subtitle">Informe seu e-mail cadastrado no SmileTech.</p>

              <label className="login-label" htmlFor="email-input">
                E-mail
              </label>
              <IonInput
                id="email-input"
                className="login-input"
                type="email"
                inputMode="email"
                autocomplete="off"
                placeholder="exemplo@email.com"
                value={email}
                onIonInput={(event) => handleEmailChange(event.detail.value ?? '')}
              />

              <IonButton
                expand="block"
                className="login-button"
                disabled={!emailIsValid || loading}
                onClick={handleSubmit}
              >
                {loading ? 'Enviando...' : 'Acessar'}
              </IonButton>

              <div className="login-info-card">
                <IonIcon icon={informationCircleOutline} className="login-info-icon" />
                <p>
                  <strong>Primeiro acesso?</strong> Você receberá um link de acesso seguro no
                  e-mail cadastrado no SmileTech.
                </p>
              </div>
            </div>

            <footer className="login-footer">
              <p>SmileTech © {new Date().getFullYear()}</p>
            </footer>
          </main>
        </div>
      </IonContent>
    </IonPage>
  );
};

export default Login;
