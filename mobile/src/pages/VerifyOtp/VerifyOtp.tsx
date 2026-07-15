import { useState } from 'react';
import { Redirect, useHistory } from 'react-router-dom';
import { IonButton, IonContent, IonInput, IonPage } from '@ionic/react';
import SmileTechLogo from '../../components/SmileTechLogo';
import { useAuth } from '../../contexts/AuthContext';
import '../auth/AuthLayout.css';

const OTP_LENGTH = 6;

const VerifyOtp: React.FC = () => {
  const history = useHistory();
  const { email, verifyOtp, login } = useAuth();
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resendStatus, setResendStatus] = useState<string | null>(null);

  if (!email) {
    return <Redirect to="/login" />;
  }

  const codeIsValid = code.length === OTP_LENGTH;

  const handleSubmit = async () => {
    if (!codeIsValid || loading) return;

    setLoading(true);
    setError(null);
    try {
      const success = await verifyOtp(code);
      if (success) {
        history.replace('/app/agenda');
      }
    } catch (err: any) {
      setError(err.message || 'Código inválido ou expirado.');
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    setError(null);
    setResendStatus('Reenviando código...');
    try {
      await login(email);
      setResendStatus('Novo código enviado com sucesso!');
      setTimeout(() => setResendStatus(null), 5000);
    } catch (err: any) {
      setResendStatus(null);
      setError(err.message || 'Falha ao reenviar código. Tente novamente mais tarde.');
    }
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

              {error && (
                <div style={{ color: '#ef4444', backgroundColor: '#fef2f2', border: '1px solid #fee2e2', padding: '12px', borderRadius: '8px', marginBottom: '16px', fontSize: '14px' }}>
                  {error}
                </div>
              )}

              {resendStatus && (
                <div style={{ color: '#0d9488', backgroundColor: '#f0fdf4', border: '1px solid #dcfce7', padding: '12px', borderRadius: '8px', marginBottom: '16px', fontSize: '14px' }}>
                  {resendStatus}
                </div>
              )}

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

              <button type="button" className="auth-resend" onClick={handleResend}>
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
