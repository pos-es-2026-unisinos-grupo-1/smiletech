import React, { useEffect, useState, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { IonButton, IonIcon, IonSpinner } from '@ionic/react';
import { pinOutline, qrCodeOutline, alertCircleOutline, checkmarkCircleOutline } from 'ionicons/icons';
import { BarcodeScanner, BarcodeFormat } from '@capacitor-mlkit/barcode-scanning';
import { Geolocation } from '@capacitor/geolocation';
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

  // QR Code check-in API call
  const handleQrCheckin = useCallback(async (codeValue: string) => {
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
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Erro ao realizar check-in por QR Code.';
      setError(message);
    } finally {
      setChecking(false);
    }
  }, [appointment, apiFetch, onSuccess, onClose]);

  // Native Barcode Scanner using Capacitor MLKit
  const startNativeBarcodeScan = useCallback(async () => {
    setError(null);
    try {
      // Check & request camera permissions
      const status = await BarcodeScanner.requestPermissions();
      if (status.camera !== 'granted' && status.camera !== 'limited') {
        setError('Permissão de câmera negada. Por favor, solicite o check-in na recepção.');
        return;
      }

      // Ensure Google Barcode Scanner module is installed (Android)
      try {
        const isAvailable = await BarcodeScanner.isGoogleBarcodeScannerModuleAvailable();
        if (!isAvailable.available) {
          await BarcodeScanner.installGoogleBarcodeScannerModule();
        }
      } catch {
        // Fallback for non-Android platforms
      }

      // Execute native camera scan
      const { barcodes } = await BarcodeScanner.scan({
        formats: [BarcodeFormat.QrCode],
      });

      if (barcodes && barcodes.length > 0 && barcodes[0].rawValue) {
        handleQrCheckin(barcodes[0].rawValue);
      }
    } catch (err: unknown) {
      console.error('Erro no scanner nativo:', err);
      const msg = err instanceof Error ? err.message : '';
      if (!msg.toLowerCase().includes('canceled') && !msg.toLowerCase().includes('cancelled')) {
        setError(
          'Não foi possível acessar a câmera nativa. Por favor, verifique as permissões do aplicativo ou solicite o check-in na recepção.'
        );
      }
    }
  }, [handleQrCheckin]);

  useEffect(() => {
    if (!isOpen) return;

    // Reset state when opening
    setMode('select');
    setChecking(false);
    setError(null);
    setSuccess(false);

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [isOpen]);

  // Auto trigger native scanner when mode changes to 'qr'
  useEffect(() => {
    if (mode === 'qr' && !checking && !success) {
      startNativeBarcodeScan();
    }
  }, [mode, checking, success, startNativeBarcodeScan]);

  // Proximity Geolocation flow
  const handleProximityCheckin = useCallback(async () => {
    if (!appointment) return;
    setMode('proximity');
    setChecking(true);
    setError(null);

    console.log('[CheckinSheet] Initiating proximity check-in via Capacitor Geolocation...');

    try {
      // 1. Verificar/Solicitar permissão explicitamente no Android/iOS
      let permStatus = await Geolocation.checkPermissions();
      console.log('[CheckinSheet] Geolocation permission status check:', permStatus.location);

      if (permStatus.location !== 'granted') {
        console.log('[CheckinSheet] Requesting Geolocation permissions from OS...');
        permStatus = await Geolocation.requestPermissions();
        console.log('[CheckinSheet] Geolocation permission result after request:', permStatus.location);
      }

      if (permStatus.location === 'denied') {
        console.warn('[CheckinSheet] Location permission denied by user.');
        setError('Permissão de localização negada. Ative o GPS nas configurações ou use QR Code.');
        setChecking(false);
        return;
      }

      // 2. Obter posição atual
      console.log('[CheckinSheet] Fetching position from GPS/Network...');
      const position = await Geolocation.getCurrentPosition({
        enableHighAccuracy: true,
        timeout: 10000,
      });

      console.log('[CheckinSheet] Position obtained successfully:', {
        lat: position.coords.latitude,
        lng: position.coords.longitude,
        accuracy: position.coords.accuracy,
      });

      const { latitude, longitude } = position.coords;
      await apiFetch('/v1/bff/checkin', {
        method: 'POST',
        body: JSON.stringify({
          type: 'proximity',
          latitude,
          longitude,
        }),
      });

      console.log('[CheckinSheet] Check-in API call succeeded!');
      setSuccess(true);
      setTimeout(() => {
        onSuccess();
        onClose();
      }, 2000);
    } catch (err: unknown) {
      console.error('[CheckinSheet] Geolocation error:', err);
      const message = err instanceof Error ? err.message : 'Erro ao realizar check-in por aproximação.';
      setError(message);
    } finally {
      setChecking(false);
    }
  }, [appointment, apiFetch, onSuccess, onClose]);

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
                    <div className="checkin-actions">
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
                    </div>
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

                    <div className="checkin-camera-wrapper">
                      <IonIcon icon={qrCodeOutline} style={{ fontSize: '3.5rem', color: 'var(--st-primary)' }} />
                      <p className="scanner-instruction">
                        Alinhe o QR Code impresso no balcão da clínica na tela da câmera.
                      </p>
                    </div>

                    <div className="checkin-actions">
                      <IonButton
                        expand="block"
                        className="checkin-btn checkin-btn--primary"
                        onClick={startNativeBarcodeScan}
                      >
                        <IonIcon slot="start" icon={qrCodeOutline} />
                        Abrir Câmera do Leitor
                      </IonButton>

                      <button
                        type="button"
                        className="checkin-sheet-close"
                        onClick={() => setMode('select')}
                      >
                        Voltar
                      </button>
                    </div>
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


