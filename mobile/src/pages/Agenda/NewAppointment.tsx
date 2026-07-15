import { useMemo, useState, useEffect } from 'react';
import { useHistory } from 'react-router-dom';
import {
  IonButton,
  IonContent,
  IonInput,
  IonPage,
  IonSelect,
  IonSelectOption,
  IonTextarea,
  IonSpinner,
} from '@ionic/react';
import { useAuth } from '../../contexts/AuthContext';
import type { NewAppointmentDraft } from '../../types';
import '../../styles/app.css';
import './NewAppointment.css';

const emptyDraft: NewAppointmentDraft = {
  dentist: '',
  date: '',
  time: '',
  procedure: '',
  notes: '',
};

const NewAppointment: React.FC = () => {
  const history = useHistory();
  const { apiFetch } = useAuth();
  const [step, setStep] = useState(1);
  const [draft, setDraft] = useState<NewAppointmentDraft>(emptyDraft);
  
  // Real API states
  const [dentists, setDentists] = useState<string[]>([]);
  const [dentistsLoading, setDentistsLoading] = useState(true);
  const [slots, setSlots] = useState<string[]>([]);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Load dentists
  useEffect(() => {
    async function loadDentists() {
      try {
        const list = await apiFetch('/v1/bff/agenda/dentistas');
        setDentists(list);
      } catch (err) {
        console.error('Falha ao obter dentistas:', err);
      } finally {
        setDentistsLoading(false);
      }
    }
    loadDentists();
  }, [apiFetch]);

  // Load slots when dentist and date changes
  useEffect(() => {
    if (!draft.dentist || !draft.date) {
      setSlots([]);
      return;
    }
    async function loadSlots() {
      setSlotsLoading(true);
      try {
        const list = await apiFetch(`/v1/bff/agenda/slots?dentistId=${encodeURIComponent(draft.dentist)}&date=${draft.date}`);
        setSlots(list);
        // Clear selected time if it's not in the new slot list
        if (draft.time && !list.includes(draft.time)) {
          updateDraft('time', '');
        }
      } catch (err) {
        console.error('Falha ao obter horários:', err);
        setSlots([]);
      } finally {
        setSlotsLoading(false);
      }
    }
    loadSlots();
  }, [draft.dentist, draft.date, apiFetch]);

  const step1Valid = Boolean(draft.dentist && draft.date && draft.time);
  const step2Valid = Boolean(draft.procedure.trim());

  const summaryLabel = useMemo(() => {
    if (!draft.dentist || !draft.date || !draft.time) return '';
    return `${draft.dentist} • ${draft.date} às ${draft.time}`;
  }, [draft.date, draft.dentist, draft.time]);

  const updateDraft = (field: keyof NewAppointmentDraft, value: string) => {
    setDraft((current) => ({ ...current, [field]: value }));
  };

  const handleContinue = async () => {
    if (step === 1 && step1Valid) setStep(2);
    if (step === 2 && step2Valid) setStep(3);
    if (step === 3) {
      setSubmitting(true);
      setError(null);
      try {
        await apiFetch('/v1/bff/agenda', {
          method: 'POST',
          body: JSON.stringify({
            dentist: draft.dentist,
            date: draft.date,
            time: draft.time,
            procedure: draft.procedure,
            notes: draft.notes,
          }),
        });

        history.replace('/app/agenda/nova/sucesso', {
          procedure: draft.procedure,
          dentist: draft.dentist,
          date: draft.date,
          time: draft.time,
        });
      } catch (err: any) {
        setError(err.message || 'Erro ao agendar consulta. Tente novamente.');
      } finally {
        setSubmitting(false);
      }
    }
  };

  return (
    <IonPage>
      <IonContent fullscreen className="app-screen">
        <div className="app-container new-appointment">
          <h1 className="app-page-title">Nova Consulta</h1>
          <p className="app-page-subtitle">Passo {step} de 3</p>

          <div className="progress-bar">
            {[1, 2, 3].map((item) => (
              <span key={item} className={item <= step ? 'active' : ''} />
            ))}
          </div>

          {error && (
            <div className="error-banner" style={{ backgroundColor: 'rgba(239, 68, 68, 0.1)', color: '#ef4444', border: '1px solid rgba(239, 68, 68, 0.2)', padding: '12px', borderRadius: '8px', marginBottom: '16px', fontSize: '0.875rem' }}>
              {error}
            </div>
          )}

          {step === 1 && (
            <>
              <h2 className="step-title">Escolha o dentista e a data</h2>
              <p className="step-subtitle">
                Os horários disponíveis serão exibidos após a seleção.
              </p>

              <label className="field-label">Dentista *</label>
              {dentistsLoading ? (
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '12px 0' }}>
                  <IonSpinner name="crescent" />
                  <span style={{ fontSize: '0.875rem', opacity: 0.7 }}>Buscando dentistas...</span>
                </div>
              ) : (
                <IonSelect
                  className="field-input"
                  interface="popover"
                  placeholder="Selecione o dentista"
                  value={draft.dentist}
                  onIonChange={(event) => updateDraft('dentist', event.detail.value)}
                >
                  {dentists.map((dentist) => (
                    <IonSelectOption key={dentist} value={dentist}>
                      {dentist}
                    </IonSelectOption>
                  ))}
                </IonSelect>
              )}

              <label className="field-label">Data *</label>
              <IonInput
                className="field-input"
                type="date"
                value={draft.date}
                onIonInput={(event) => updateDraft('date', event.detail.value ?? '')}
              />

              {draft.dentist && draft.date && (
                <>
                  <label className="field-label">Horário disponível *</label>
                  {slotsLoading ? (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '12px 0' }}>
                      <IonSpinner name="crescent" />
                      <span style={{ fontSize: '0.875rem', opacity: 0.7 }}>Buscando horários livres...</span>
                    </div>
                  ) : slots.length === 0 ? (
                    <p style={{ fontSize: '0.875rem', color: '#ef4444', margin: '8px 0' }}>Nenhum horário disponível para esta data.</p>
                  ) : (
                    <div className="time-grid">
                      {slots.map((slot) => (
                        <button
                          key={slot}
                          type="button"
                          className={`time-slot ${draft.time === slot ? 'active' : ''}`}
                          onClick={() => updateDraft('time', slot)}
                        >
                          {slot}
                        </button>
                      ))}
                    </div>
                  )}
                </>
              )}
            </>
          )}

          {step === 2 && (
            <>
              <h2 className="step-title">Detalhes da consulta</h2>
              <p className="step-subtitle">Informe o procedimento desejado.</p>

              <div className="summary-chip">{summaryLabel}</div>

              <label className="field-label">Tipo de procedimento *</label>
              <IonInput
                className="field-input"
                placeholder="Ex: Limpeza, Restauração, Consulta..."
                value={draft.procedure}
                onIonInput={(event) => updateDraft('procedure', event.detail.value ?? '')}
              />

              <label className="field-label">Observações</label>
              <IonTextarea
                className="field-input field-textarea"
                placeholder="Informações adicionais (opcional)"
                value={draft.notes}
                onIonInput={(event) => updateDraft('notes', event.detail.value ?? '')}
              />
            </>
          )}

          {step === 3 && (
            <>
              <h2 className="step-title">Confirmar agendamento</h2>
              <p className="step-subtitle">Verifique os dados antes de confirmar.</p>

              <div className="confirm-card">
                <div><span>Dentista</span><strong>{draft.dentist}</strong></div>
                <div><span>Data</span><strong>{draft.date}</strong></div>
                <div><span>Horário</span><strong>{draft.time}</strong></div>
                <div><span>Procedimento</span><strong>{draft.procedure}</strong></div>
              </div>
            </>
          )}

          <IonButton
            expand="block"
            className="app-primary-button continue-button"
            disabled={
              (step === 1 && !step1Valid) ||
              (step === 2 && !step2Valid) ||
              (step === 3 && (!step1Valid || submitting))
            }
            onClick={handleContinue}
          >
            {submitting ? (
              <IonSpinner name="crescent" color="light" />
            ) : step === 3 ? (
              'Confirmar agendamento'
            ) : (
              'Continuar'
            )}
          </IonButton>

          <IonButton fill="clear" disabled={submitting} onClick={() => (step === 1 ? history.goBack() : setStep(step - 1))}>
            {step === 1 ? 'Cancelar' : 'Voltar'}
          </IonButton>
        </div>
      </IonContent>
    </IonPage>
  );
};

export default NewAppointment;
