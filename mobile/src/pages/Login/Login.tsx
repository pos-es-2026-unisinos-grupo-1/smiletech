import { useState, useEffect } from 'react';
import { getSecureItem } from '../../utils/storage';
import { useHistory } from 'react-router-dom';
import {
  IonButton,
  IonContent,
  IonIcon,
  IonPage,
} from '@ionic/react';
import { informationCircleOutline, fingerPrint } from 'ionicons/icons';
import SmileTechLogo from '../../components/SmileTechLogo';
import { useAuth } from '../../contexts/AuthContext';
import { formatEmail, isValidEmail } from '../../utils/email';
import { IonInput } from '@ionic/react';
import '../auth/AuthLayout.css';

const Login: React.FC = () => {
  const history = useHistory();
  const { login, isBiometricSupported, checkBiometricsRegisteredForEmail, loginWithBiometrics } = useAuth();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasBiometrics, setHasBiometrics] = useState(false);

  const emailIsValid = isValidEmail(email);

  useEffect(() => {
    async function restoreLastEmail() {
      // Pré-preenche o e-mail se houver registro local
      const savedEmail = await getSecureItem('patient_email');
      if (savedEmail) {
        setEmail(savedEmail);
      }
    }
    restoreLastEmail();
  }, []);

  useEffect(() => {
    async function checkBiometrics() {
      if (isBiometricSupported && emailIsValid) {
        const registered = await checkBiometricsRegisteredForEmail(email);
        setHasBiometrics(registered);
      } else {
        setHasBiometrics(false);
      }
    }
    checkBiometrics();
  }, [email, emailIsValid, isBiometricSupported, checkBiometricsRegisteredForEmail]);

  const handleEmailChange = (value: string) => {
    setEmail(formatEmail(value));
    setError(null);
  };

  const handleSubmit = async () => {
    if (!emailIsValid || loading) return;

    setLoading(true);
    setError(null);
    try {
      await login(email);
      history.push('/verify');
    } catch (err: any) {
      setError(err.message || 'Falha ao enviar código. Verifique se o e-mail está cadastrado.');
    } finally {
      setLoading(false);
    }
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

              {error && (
                <div style={{ color: '#ef4444', backgroundColor: '#fef2f2', border: '1px solid #fee2e2', padding: '12px', borderRadius: '8px', marginBottom: '16px', fontSize: '14px' }}>
                  {error}
                </div>
              )}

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

              {hasBiometrics && (
                <IonButton
                  expand="block"
                  fill="outline"
                  className="auth-button"
                  style={{
                    marginTop: '12px',
                    '--border-color': '#3b82f6',
                    '--color': '#3b82f6',
                    fontWeight: '600'
                  }}
                  disabled={loading}
                  onClick={async () => {
                    setLoading(true);
                    setError(null);
                    try {
                      // Simula uma resposta biométrica
                      const confirmed = confirm('Deseja autenticar utilizando a biometria cadastrada neste dispositivo?');
                      if (confirmed) {
                        const success = await loginWithBiometrics(email);
                        if (success) {
                          history.push('/app/agenda');
                        } else {
                          setError('Biometria inválida ou não reconhecida.');
                        }
                      }
                    } catch (err: any) {
                      setError(err.message || 'Erro ao realizar login por biometria.');
                    } finally {
                      setLoading(false);
                    }
                  }}
                >
                  <IonIcon slot="start" icon={fingerPrint} />
                  Entrar com Biometria
                </IonButton>
              )}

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
