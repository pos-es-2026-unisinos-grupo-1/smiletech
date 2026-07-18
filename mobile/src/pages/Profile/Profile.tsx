import { useEffect, useState } from 'react';
import { useHistory } from 'react-router-dom';
import {
  IonButton,
  IonContent,
  IonIcon,
  IonInput,
  IonPage,
  IonSpinner,
} from '@ionic/react';
import {
  calendarOutline,
  callOutline,
  createOutline,
  documentTextOutline,
  locationOutline,
  logOutOutline,
  mailOutline,
  personOutline,
} from 'ionicons/icons';
import PatientHeader from '../../components/PatientHeader';
import { useAuth } from '../../contexts/AuthContext';
import type { PatientProfile, AnamnesisRecord, PatientDocument } from '../../types';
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
  const history = useHistory();
  const {
    apiFetch,
    logout,
    isBiometricSupported,
    isBiometricRegistered,
    biometricDeviceName,
    registerBiometrics,
    unregisterBiometrics,
  } = useAuth();
  const [tab, setTab] = useState<ProfileTab>('dados');
  const [editing, setEditing] = useState(false);

  const [profile, setProfile] = useState<PatientProfile | null>(null);
  const [anamneses, setAnamneses] = useState<AnamnesisRecord[]>([]);
  const [documents, setDocuments] = useState<PatientDocument[]>([]);
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [loadingDocs, setLoadingDocs] = useState(true);
  const [loggingOut, setLoggingOut] = useState(false);

  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');

  useEffect(() => {
    async function loadProfile() {
      try {
        const data = await apiFetch('/v1/bff/profile');
        setProfile(data);
        setPhone(data.phone);
        setEmail(data.email);
      } catch (error) {
        console.error('Falha ao carregar perfil:', error);
      } finally {
        setLoadingProfile(false);
      }
    }
    loadProfile();
  }, []);

  useEffect(() => {
    async function loadDocuments() {
      try {
        const data = await apiFetch('/v1/bff/documentos');
        setDocuments(data.documents);
        setAnamneses(data.anamneses);
      } catch (error) {
        console.error('Falha ao carregar documentos/anamneses:', error);
      } finally {
        setLoadingDocs(false);
      }
    }
    loadDocuments();
  }, []);

  const handleEditClick = () => {
    if (editing && profile) {
      setProfile({
        ...profile,
        phone,
        email,
      });
    }
    setEditing((value) => !value);
  };

  const handleLogout = async () => {
    if (loggingOut) return;

    setLoggingOut(true);
    try {
      await logout();
      history.replace('/login');
    } finally {
      setLoggingOut(false);
    }
  };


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
                  onClick={handleEditClick}
                >
                  <IonIcon icon={editing ? createOutline : createOutline} />
                  {editing ? 'Salvar' : 'Editar'}
                </button>
              </div>

              {loadingProfile || !profile ? (
                <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '150px' }}>
                  <IonSpinner color="primary" name="crescent" />
                </div>
              ) : (
                <div className="profile-data-card">
                  <ProfileRow icon={personOutline} label="Nome Completo" value={profile.name} />
                  <ProfileRow icon={documentTextOutline} label="CPF" value={profile.cpf} />
                  <ProfileRow icon={calendarOutline} label="Data de Nascimento" value={profile.birthDate} />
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
                  <ProfileRow icon={locationOutline} label="Endereço" value={profile.address} />
                </div>
              )}

              <p className="profile-note">
                Para alterar CPF, nome ou endereço, entre em contato com a clínica.
              </p>

              {isBiometricSupported && (
                <>
                  <h2 className="app-section-label" style={{ marginTop: '24px' }}>SEGURANÇA</h2>
                  <div className="profile-data-card" style={{ padding: '16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <span style={{ fontSize: '24px' }}>🔑</span>
                      <div>
                        <span style={{ fontSize: '11px', color: '#64748b', display: 'block', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Login por Biometria</span>
                        <strong style={{ fontSize: '15px', color: '#0f172a', fontWeight: '600' }}>
                          {isBiometricRegistered ? `Ativo (${biometricDeviceName || 'Este Dispositivo'})` : 'Desativado'}
                        </strong>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          if (isBiometricRegistered) {
                            await unregisterBiometrics();
                          } else {
                            await registerBiometrics('Dispositivo Móvel');
                          }
                        } catch (err: any) {
                          alert(err.message || 'Falha ao alterar biometria.');
                        }
                      }}
                      style={{
                        background: isBiometricRegistered ? '#ef4444' : '#3b82f6',
                        color: '#ffffff',
                        border: 'none',
                        borderRadius: '8px',
                        padding: '8px 16px',
                        fontWeight: 'bold',
                        fontSize: '14px',
                        cursor: 'pointer',
                        transition: 'background 0.2s'
                      }}
                    >
                      {isBiometricRegistered ? 'Desativar' : 'Ativar'}
                    </button>
                  </div>
                </>
              )}
            </>
          )}

          {tab === 'anamnese' && (
            <>
              <h2 className="app-section-label">ANAMNESES</h2>
              {loadingDocs ? (
                <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '150px' }}>
                  <IonSpinner color="primary" name="crescent" />
                </div>
              ) : anamneses.length === 0 ? (
                <div className="app-card" style={{ padding: '20px', textAlign: 'center', color: '#64748b' }}>
                  Nenhuma ficha de anamnese registrada.
                </div>
              ) : (
                anamneses.map((record) => (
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
                ))
              )}
            </>
          )}

          {tab === 'documentos' && (
            <>
              <h2 className="app-section-label">DOCUMENTOS E EXAMES</h2>
              {loadingDocs ? (
                <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '150px' }}>
                  <IonSpinner color="primary" name="crescent" />
                </div>
              ) : documents.length === 0 ? (
                <div className="app-card" style={{ padding: '20px', textAlign: 'center', color: '#64748b' }}>
                  Nenhum documento ou exame anexado.
                </div>
              ) : (
                documents.map((document) => (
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
                ))
              )}
            </>
          )}

          <IonButton
            expand="block"
            fill="outline"
            className="profile-logout-button"
            disabled={loggingOut}
            onClick={() => void handleLogout()}
          >
            <IonIcon slot="start" icon={logOutOutline} />
            {loggingOut ? 'Saindo...' : 'Sair da conta'}
          </IonButton>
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
