import { patientProfile } from '../data/mockData';
import './PatientHeader.css';

const PatientHeader: React.FC = () => (
  <div className="patient-header">
    <div className="patient-avatar">{patientProfile.name.charAt(0)}</div>
    <div>
      <h2 className="patient-name">{patientProfile.name}</h2>
      <p className="patient-role">Paciente</p>
    </div>
  </div>
);

export default PatientHeader;
