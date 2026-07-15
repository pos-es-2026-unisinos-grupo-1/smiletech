import { Redirect, Route } from 'react-router-dom';
import {
  IonApp,
  IonIcon,
  IonLabel,
  IonRouterOutlet,
  IonSpinner,
  IonTabBar,
  IonTabButton,
  IonTabs,
  setupIonicReact,
} from '@ionic/react';
import { IonReactRouter } from '@ionic/react-router';
import {
  calendarOutline,
  cashOutline,
  personOutline,
} from 'ionicons/icons';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import Login from './pages/Login/Login';
import VerifyOtp from './pages/VerifyOtp/VerifyOtp';
import Agenda from './pages/Agenda/Agenda';
import AppointmentDetail from './pages/Agenda/AppointmentDetail';
import NewAppointment from './pages/Agenda/NewAppointment';
import AppointmentSuccess from './pages/Agenda/AppointmentSuccess';
import Financeiro from './pages/Financeiro/Financeiro';
import Profile from './pages/Profile/Profile';

import '@ionic/react/css/core.css';
import '@ionic/react/css/normalize.css';
import '@ionic/react/css/structure.css';
import '@ionic/react/css/padding.css';
import '@ionic/react/css/float-elements.css';
import '@ionic/react/css/text-alignment.css';
import '@ionic/react/css/text-transformation.css';
import '@ionic/react/css/flex-utils.css';
import '@ionic/react/css/display.css';
import './theme/variables.css';
import './styles/app.css';

setupIonicReact();

const PrivateRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated } = useAuth();
  return isAuthenticated ? <>{children}</> : <Redirect to="/login" />;
};

const PrivateTabs: React.FC = () => (
  <IonTabs>
    <IonRouterOutlet>
      <Route exact path="/app/agenda/nova/sucesso">
        <AppointmentSuccess />
      </Route>
      <Route exact path="/app/agenda/nova">
        <NewAppointment />
      </Route>
      <Route exact path="/app/agenda/:id">
        <AppointmentDetail />
      </Route>
      <Route exact path="/app/agenda">
        <Agenda />
      </Route>
      <Route exact path="/app/financeiro">
        <Financeiro />
      </Route>
      <Route exact path="/app/perfil">
        <Profile />
      </Route>
      <Route exact path="/app">
        <Redirect to="/app/agenda" />
      </Route>
    </IonRouterOutlet>

    <IonTabBar slot="bottom">
      <IonTabButton tab="agenda" href="/app/agenda">
        <IonIcon icon={calendarOutline} />
        <IonLabel>Agenda</IonLabel>
        <div className="tab-dot" slot="end" />
      </IonTabButton>
      <IonTabButton tab="financeiro" href="/app/financeiro">
        <IonIcon icon={cashOutline} />
        <IonLabel>Financeiro</IonLabel>
        <div className="tab-dot" slot="end" />
      </IonTabButton>
      <IonTabButton tab="perfil" href="/app/perfil">
        <IonIcon icon={personOutline} />
        <IonLabel>Perfil</IonLabel>
        <div className="tab-dot" slot="end" />
      </IonTabButton>
    </IonTabBar>
  </IonTabs>
);

const AppRoutes: React.FC = () => {
  const { isAuthenticated, initialLoading } = useAuth();

  if (initialLoading) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100vh', background: '#0f172a', color: '#fff' }}>
        <IonSpinner name="crescent" color="primary" />
        <p style={{ marginTop: '16px', color: '#94a3b8' }}>Carregando sessão...</p>
      </div>
    );
  }

  return (
    <IonRouterOutlet>
      <Route exact path="/login">
        {isAuthenticated ? <Redirect to="/app/agenda" /> : <Login />}
      </Route>
      <Route exact path="/verify">
        {isAuthenticated ? <Redirect to="/app/agenda" /> : <VerifyOtp />}
      </Route>
      <Route path="/app">
        <PrivateRoute>
          <PrivateTabs />
        </PrivateRoute>
      </Route>
      <Route exact path="/">
        <Redirect to={isAuthenticated ? '/app/agenda' : '/login'} />
      </Route>
    </IonRouterOutlet>
  );
};

const App: React.FC = () => (
  <IonApp>
    <AuthProvider>
      <IonReactRouter>
        <AppRoutes />
      </IonReactRouter>
    </AuthProvider>
  </IonApp>
);

export default App;
