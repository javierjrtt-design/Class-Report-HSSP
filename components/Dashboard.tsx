
import React, { useState, useEffect, useMemo } from 'react';
import { useIncidents } from '../hooks/useIncidents';
import { IncidentCategory, Page, ActionTaken, UserRole, Incident } from '../types';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line } from 'recharts';
import PlusIcon from './icons/PlusIcon';
import DailyReportPrompt from './DailyReportPrompt';
import { generateOverallDailySummary } from '../services/geminiService';
import RobotIcon from './icons/RobotIcon';
import RefreshIcon from './icons/RefreshIcon';

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8', '#ff4d4d', '#4ddbff', '#FF69B4'];
const ACTION_COLORS: Record<ActionTaken, string> = {
    [ActionTaken.VERBAL_WARNING]: '#82ca9d',
    [ActionTaken.SEAT_CHANGE]: '#0088FE',
    [ActionTaken.TEMPORARY_REMOVAL]: '#FFBB28',
    [ActionTaken.DETENTION]: '#ffc658',
    [ActionTaken.REFERRAL]: '#ff8042',
    [ActionTaken.SUSPENSION]: '#e64d4d',
    [ActionTaken.PARENT_CONTACT]: '#8884d8',
    [ActionTaken.RECOGNITION]: '#FF69B4',
};

// Helper to format bold text from markdown
const formatText = (text: string) => {
  if (!text) return null;
  return text.split(/(\*\*.*?\*\*)/g).map((part, index) =>
    part.startsWith('**') && part.endsWith('**') ? (
      <strong key={index} className="font-bold">{part.slice(2, -2)}</strong>
    ) : (
      part
    )
  );
};

interface DashboardProps {
  setActivePage: (page: Page) => void;
}

const StatCard: React.FC<{ title: string; value: string | number, description: string, color?: string }> = ({ title, value, description, color = "bg-white" }) => (
    <div className={`${color} p-6 rounded-lg shadow-md border border-gray-100`}>
      <h3 className="text-gray-500 text-sm font-medium uppercase tracking-wider">{title}</h3>
      <p className="text-3xl font-bold text-gray-800 mt-2">{value}</p>
      <p className="text-sm text-gray-500 mt-1">{description}</p>
    </div>
);

