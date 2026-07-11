import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { IonButton, IonIcon } from '@ionic/react';
import { copyOutline } from 'ionicons/icons';
import { formatCurrency } from '../data/mockData';
import type { Payment } from '../types';
import './PaymentSheet.css';

export type PaymentSheetMode = 'options' | 'pix' | 'boleto';

interface PaymentSheetProps {
  isOpen: boolean;
  mode: PaymentSheetMode;
  payment: Payment | null;
  onClose: () => void;
  onSelectMode: (mode: 'pix' | 'boleto') => void;
  onBack: () => void;
}

const PaymentSheet: React.FC<PaymentSheetProps> = ({
  isOpen,
  mode,
  payment,
  onClose,
  onSelectMode,
  onBack,
}) => {
  useEffect(() => {
    if (!isOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [isOpen]);

  const copyText = async (text: string) => {
    await navigator.clipboard.writeText(text);
  };

  if (!isOpen || !payment) return null;

  const title =
    mode === 'options' ? 'Detalhes da cobrança' : mode === 'pix' ? 'Pagar com PIX' : 'Gerar Boleto';

  const canPay = payment.status === 'Em aberto';

  return createPortal(
    <div className="payment-sheet-root" role="presentation">
      <button
        type="button"
        className="payment-sheet-backdrop"
        aria-label="Fechar"
        onClick={onClose}
      />

      <div
        className={`payment-sheet-panel ${mode !== 'options' ? 'payment-sheet-panel--tall' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="payment-sheet-title"
      >
        <div className="payment-sheet-handle" />

        <h2 id="payment-sheet-title">{title}</h2>

        <div className="payment-sheet-summary">
          <p>{payment.title}</p>
          <strong>{formatCurrency(payment.amount)}</strong>
          <span>Vencimento: {payment.dueDate}</span>
          {payment.installment && <span>{payment.installment}</span>}
        </div>

        {mode === 'options' && (
          <>
            {canPay ? (
              <div className="payment-sheet-actions">
                <IonButton
                  expand="block"
                  className="payment-sheet-btn payment-sheet-btn--primary"
                  onClick={() => onSelectMode('pix')}
                >
                  Pagar com PIX
                </IonButton>
                <IonButton
                  expand="block"
                  fill="outline"
                  className="payment-sheet-btn payment-sheet-btn--outline"
                  onClick={() => onSelectMode('boleto')}
                >
                  Gerar Boleto
                </IonButton>
              </div>
            ) : (
              <p className="payment-sheet-overdue">
                Esta cobrança está vencida. Entre em contato com a clínica para regularizar.
              </p>
            )}

            <button type="button" className="payment-sheet-close" onClick={onClose}>
              Fechar
            </button>
          </>
        )}

        {mode === 'pix' && (
          <>
            <div className="payment-sheet-qr">QR CODE</div>
            <p className="payment-sheet-hint">Escaneie o QR Code com o app do seu banco</p>
            <IonButton
              expand="block"
              fill="outline"
              className="payment-sheet-btn payment-sheet-btn--outline"
              onClick={() => copyText(payment.pixCode ?? '')}
            >
              <IonIcon slot="start" icon={copyOutline} />
              Copiar código PIX
            </IonButton>
          </>
        )}

        {mode === 'boleto' && (
          <>
            <div className="payment-sheet-boleto">{payment.boletoLine}</div>
            <IonButton
              expand="block"
              fill="outline"
              className="payment-sheet-btn payment-sheet-btn--outline"
              onClick={() => copyText(payment.boletoLine ?? '')}
            >
              <IonIcon slot="start" icon={copyOutline} />
              Copiar linha digitável
            </IonButton>
          </>
        )}

        {mode !== 'options' && (
          <button type="button" className="payment-sheet-close" onClick={onBack}>
            Voltar
          </button>
        )}
      </div>
    </div>,
    document.body,
  );
};

export default PaymentSheet;
