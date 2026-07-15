import { useAuth } from '../contexts/AuthContext';
import './PatientHeader.css';

const PatientHeader: React.FC = () => {
  const { patientInfo } = useAuth();
  const name = patientInfo?.name || 'Paciente';

  return (
    <div className="patient-header">
      <div className="patient-avatar">{name.charAt(0)}</div>
      <div>
        <h2 className="patient-name">{name}</h2>
        <p className="patient-role">Paciente</p>
      </div>
    </div>
  );
};

export default PatientHeader;
