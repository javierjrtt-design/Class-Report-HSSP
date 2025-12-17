
import React from 'react';
import { Page, UserRole } from '../types';
import { useIncidents } from '../hooks/useIncidents';
import DashboardIcon from './icons/DashboardIcon';
import PlusIcon from './icons/PlusIcon';
import ListIcon from './icons/ListIcon';
import CloseIcon from './icons/CloseIcon';
import DocumentTextIcon from './icons/DocumentTextIcon';
import CalendarIcon from './icons/CalendarIcon';
import TrendingUpIcon from './icons/TrendingUpIcon';
import UsersIcon from './icons/UsersIcon';
import ChatIcon from './icons/ChatIcon';
import TrophyIcon from './icons/TrophyIcon';
import Logo from './Logo';

interface SidebarProps {
  activePage: Page;
  setActivePage: (page: Page) => void;
  isSidebarOpen: boolean;
  setSidebarOpen: (isOpen: boolean) => void;
}

const Sidebar: React.FC<SidebarProps> = ({ activePage, setActivePage, isSidebarOpen, setSidebarOpen }) => {
    const { userRole, setUserRole } = useIncidents();
    
    const NavLink: React.FC<{ page: Page; label: string; icon: React.ReactNode }> = ({ page, label, icon }) => (
        <a
          href="#"
          onClick={(e) => {
            e.preventDefault();
            setActivePage(page);
            setSidebarOpen(false);
          }}
          className={`flex items-center px-4 py-3 text-sm font-medium transition-all duration-200 rounded-lg mx-2 mb-1 group ${
            activePage === page
              ? 'bg-white/10 text-white border-l-4 border-secondary shadow-sm'
              : 'text-blue-100 hover:bg-white/5 hover:text-white'
          }`}
        >
          <span className={`${activePage === page ? 'text-secondary' : 'text-blue-300 group-hover:text-white'} transition-colors`}>
            {icon}
          </span>
          <span className="mx-3">{label}</span>
        </a>
      );

  const getRoleLabel = (role: UserRole) => {
      switch(role) {
          case 'director': return 'Director';
          case 'coordinator': return 'Coordinador';
          case 'tutor': return 'Tutor';
      }
  };

  return (
    <>
      <div className={`fixed inset-0 bg-gray-900/50 backdrop-blur-sm z-20 lg:hidden transition-opacity ${isSidebarOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'}`} onClick={() => setSidebarOpen(false)}></div>
      <aside className={`flex flex-col w-72 h-screen bg-primary text-white overflow-y-auto fixed lg:relative lg:translate-x-0 z-30 transition-transform duration-300 ease-in-out shadow-2xl ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex flex-col relative">
             <button onClick={() => setSidebarOpen(false)} className="absolute top-4 right-4 text-white/70 hover:text-white lg:hidden">
                <CloseIcon className="h-6 w-6" />
            </button>
            <Logo />
        </div>
        
        <div className="flex flex-col flex-1 px-2">
          <nav className="space-y-1 mt-2">
            <div className="px-4 py-2 text-xs font-semibold text-blue-300 uppercase tracking-wider">Principal</div>
            <NavLink page="dashboard" label="Panel Principal" icon={<DashboardIcon className="h-5 w-5"/>} />
            <NavLink page="new-incident" label="Registrar Incidencia" icon={<PlusIcon className="h-5 w-5"/>} />
            <NavLink page="incident-log" label="Historial de Incidencias" icon={<ListIcon className="h-5 w-5"/>} />
            
            <div className="px-4 py-2 mt-6 text-xs font-semibold text-blue-300 uppercase tracking-wider">Gestión Positiva</div>
            <NavLink page="rewards" label="Sistema de Méritos" icon={<TrophyIcon className="h-5 w-5"/>} />

            <div className="px-4 py-2 mt-6 text-xs font-semibold text-blue-300 uppercase tracking-wider">IA & Análisis</div>
            <NavLink page="chatbot" label="Asistente Virtual" icon={<ChatIcon className="h-5 w-5"/>} />
            <NavLink page="student-progress" label="Progreso Estudiante" icon={<TrendingUpIcon className="h-5 w-5"/>} />
            <NavLink page="reports" label="Reportes Diarios" icon={<DocumentTextIcon className="h-5 w-5"/>} />
            <NavLink page="monthly-reports" label="Reportes Mensuales" icon={<CalendarIcon className="h-5 w-5"/>} />

            <div className="px-4 py-2 mt-6 text-xs font-semibold text-blue-300 uppercase tracking-wider">Configuración</div>
            <NavLink page="import-data" label="Cargar Datos" icon={<UsersIcon className="h-5 w-5"/>} />
          </nav>
        </div>
        
        {/* Role Switcher */}
        <div className="p-4 border-t border-white/10 bg-black/10">
            <label className="block text-xs font-semibold text-blue-300 uppercase tracking-wider mb-2">Vista Actual:</label>
            <div className="relative">
                <select 
                    value={userRole} 
                    onChange={(e) => setUserRole(e.target.value as UserRole)}
                    className="w-full bg-white/10 border border-white/20 text-white text-sm rounded-lg p-2.5 focus:ring-secondary focus:border-secondary outline-none appearance-none cursor-pointer hover:bg-white/20 transition-colors"
                >
                    <option value="director" className="text-gray-900">Director (Vista General)</option>
                    <option value="coordinator" className="text-gray-900">Coordinador (Vista Táctica)</option>
                    <option value="tutor" className="text-gray-900">Tutor (Mi Salón)</option>
                </select>
                <div className="absolute inset-y-0 right-0 flex items-center pr-2 pointer-events-none">
                     <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path></svg>
                </div>
            </div>
            <div className="mt-2 text-center">
                 <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-secondary/20 text-secondary border border-secondary/30">
                    {getRoleLabel(userRole)}
                </span>
            </div>
        </div>

        <div className="p-4 text-center text-xs text-blue-300/60 border-t border-white/10">
          &copy; {new Date().getFullYear()} Class Report USSP
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
