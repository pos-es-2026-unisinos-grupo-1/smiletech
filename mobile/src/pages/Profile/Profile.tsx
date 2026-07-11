import { useState } from 'react';
import {
  IonContent,
  IonIcon,
  IonInput,
  IonPage,
} from '@ionic/react';
import {
  calendarOutline,
  callOutline,
  createOutline,
  documentTextOutline,
  locationOutline,
  mailOutline,
  personOutline,
} from 'ionicons/icons';
import PatientHeader from '../../components/PatientHeader';
import {
  anamnesisRecords,
  patientDocuments,
  patientProfile,
} from '../../data/mockData';
import '../../components/PatientHeader.css';
import '../../styles/app.css';
import './Profile.css';

type ProfileTab = 'dados' | 'anamnese' | 'documentos';

const documentIcons = {
  tooth: '🦷',
  folder: '📁',
  camera: '📷',
  clipboard: '📋',
};

const Profile: React.FC = () => {
  const [tab, setTab] = useState<ProfileTab>('dados');
  const [editing, setEditing] = useState(false);
  const [phone, setPhone] = useState(patientProfile.phone);
  const [email, setEmail] = useState(patientProfile.email);

  return (
    <IonPage>
      <IonContent fullscreen className="app-screen">
        <div className="app-container profile-page">
          <PatientHeader />

          <div className="profile-tabs">
            <button
              type="button"
              className={tab === 'dados' ? 'active' : ''}
              onClick={() => setTab('dados')}
            >
              Dados
            </button>
            <button
              type="button"
              className={tab === 'anamnese' ? 'active' : ''}
              onClick={() => setTab('anamnese')}
            >
              Anamnese
            </button>
            <button
              type="button"
              className={tab === 'documentos' ? 'active' : ''}
              onClick={() => setTab('documentos')}
            >
              Documentos
            </button>
          </div>

          {tab === 'dados' && (
            <>
              <div className="profile-section-header">
                <h2 className="app-section-label">DADOS PESSOAIS</h2>
                <button
                  type="button"
                  className="profile-edit-button"
                  onClick={() => setEditing((value) => !value)}
                >
                  <IonIcon icon={editing ? createOutline : createOutline} />
                  {editing ? 'Salvar' : 'Editar'}
                </button>
              </div>

              <div className="profile-data-card">
                <ProfileRow icon={personOutline} label="Nome Completo" value={patientProfile.name} />
                <ProfileRow icon={documentTextOutline} label="CPF" value={patientProfile.cpf} />
                <ProfileRow icon={calendarOutline} label="Data de Nascimento" value={patientProfile.birthDate} />
                {editing ? (
                  <>
                    <EditableRow icon={callOutline} label="Telefone" value={phone} onChange={setPhone} />
                    <EditableRow icon={mailOutline} label="E-mail" value={email} onChange={setEmail} />
                  </>
                ) : (
                  <>
                    <ProfileRow icon={callOutline} label="Telefone" value={phone} />
                    <ProfileRow icon={mailOutline} label="E-mail" value={email} />
                  </>
                )}
                <ProfileRow icon={locationOutline} label="Endereço" value={patientProfile.address} />
              </div>

              <p className="profile-note">
                Para alterar CPF, nome ou endereço, entre em contato com a clínica.
              </p>
            </>
          )}

          {tab === 'anamnese' && (
            <>
              <h2 className="app-section-label">ANAMNESES</h2>
              {anamnesisRecords.map((record) => (
                <div key={record.id} className="profile-record-card">
                  <div className="profile-record-top">
                    <div>
                      <h3>{record.title}</h3>
                      <p>{record.date}</p>
                    </div>
                    <IonIcon icon={documentTextOutline} />
                  </div>
                  <p>{record.summary}</p>
                </div>
              ))}
            </>
          )}

          {tab === 'documentos' && (
            <>
              <h2 className="app-section-label">DOCUMENTOS E EXAMES</h2>
              {patientDocuments.map((document) => (
                <div key={document.id} className="app-card app-card-clickable">
                  <div className="app-card-icon">{documentIcons[document.icon]}</div>
                  <div className="app-card-body">
                    <h3 className="app-card-title">{document.title}</h3>
                    <div className="document-meta">
                      <span>{document.type}</span>
                      <span>{document.date}</span>
                    </div>
                  </div>
                  <span className="app-card-chevron">›</span>
                </div>
              ))}
            </>
          )}
        </div>
      </IonContent>
    </IonPage>
  );
};

function ProfileRow({
  icon,
  label,
  value,
}: {
  icon: string;
  label: string;
  value: string;
}) {
  return (
    <div className="profile-row">
      <IonIcon icon={icon} />
      <div>
        <span>{label}</span>
        <strong>{value}</strong>
      </div>
    </div>
  );
}

function EditableRow({
  icon,
  label,
  value,
  onChange,
}: {
  icon: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="profile-row editable">
      <IonIcon icon={icon} />
      <div>
        <span>{label}</span>
        <IonInput value={value} onIonInput={(event) => onChange(event.detail.value ?? '')} />
      </div>
    </div>
  );
}

export default Profile;
