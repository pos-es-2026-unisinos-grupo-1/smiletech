import { useEffect, useState } from 'react';
import { IonContent, IonIcon, IonPage, IonSpinner } from '@ionic/react';
import { chevronForwardOutline } from 'ionicons/icons';
import PaymentSheet, { type PaymentSheetMode } from '../../components/PaymentSheet';
import StatusBadge from '../../components/StatusBadge';
import { useAuth } from '../../contexts/AuthContext';
import { formatCurrency } from '../../data/mockData';
import type { Payment } from '../../types';
import '../../styles/app.css';
import './Financeiro.css';

const Financeiro: React.FC = () => {
  const { apiFetch } = useAuth();
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<'open' | 'history'>('open');
  const [selectedPayment, setSelectedPayment] = useState<Payment | null>(null);
  const [sheetMode, setSheetMode] = useState<PaymentSheetMode>('options');

  useEffect(() => {
    async function loadFinanceiro() {
      try {
        const data = await apiFetch('/v1/bff/financeiro');
        setPayments(data);
      } catch (error) {
        console.error('Falha ao carregar financeiro:', error);
      } finally {
        setLoading(false);
      }
    }
    loadFinanceiro();
  }, []);

  const openPayments = payments.filter((p) => p.status === 'Em aberto' || p.status === 'Vencido');
  const paymentHistory = payments.filter((p) => p.status === 'Pago');
  const totalOpenAmount = openPayments.reduce((sum, p) => sum + p.amount, 0);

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

          {loading ? (
            <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '200px' }}>
              <IonSpinner color="primary" name="crescent" />
            </div>
          ) : tab === 'open' ? (
            openPayments.length === 0 ? (
              <div className="app-card" style={{ padding: '20px', textAlign: 'center', color: '#64748b' }}>
                Nenhuma cobrança em aberto.
              </div>
            ) : (
              openPayments.map((payment) => (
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
            )
          ) : paymentHistory.length === 0 ? (
            <div className="app-card" style={{ padding: '20px', textAlign: 'center', color: '#64748b' }}>
              Nenhum histórico de pagamentos.
            </div>
          ) : (
            paymentHistory.map((payment) => (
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
            ))
          )}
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
