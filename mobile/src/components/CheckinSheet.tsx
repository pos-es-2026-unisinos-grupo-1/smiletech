import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { IonButton, IonIcon, IonSpinner, IonInput } from '@ionic/react';
import { pinOutline, qrCodeOutline, alertCircleOutline, checkmarkCircleOutline } from 'ionicons/icons';
import { useAuth } from '../contexts/AuthContext';
import type { Appointment } from '../types';
import './CheckinSheet.css';

interface CheckinSheetProps {
  isOpen: boolean;
  appointment: Appointment | null;
  onClose: () => void;
  onSuccess: () => void;
}

type CheckinMode = 'select' | 'proximity' | 'qr';

const CheckinSheet: React.FC<CheckinSheetProps> = ({
  isOpen,
  appointment,
  onClose,
  onSuccess,
}) => {
  const { apiFetch } = useAuth();
  const [mode, setMode] = useState<CheckinMode>('select');
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [manualCode, setManualCode] = useState('');

  useEffect(() => {
    if (!isOpen) return;

    // Reset state when opening
    setMode('select');
    setChecking(false);
    setError(null);
    setSuccess(false);
    setManualCode('');

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [isOpen]);

  // Proximity Geolocation flow
  const handleProximityCheckin = () => {
    if (!appointment) return;
    setMode('proximity');
    setChecking(true);
    setError(null);

    if (!navigator.geolocation) {
      setError('Geolocalização não é suportada pelo seu navegador/dispositivo.');
      setChecking(false);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          const { latitude, longitude } = position.coords;
          await apiFetch('/v1/bff/checkin', {
            method: 'POST',
            body: JSON.stringify({
              type: 'proximity',
              latitude,
              longitude,
            }),
          });

          setSuccess(true);
          setTimeout(() => {
            onSuccess();
            onClose();
          }, 2000);
        } catch (err: any) {
          setError(err.message || 'Erro ao realizar check-in por aproximação.');
        } finally {
          setChecking(false);
        }
      },
      (geoError) => {
        let msg = 'Falha ao obter sua localização.';
        if (geoError.code === geoError.PERMISSION_DENIED) {
          msg = 'Permissão de localização negada. Ative o GPS nas configurações ou use QR Code.';
        }
        setError(msg);
        setChecking(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  // QR Code flow
  const handleQrCheckin = async (codeValue: string) => {
    if (!appointment) return;
    setChecking(true);
    setError(null);

    // Extract clinicId from format: smiletech-checkin:clinicId or use raw uuid
    let clinicId = codeValue.trim();
    if (clinicId.startsWith('smiletech-checkin:')) {
      clinicId = clinicId.replace('smiletech-checkin:', '');
    }

    try {
      await apiFetch('/v1/bff/checkin', {
        method: 'POST',
        body: JSON.stringify({
          type: 'qr',
          clinicId,
        }),
      });

      setSuccess(true);
      setTimeout(() => {
        onSuccess();
        onClose();
      }, 2000);
    } catch (err: any) {
      setError(err.message || 'Erro ao realizar check-in por QR Code.');
    } finally {
      setChecking(false);
    }
  };

  if (!isOpen || !appointment) return null;

  return createPortal(
    <div className="checkin-sheet-root" role="presentation">
      <button
        type="button"
        className="checkin-sheet-backdrop"
        aria-label="Fechar"
        onClick={onClose}
      />

      <div className="checkin-sheet-panel" role="dialog" aria-modal="true">
        <div className="checkin-sheet-handle" />

        <h2>Realizar Check-in</h2>
        <p className="checkin-sheet-subtitle">{appointment.title} - Dr(a). {appointment.dentist}</p>

        {success ? (
          <div className="checkin-status-container success">
            <IonIcon icon={checkmarkCircleOutline} color="success" />
            <h3>Check-in Realizado!</h3>
            <p>Você entrou na fila de atendimento do consultório. Aguarde ser chamado.</p>
          </div>
        ) : (
          <>
            {mode === 'select' && (
              <div className="checkin-actions">
                <p className="checkin-help-text">Escolha como deseja confirmar sua chegada na clínica:</p>
                
                <IonButton
                  expand="block"
                  className="checkin-btn checkin-btn--primary"
                  onClick={handleProximityCheckin}
                >
                  <IonIcon slot="start" icon={pinOutline} />
                  Por Aproximação (GPS)
                </IonButton>

                <IonButton
                  expand="block"
                  fill="outline"
                  className="checkin-btn checkin-btn--outline"
                  onClick={() => setMode('qr')}
                >
                  <IonIcon slot="start" icon={qrCodeOutline} />
                  Ler QR Code (Balcão)
                </IonButton>
                
                <button type="button" className="checkin-sheet-close" onClick={onClose}>
                  Cancelar
                </button>
              </div>
            )}

            {mode === 'proximity' && (
              <div className="checkin-status-container">
                {checking ? (
                  <>
                    <IonSpinner name="crescent" color="primary" />
                    <h3>Verificando distância...</h3>
                    <p>Obtendo sua localização GPS atual.</p>
                  </>
                ) : (
                  <>
                    {error && (
                      <div className="checkin-error-box">
                        <IonIcon icon={alertCircleOutline} />
                        <p>{error}</p>
                      </div>
                    )}
                    <IonButton
                      expand="block"
                      className="checkin-btn checkin-btn--primary"
                      onClick={handleProximityCheckin}
                    >
                      Tentar Novamente
                    </IonButton>
                    <IonButton
                      expand="block"
                      fill="outline"
                      className="checkin-btn checkin-btn--outline"
                      onClick={() => setMode('qr')}
                    >
                      Usar QR Code como Fallback
                    </IonButton>
                    <button type="button" className="checkin-sheet-close" onClick={() => setMode('select')}>
                      Voltar
                    </button>
                  </>
                )}
              </div>
            )}

            {mode === 'qr' && (
              <div className="checkin-qr-container">
                {checking ? (
                  <div className="checkin-status-container">
                    <IonSpinner name="crescent" color="primary" />
                    <h3>Validando QR Code...</h3>
                  </div>
                ) : (
                  <>
                    {error && (
                      <div className="checkin-error-box">
                        <IonIcon icon={alertCircleOutline} />
                        <p>{error}</p>
                      </div>
                    )}

                    <div className="checkin-qr-scanner-mock">
                      <div className="scanner-laser" />
                      <IonIcon icon={qrCodeOutline} />
                      <span>Alinhe o QR Code impresso no balcão da clínica</span>
                    </div>

                    <IonButton
                      expand="block"
                      className="checkin-btn checkin-btn--primary"
                      onClick={() => handleQrCheckin(`smiletech-checkin:${appointment.clinicId}`)}
                    >
                      Simular Leitura do QR Code da Clínica
                    </IonButton>

                    <div className="checkin-qr-manual">
                      <p>Ou digite o código do QR Code manualmente:</p>
                      <div className="manual-input-row">
                        <IonInput
                          value={manualCode}
                          placeholder="Ex: smiletech-checkin:uuid"
                          onIonInput={(e) => setManualCode(e.detail.value ?? '')}
                        />
                        <IonButton
                          onClick={() => handleQrCheckin(manualCode)}
                          disabled={!manualCode.trim()}
                        >
                          Ok
                        </IonButton>
                      </div>
                    </div>

                    <button type="button" className="checkin-sheet-close" onClick={() => setMode('select')}>
                      Voltar
                    </button>
                  </>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>,
    document.body
  );
};

export default CheckinSheet;
