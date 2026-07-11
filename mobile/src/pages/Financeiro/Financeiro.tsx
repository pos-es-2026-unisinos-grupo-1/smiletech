import { useState } from 'react';
import { IonContent, IonIcon, IonPage } from '@ionic/react';
import { chevronForwardOutline } from 'ionicons/icons';
import PaymentSheet, { type PaymentSheetMode } from '../../components/PaymentSheet';
import StatusBadge from '../../components/StatusBadge';
import {
  formatCurrency,
  openPayments,
  paymentHistory,
  totalOpenAmount,
} from '../../data/mockData';
import type { Payment } from '../../types';
import '../../styles/app.css';
import './Financeiro.css';

const Financeiro: React.FC = () => {
  const [tab, setTab] = useState<'open' | 'history'>('open');
  const [selectedPayment, setSelectedPayment] = useState<Payment | null>(null);
  const [sheetMode, setSheetMode] = useState<PaymentSheetMode>('options');

  const openPayment = (payment: Payment) => {
    setSelectedPayment(payment);
    setSheetMode('options');
  };

  const closeSheet = () => {
    setSelectedPayment(null);
    setSheetMode('options');
  };

  return (
    <IonPage>
      <IonContent fullscreen className="app-screen">
        <div className="app-container financeiro-page">
          <h1 className="app-page-title">Financeiro</h1>
          <p className="app-page-subtitle">Gerencie seus débitos e pagamentos</p>

          <div className="finance-summary">
            <span>TOTAL EM ABERTO</span>
            <strong className="finance-summary-amount">{formatCurrency(totalOpenAmount)}</strong>
            <p>{openPayments.length} cobranças pendentes</p>
          </div>

          <div className="app-segment">
            <button
              type="button"
              className={tab === 'open' ? 'active' : ''}
              onClick={() => setTab('open')}
            >
              Em aberto
            </button>
            <button
              type="button"
              className={tab === 'history' ? 'active' : ''}
              onClick={() => setTab('history')}
            >
              Histórico
            </button>
          </div>

          {tab === 'open'
            ? openPayments.map((payment) => (
                <button
                  key={payment.id}
                  type="button"
                  className={`finance-card finance-card--clickable ${
                    payment.status === 'Vencido' ? 'finance-card--overdue' : ''
                  }`}
                  onClick={() => openPayment(payment)}
                >
                  <div className="finance-card-icon" />
                  <div className="finance-card-body">
                    <div className="finance-card-header">
                      <h3>{payment.title}</h3>
                      <strong className="finance-card-amount">{formatCurrency(payment.amount)}</strong>
                    </div>
                    <p className="finance-card-due">Venc. {payment.dueDate}</p>
                    <div className="finance-card-footer">
                      {payment.installment && (
                        <span className="installment">{payment.installment}</span>
                      )}
                      <StatusBadge status={payment.status} />
                    </div>
                  </div>
                  <IonIcon icon={chevronForwardOutline} className="finance-card-chevron" />
                </button>
              ))
            : paymentHistory.map((payment) => (
                <div key={payment.id} className="finance-card finance-card--static">
                  <div className="finance-card-icon history" />
                  <div className="finance-card-body">
                    <div className="finance-card-header">
                      <h3>{payment.title}</h3>
                      <strong className="finance-card-amount">{formatCurrency(payment.amount)}</strong>
                    </div>
                    <p className="finance-card-due">Venc. {payment.dueDate}</p>
                    <StatusBadge status={payment.status} />
                  </div>
                </div>
              ))}
        </div>
      </IonContent>

      <PaymentSheet
        isOpen={Boolean(selectedPayment)}
        mode={sheetMode}
        payment={selectedPayment}
        onClose={closeSheet}
        onSelectMode={setSheetMode}
        onBack={() => setSheetMode('options')}
      />
    </IonPage>
  );
};

export default Financeiro;
