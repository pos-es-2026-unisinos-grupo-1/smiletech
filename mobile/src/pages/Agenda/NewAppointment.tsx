import { useMemo, useState } from 'react';
import { useHistory } from 'react-router-dom';
import {
  IonButton,
  IonContent,
  IonInput,
  IonPage,
  IonSelect,
  IonSelectOption,
  IonTextarea,
} from '@ionic/react';
import { dentists, timeSlots } from '../../data/mockData';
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
  const [step, setStep] = useState(1);
  const [draft, setDraft] = useState<NewAppointmentDraft>(emptyDraft);

  const step1Valid = Boolean(draft.dentist && draft.date && draft.time);
  const step2Valid = Boolean(draft.procedure.trim());

  const summaryLabel = useMemo(() => {
    if (!draft.dentist || !draft.date || !draft.time) return '';
    return `${draft.dentist} • ${draft.date} às ${draft.time}`;
  }, [draft.date, draft.dentist, draft.time]);

  const updateDraft = (field: keyof NewAppointmentDraft, value: string) => {
    setDraft((current) => ({ ...current, [field]: value }));
  };

  const handleContinue = () => {
    if (step === 1 && step1Valid) setStep(2);
    if (step === 2 && step2Valid) setStep(3);
    if (step === 3) {
      history.replace('/app/agenda/nova/sucesso', {
        procedure: draft.procedure,
        dentist: draft.dentist,
        date: draft.date,
        time: draft.time,
      });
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

          {step === 1 && (
            <>
              <h2 className="step-title">Escolha o dentista e a data</h2>
              <p className="step-subtitle">
                Os horários disponíveis serão exibidos após a seleção.
              </p>

              <label className="field-label">Dentista *</label>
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
                  <div className="time-grid">
                    {timeSlots.map((slot) => (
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
              step === 3 && !step1Valid
            }
            onClick={handleContinue}
          >
            {step === 3 ? 'Confirmar agendamento' : 'Continuar'}
          </IonButton>

          <IonButton fill="clear" onClick={() => (step === 1 ? history.goBack() : setStep(step - 1))}>
            {step === 1 ? 'Cancelar' : 'Voltar'}
          </IonButton>
        </div>
      </IonContent>
    </IonPage>
  );
};

export default NewAppointment;
