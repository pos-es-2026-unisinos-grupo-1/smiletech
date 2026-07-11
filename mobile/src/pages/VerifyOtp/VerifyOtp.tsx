import { useState } from 'react';
import { Redirect, useHistory } from 'react-router-dom';
import { IonButton, IonContent, IonInput, IonPage } from '@ionic/react';
import SmileTechLogo from '../../components/SmileTechLogo';
import { useAuth } from '../../contexts/AuthContext';
import '../auth/AuthLayout.css';

const OTP_LENGTH = 6;

const VerifyOtp: React.FC = () => {
  const history = useHistory();
  const { email, verifyOtp } = useAuth();
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);

  if (!email) {
    return <Redirect to="/login" />;
  }

  const codeIsValid = code.length === OTP_LENGTH;

  const handleSubmit = async () => {
    if (!codeIsValid || loading) return;

    setLoading(true);
    await new Promise((resolve) => setTimeout(resolve, 500));

    if (verifyOtp(code)) {
      history.replace('/app/agenda');
    }

    setLoading(false);
  };

  return (
    <IonPage>
      <IonContent fullscreen className="auth-content">
        <div className="auth-page">
          <header className="auth-header">
            <SmileTechLogo />
            <h1 className="auth-brand">SmileTech</h1>
            <p className="auth-tagline">Portal do Paciente</p>
          </header>

          <main className="auth-body auth-body-sheet">
            <div className="auth-form">
              <button type="button" className="auth-text-link" onClick={() => history.push('/login')}>
                Voltar
              </button>

              <h2 className="auth-title">Código enviado!</h2>
              <p className="auth-subtitle">
                Verifique sua caixa de entrada em <strong>{email}</strong> e insira o código de 6
                dígitos abaixo.
              </p>

              <label className="auth-label" htmlFor="otp-input">
                Código de acesso
              </label>
              <IonInput
                id="otp-input"
                className="auth-input auth-otp-single"
                type="text"
                inputMode="numeric"
                maxlength={OTP_LENGTH}
                placeholder="000000"
                value={code}
                onIonInput={(event) =>
                  setCode((event.detail.value ?? '').replace(/\D/g, '').slice(0, OTP_LENGTH))
                }
              />

              <p className="auth-expiration">O código expira em 10 minutos.</p>

              <IonButton
                expand="block"
                className="auth-button"
                disabled={!codeIsValid || loading}
                onClick={handleSubmit}
              >
                {loading ? 'Entrando...' : 'Entrar'}
              </IonButton>

              <button type="button" className="auth-resend">
                Não recebi o código — reenviar
              </button>
            </div>

            <footer className="auth-footer auth-footer-centered">
              <p>© {new Date().getFullYear()} SmileTech. Todos os direitos reservados.</p>
            </footer>
          </main>
        </div>
      </IonContent>
    </IonPage>
  );
};

export default VerifyOtp;