// --- DIRECTOR DASHBOARD (Strategic/High Level) ---
const DirectorDashboard: React.FC<{ 
    incidents: Incident[], 
    setActivePage: (page: Page) => void,
    setInitialStudentFilter: (name: string) => void
}> = ({ incidents, setActivePage, setInitialStudentFilter }) => {
    
    const [dailySummary, setDailySummary] = useState<string | null>(null);
    const [isSummaryLoading, setIsSummaryLoading] = useState(false);
    const [summaryError, setSummaryError] = useState<string | null>(null);

    const todaysIncidents = incidents.filter(inc => inc.date === new Date().toISOString().split('T')[0]);

    const fetchDailySummary = async () => {
        if (todaysIncidents.length === 0) {
            setDailySummary(null);
            return;
        }
        setIsSummaryLoading(true);
        setSummaryError(null);
        try {
            const summary = await generateOverallDailySummary(todaysIncidents);
            setDailySummary(summary);
        } catch (error) {
            setSummaryError("No se pudo generar el resumen.");
        } finally {
            setIsSummaryLoading(false);
        }
    };

    useEffect(() => {
        if (todaysIncidents.length > 0) fetchDailySummary();
    }, [incidents.length]);

    // Critical Risks
    const riskStudents = Object.entries(incidents.reduce((acc, curr) => {
        acc[curr.studentName] = (acc[curr.studentName] || 0) + 1;
        return acc;
    }, {} as Record<string, number>))
    .sort((a, b) => (b[1] as number) - (a[1] as number))
    .slice(0, 5);

    return (
        <div className="space-y-6">
            <div className="bg-primary/10 border-l-4 border-primary p-4 rounded-r-lg mb-6">
                 <h2 className="text-xl font-bold text-primary">Panel del Director</h2>
                 <p className="text-sm text-gray-600">Visión estratégica y riesgos críticos.</p>
            </div>

            <DailyReportPrompt setActivePage={setActivePage} />

            {/* AI Summary Section */}
            {todaysIncidents.length > 0 && (
                <div className="bg-white p-6 rounded-lg shadow-md relative border-l-4 border-accent">
                    <div className="flex justify-between items-start mb-2">
                        <div className="flex items-center">
                             <div className="bg-gradient-to-tr from-blue-500 to-purple-500 p-2 rounded-lg mr-3 shadow-sm">
                                <RobotIcon className="h-6 w-6 text-white" />
                            </div>
                            <h3 className="font-bold text-lg text-gray-800">Resumen Ejecutivo del Día</h3>
                        </div>
                        <button onClick={fetchDailySummary} disabled={isSummaryLoading} className="text-gray-500 hover:text-primary disabled:text-gray-300 disabled:cursor-not-allowed">
                            <RefreshIcon className={`h-5 w-5 ${isSummaryLoading ? 'animate-spin' : ''}`} />
                        </button>
                    </div>
                    {isSummaryLoading ? (
                         <div className="space-y-2 animate-pulse mt-2">
                            <div className="h-4 bg-gray-200 rounded w-5/6"></div>
                            <div className="h-4 bg-gray-200 rounded w-4/6"></div>
                        </div>
                    ) : (
                        <p className="text-gray-600 mt-2 leading-relaxed">{dailySummary ? formatText(dailySummary) : 'Generando análisis...'}</p>
                    )}
                </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <StatCard title="Total Incidencias" value={incidents.length} description="Año lectivo actual" />
                <StatCard title="Incidencias Hoy" value={todaysIncidents.length} description="Necesitan atención inmediata" color={todaysIncidents.length > 0 ? 'bg-red-50' : 'bg-green-50'} />
                <div className="bg-white p-6 rounded-lg shadow-md">
                    <h3 className="text-gray-500 text-sm font-medium uppercase tracking-wider mb-2">Estudiantes en Riesgo</h3>
                    <ul className="space-y-2">
                        {riskStudents.map(([name, count], idx) => (
                            <li key={idx} className="flex justify-between items-center text-sm cursor-pointer hover:bg-gray-50 p-1 rounded" onClick={() => { setInitialStudentFilter(name); setActivePage('incident-log'); }}>
                                <span className="font-medium text-gray-700">{idx + 1}. {name}</span>
                                <span className="bg-red-100 text-red-700 py-0.5 px-2 rounded-full text-xs font-bold">{count}</span>
                            </li>
                        ))}
                    </ul>
                </div>
            </div>
            
            <div className="bg-white p-6 rounded-lg shadow-md">
                <h3 className="font-semibold text-lg text-gray-800 mb-4">Tendencia General de la Institución</h3>
                <ResponsiveContainer width="100%" height={300}>
                    <LineChart data={Object.entries(incidents.reduce((acc, curr) => {
                         const date = new Date(curr.date).toLocaleDateString('es-ES', { month: 'short', day: 'numeric' });
                         acc[date] = (acc[date] || 0) + 1;
                         return acc;
                    }, {} as Record<string, number>)).map(([d, c]) => ({ date: d, count: c }))}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="date" />
                        <YAxis />
                        <Tooltip />
                        <Line type="monotone" dataKey="count" stroke="#1F4E79" strokeWidth={3} />
                    </LineChart>
                </ResponsiveContainer>
            </div>
        </div>
    );
};

// --- COORDINATOR DASHBOARD (Tactical/Stats) ---
const CoordinatorDashboard: React.FC<{ incidents: Incident[] }> = ({ incidents }) => {
    
    // Stats by Grade
    const incidentsByGrade = useMemo(() => {
        const counts = incidents.reduce((acc, curr) => {
            const grade = curr.grade || 'Sin Grado';
            acc[grade] = (acc[grade] || 0) + 1;
            return acc;
        }, {} as Record<string, number>);
        return Object.entries(counts).map(([name, count]) => ({ name, count })).sort((a,b) => (b.count as number) - (a.count as number));
    }, [incidents]);

    // Stats by Category
    const incidentsByCategory = useMemo(() => {
        const counts = incidents.reduce((acc, curr) => {
            acc[curr.category] = (acc[curr.category] || 0) + 1;
            return acc;
        }, {} as Record<string, number>);
        return Object.entries(counts).map(([name, count]) => ({ name, count })).sort((a,b) => (b.count as number) - (a.count as number));
    }, [incidents]);
    
    // Reports by Teacher
     const incidentsByTeacher = useMemo(() => {
        const counts = incidents.reduce((acc, curr) => {
            acc[curr.reportedBy] = (acc[curr.reportedBy] || 0) + 1;
            return acc;
        }, {} as Record<string, number>);
        return Object.entries(counts).map(([name, count]) => ({ name, count })).sort((a,b) => (b.count as number) - (a.count as number)).slice(0, 10);
    }, [incidents]);

    return (
        <div className="space-y-6">
            <div className="bg-secondary/10 border-l-4 border-secondary p-4 rounded-r-lg mb-6">
                 <h2 className="text-xl font-bold text-secondary-dark">Panel de Coordinación</h2>
                 <p className="text-sm text-gray-600">Análisis táctico por grados y categorías.</p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white p-6 rounded-lg shadow-md">
                    <h3 className="font-semibold text-lg text-gray-800 mb-4">Incidencias por Grado</h3>
                    <ResponsiveContainer width="100%" height={300}>
                        <BarChart data={incidentsByGrade} layout="vertical" margin={{ left: 20 }}>
                            <CartesianGrid strokeDasharray="3 3" />
                            <XAxis type="number" allowDecimals={false} />
                            <YAxis dataKey="name" type="category" width={80} />
                            <Tooltip />
                            <Bar dataKey="count" fill="#F59E0B" />
                        </BarChart>
                    </ResponsiveContainer>
                </div>

                <div className="bg-white p-6 rounded-lg shadow-md">
                    <h3 className="font-semibold text-lg text-gray-800 mb-4">Distribución por Categoría</h3>
                    <ResponsiveContainer width="100%" height={300}>
                        <PieChart>
                            <Pie
                                data={incidentsByCategory}
                                cx="50%"
                                cy="50%"
                                innerRadius={60}
                                outerRadius={80}
                                fill="#8884d8"
                                paddingAngle={5}
                                dataKey="count"
                            >
                                {incidentsByCategory.map((entry, index) => (
                                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                ))}
                            </Pie>
                            <Tooltip />
                            <Legend layout="vertical" align="right" verticalAlign="middle" />
                        </PieChart>
                    </ResponsiveContainer>
                </div>
            </div>

             <div className="bg-white p-6 rounded-lg shadow-md">
                <h3 className="font-semibold text-lg text-gray-800 mb-4">Actividad de Reportes por Docente (Top 10)</h3>
                <ResponsiveContainer width="100%" height={250}>
                     <BarChart data={incidentsByTeacher}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="name" />
                        <YAxis allowDecimals={false} />
                        <Tooltip />
                        <Bar dataKey="count" fill="#3B82F6" />
                    </BarChart>
                </ResponsiveContainer>
            </div>
        </div>
    );
};

// --- TUTOR DASHBOARD (Operational/Classroom) ---
const TutorDashboard: React.FC<{ 
    incidents: Incident[], 
    setActivePage: (page: Page) => void,
    setInitialStudentFilter: (name: string) => void
}> = ({ incidents, setActivePage, setInitialStudentFilter }) => {
    // Simulated "My Classroom" selector since we don't have auth
    const [myGrade, setMyGrade] = useState('');
    const [myClassroom, setMyClassroom] = useState('');
    
    const uniqueGrades = [...new Set(incidents.map(i => i.grade).filter(Boolean))].sort();
    const uniqueClassrooms = [...new Set(incidents.map(i => i.classroom).filter(Boolean))].sort();

    // Default to first available if not set
    useEffect(() => {
        if (!myGrade && uniqueGrades.length > 0) setMyGrade(uniqueGrades[0]);
        if (!myClassroom && uniqueClassrooms.length > 0) setMyClassroom(uniqueClassrooms[0]);
    }, [uniqueGrades, uniqueClassrooms]);

    const myIncidents = incidents.filter(i => 
        (!myGrade || i.grade === myGrade) && 
        (!myClassroom || i.classroom === myClassroom)
    );

    const myStudents = useMemo(() => {
        const counts = myIncidents.reduce((acc, curr) => {
            acc[curr.studentName] = (acc[curr.studentName] || 0) + 1;
            return acc;
        }, {} as Record<string, number>);
        return Object.entries(counts).sort((a,b) => (b[1] as number) - (a[1] as number));
    }, [myIncidents]);

    return (
        <div className="space-y-6">
            <div className="bg-green-50 border-l-4 border-green-500 p-4 rounded-r-lg mb-6 flex justify-between items-center">
                 <div>
                    <h2 className="text-xl font-bold text-green-800">Mi Salón de Clases</h2>
                    <p className="text-sm text-gray-600">Gestión de convivencia de mi grupo.</p>
                 </div>
                 <div className="flex gap-2">
                     <select value={myGrade} onChange={e => setMyGrade(e.target.value)} className="text-sm border-gray-300 rounded-md shadow-sm">
                         {uniqueGrades.map(g => <option key={g} value={g}>{g}</option>)}
                     </select>
                     <select value={myClassroom} onChange={e => setMyClassroom(e.target.value)} className="text-sm border-gray-300 rounded-md shadow-sm">
                         {uniqueClassrooms.map(c => <option key={c} value={c}>{c}</option>)}
                     </select>
                 </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <StatCard title="Total Incidencias" value={myIncidents.length} description="En mi salón este año" />
                <StatCard 
                    title="Última Semana" 
                    value={myIncidents.filter(i => {
                        const d = new Date(i.date);
                        const now = new Date();
                        const diffTime = Math.abs(now.getTime() - d.getTime());
                        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)); 
                        return diffDays <= 7;
                    }).length} 
                    description="Registros recientes" 
                    color="bg-blue-50"
                />
                 <div className="bg-white p-6 rounded-lg shadow-md flex flex-col justify-center items-center">
                    <button onClick={() => setActivePage('new-incident')} className="w-full bg-green-600 hover:bg-green-700 text-white font-bold py-3 px-4 rounded-lg shadow transition-colors flex items-center justify-center">
                        <PlusIcon className="w-6 h-6 mr-2" />
                        Reportar Nuevo
                    </button>
                 </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 bg-white p-6 rounded-lg shadow-md">
                    <h3 className="font-semibold text-lg text-gray-800 mb-4">Mis Estudiantes (Incidencias)</h3>
                     <div className="overflow-x-auto">
                        <table className="min-w-full divide-y divide-gray-200">
                            <thead className="bg-gray-50">
                                <tr>
                                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Estudiante</th>
                                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Total</th>
                                    <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Acción</th>
                                </tr>
                            </thead>
                            <tbody className="bg-white divide-y divide-gray-200">
                                {myStudents.length > 0 ? myStudents.map(([name, count], idx) => (
                                    <tr key={idx} className="hover:bg-gray-50">
                                        <td className="px-4 py-3 whitespace-nowrap text-sm font-medium text-gray-900">{name}</td>
                                        <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-500">
                                            <span className={`px-2 py-1 rounded-full text-xs font-bold ${count > 3 ? 'bg-red-100 text-red-800' : 'bg-green-100 text-green-800'}`}>
                                                {count}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3 whitespace-nowrap text-right text-sm font-medium">
                                            <button onClick={() => { setInitialStudentFilter(name); setActivePage('student-progress'); }} className="text-primary hover:text-accent">
                                                Ver Progreso
                                            </button>
                                        </td>
                                    </tr>
                                )) : (
                                    <tr><td colSpan={3} className="px-4 py-4 text-center text-gray-500">No hay incidencias registradas en este salón.</td></tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>

                <div className="bg-white p-6 rounded-lg shadow-md">
                     <h3 className="font-semibold text-lg text-gray-800 mb-4">Tipos de Incidencias</h3>
                     <ResponsiveContainer width="100%" height={300}>
                        <PieChart>
                            <Pie
                                data={Object.entries(myIncidents.reduce((acc, curr) => {
                                    acc[curr.category] = (acc[curr.category] || 0) + 1;
                                    return acc;
                                }, {} as Record<string, number>)).map(([name, count]) => ({ name, count }))}
                                cx="50%"
                                cy="50%"
                                innerRadius={40}
                                outerRadius={80}
                                fill="#8884d8"
                                dataKey="count"
                            >
                                {Object.entries(myIncidents).map((entry, index) => (
                                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                ))}
                            </Pie>
                            <Tooltip />
                            <Legend layout="vertical" />
                        </PieChart>
                    </ResponsiveContainer>
                </div>
            </div>
        </div>
    );
};


const Dashboard: React.FC<DashboardProps> = ({ setActivePage }) => {
  const { incidents, loading, setInitialStudentFilter, userRole } = useIncidents();

  if (loading) {
    return <div className="flex justify-center items-center h-full"><div className="animate-spin rounded-full h-16 w-16 border-t-2 border-b-2 border-primary"></div></div>;
  }

  const totalIncidents = incidents.length;
  
  if (totalIncidents === 0) {
    return (
      <div className="text-center bg-white p-10 rounded-lg shadow-md">
        <h2 className="text-2xl font-bold text-gray-800 mb-4">¡Bienvenido!</h2>
        <p className="text-gray-600 mb-6">Aún no se han registrado incidencias. ¡Comience por añadir una!</p>
        <button
          onClick={() => setActivePage('new-incident')}
          className="inline-flex items-center px-6 py-3 border border-transparent text-base font-medium rounded-md shadow-sm text-white bg-primary hover:bg-accent focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-accent"
        >
          <PlusIcon className="mr-2 -ml-1 h-5 w-5" />
          Registrar Primera Incidencia
        </button>
      </div>
    );
  }

  // Render Dashboard based on Role
  switch(userRole) {
      case 'director':
          return <DirectorDashboard incidents={incidents} setActivePage={setActivePage} setInitialStudentFilter={setInitialStudentFilter} />;
      case 'coordinator':
          return <CoordinatorDashboard incidents={incidents} />;
      case 'tutor':
          return <TutorDashboard incidents={incidents} setActivePage={setActivePage} setInitialStudentFilter={setInitialStudentFilter} />;
      default:
          return <DirectorDashboard incidents={incidents} setActivePage={setActivePage} setInitialStudentFilter={setInitialStudentFilter} />;
  }
};

export default Dashboard;
