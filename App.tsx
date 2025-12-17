
import React, { useState } from 'react';
import { IncidentsProvider } from './hooks/useIncidents';
import { NotificationProvider } from './hooks/useNotification';
import Sidebar from './components/Sidebar';
import Dashboard from './components/Dashboard';
import IncidentForm from './components/IncidentForm';
import IncidentList from './components/IncidentList';
import Header from './components/Header';
import Reports from './components/Reports';
import { Page } from './types';
import MonthlyReports from './components/MonthlyReports';
import StudentProgress from './components/StudentProgress';
import ImportData from './components/ImportData';
import Chatbot from './components/Chatbot';
import NotificationToast from './components/NotificationToast';
import RewardsSystem from './components/RewardsSystem';

const App: React.FC = () => {
  const [activePage, setActivePage] = useState<Page>('dashboard');
  const [isSidebarOpen, setSidebarOpen] = useState(false);

  const renderPage = () => {
    switch (activePage) {
      case 'dashboard':
        return <Dashboard setActivePage={setActivePage} />;
      case 'new-incident':
        return <IncidentForm />;
      case 'incident-log':
        return <IncidentList />;
      case 'reports':
        return <Reports />;
      case 'monthly-reports':
        return <MonthlyReports />;
      case 'student-progress':
        return <StudentProgress />;
      case 'import-data':
        return <ImportData setActivePage={setActivePage} />;
      case 'chatbot':
        return <Chatbot />;
      case 'rewards':
        return <RewardsSystem />;
      default:
        return <Dashboard setActivePage={setActivePage} />;
    }
  };
  
  const getPageTitle = () => {
    switch (activePage) {
      case 'dashboard':
        return 'Panel Principal';
      case 'new-incident':
        return 'Registrar Nueva Incidencia';
      case 'incident-log':
        return 'Historial de Incidencias';
      case 'reports':
        return 'Reportes Diarios';
      case 'monthly-reports':
        return 'Reportes Mensuales';
      case 'student-progress':
        return 'Progreso del Estudiante';
      case 'import-data':
        return 'Cargar Datos de Institución';
      case 'chatbot':
        return 'Asistente IA';
      case 'rewards':
        return 'Sistema de Recompensas';
      default:
        return 'Panel Principal';
    }
  };


  return (
    <NotificationProvider>
        <IncidentsProvider>
          <div className="flex h-screen bg-gray-100">
            <Sidebar activePage={activePage} setActivePage={setActivePage} isSidebarOpen={isSidebarOpen} setSidebarOpen={setSidebarOpen} />
            <div className="flex-1 flex flex-col overflow-hidden relative">
              <Header title={getPageTitle()} onMenuClick={() => setSidebarOpen(!isSidebarOpen)} setActivePage={setActivePage} />
              <main className="flex-1 overflow-x-hidden overflow-y-auto bg-gray-100 p-4 md:p-6 lg:p-8">
                {renderPage()}
              </main>
              <NotificationToast />
            </div>
          </div>
        </IncidentsProvider>
    </NotificationProvider>
  );
};

export default App;
