
import React, { useState, useMemo } from 'react';
import { useIncidents } from '../hooks/useIncidents';
import { Incident, GeminiProgressAnalysis } from '../types';
import { generateStudentProgressReport } from '../services/geminiService';
import SparklesIcon from './icons/SparklesIcon';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import CheckCircleIcon from './icons/CheckCircleIcon';

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8', '#ff4d4d', '#4ddbff'];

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

const StudentProgress: React.FC = () => {
    const { incidents, loading: incidentsLoading } = useIncidents();
    const [selectedStudent, setSelectedStudent] = useState<string>('');
    const [analysisResult, setAnalysisResult] = useState<GeminiProgressAnalysis | null>(null);
    const [isAnalysisLoading, setAnalysisLoading] = useState(false);
    const [analysisError, setAnalysisError] = useState<string | null>(null);

    const uniqueStudentNames = useMemo(() => {
        return [...new Set(incidents.map(inc => inc.studentName))].sort();
    }, [incidents]);

    const studentIncidents = useMemo(() => {
        if (!selectedStudent) return [];
        return incidents
            .filter(inc => inc.studentName === selectedStudent)
            .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    }, [incidents, selectedStudent]);

    const handleGenerateAnalysis = async () => {
        if (!selectedStudent) return;
        setAnalysisLoading(true);
        setAnalysisError(null);
        setAnalysisResult(null);
        try {
            const result = await generateStudentProgressReport(selectedStudent, studentIncidents);
            setAnalysisResult(result);
        } catch (error) {
            if (error instanceof Error) {
                setAnalysisError(error.message);
            } else {
                setAnalysisError("Ocurrió un error desconocido.");
            }
        } finally {
            setAnalysisLoading(false);
        }
    };
    
    const incidentsByCategory = useMemo(() => {
        if (studentIncidents.length === 0) return [];
        const categoryCounts = studentIncidents.reduce((acc, incident) => {
            acc[incident.category] = (acc[incident.category] || 0) + 1;
            return acc;
        }, {} as Record<string, number>);

        return Object.entries(categoryCounts).map(([name, count]) => ({ name, count }));
    }, [studentIncidents]);

    const incidentsOverTime = useMemo(() => {
        if (studentIncidents.length === 0) return [];
        const dateCounts = studentIncidents.reduce((acc, incident) => {
            const date = new Date(incident.date).toLocaleDateString('es-ES', { month: 'short', day: 'numeric', timeZone: 'UTC' });
            acc[date] = (acc[date] || 0) + 1;
            return acc;
        }, {} as Record<string, number>);
        
        return Object.entries(dateCounts).map(([date, count]) => ({ date, incidencias: count }));
    }, [studentIncidents]);


    if (incidentsLoading) {
        return <div className="flex justify-center items-center h-full"><div className="animate-spin rounded-full h-16 w-16 border-t-2 border-b-2 border-primary"></div></div>;
    }

    if (uniqueStudentNames.length === 0) {
        return (
            <div className="text-center bg-white p-10 rounded-lg shadow-md">
                <h2 className="text-2xl font-bold text-gray-800 mb-4">No hay estudiantes</h2>
                <p className="text-gray-600">Registre una incidencia para poder ver el progreso de un estudiante.</p>
            </div>
        );
    }
    
    const TrendIndicator: React.FC<{ trend: GeminiProgressAnalysis['trend'] }> = ({ trend }) => {
        const trendInfo = {
            Positiva: { text: "Positiva", color: "text-green-600", bgColor: "bg-green-100" },
            Negativa: { text: "Negativa", color: "text-red-600", bgColor: "bg-red-100" },
            Neutra: { text: "Neutra", color: "text-gray-600", bgColor: "bg-gray-100" },
        };
        const { text, color, bgColor } = trendInfo[trend];
        return <span className={`px-3 py-1 text-sm font-medium rounded-full ${bgColor} ${color}`}>{text}</span>;
    };

    return (
        <div className="space-y-6">
            <div className="bg-white p-6 rounded-lg shadow-md">
                <h2 className="text-2xl font-bold text-gray-800 mb-4">Análisis de Progreso del Estudiante</h2>
                <div className="max-w-md">
                    <label htmlFor="student-select" className="block text-sm font-medium text-gray-700 mb-1">Seleccione un Estudiante</label>
                    <select
                        id="student-select"
                        value={selectedStudent}
                        onChange={(e) => {
                            setSelectedStudent(e.target.value);
                            setAnalysisResult(null); // Clear previous analysis
                            setAnalysisError(null);
                        }}
                        className="w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-accent focus:border-accent"
                    >
                        <option value="" disabled>-- Elija un estudiante --</option>
                        {uniqueStudentNames.map(name => <option key={name} value={name}>{name}</option>)}
                    </select>
                </div>
            </div>

            {selectedStudent && (
                <div className="space-y-6">
                    <div className="bg-white p-6 rounded-lg shadow-md">
                        <div className="flex flex-col md:flex-row justify-between md:items-center gap-4">
                            <h3 className="text-xl font-bold text-primary">Progreso de: {selectedStudent}</h3>
                            <button
                                onClick={handleGenerateAnalysis}
                                disabled={isAnalysisLoading || studentIncidents.length < 2}
                                className="inline-flex items-center justify-center px-6 py-2 border border-transparent text-base font-medium rounded-md shadow-sm text-white bg-accent hover:bg-primary focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-accent disabled:bg-gray-400 disabled:cursor-not-allowed"
                            >
                                <SparklesIcon className="mr-2 h-5 w-5" />
                                {isAnalysisLoading ? 'Analizando...' : 'Analizar Progreso con IA'}
                            </button>
                        </div>
                         {studentIncidents.length < 2 && <p className="text-sm text-yellow-700 mt-2">Se necesitan al menos 2 incidentes para generar un análisis de progreso.</p>}
                    </div>
                    
                    {isAnalysisLoading && <div className="flex justify-center py-10"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div></div>}
                    {analysisError && <div className="bg-red-100 border-l-4 border-red-500 text-red-700 p-4" role="alert"><p className="font-bold">Error</p><p>{analysisError}</p></div>}
                    
                    {analysisResult && (
                        <div className="bg-white p-6 rounded-lg shadow-md space-y-6">
                             <div className="flex justify-between items-start">
                                <div>
                                    <h4 className="text-lg font-semibold text-gray-800">Resumen del Análisis</h4>
                                    <p className="text-gray-600 mt-1">{formatText(analysisResult.summary)}</p>
                                </div>
                                <TrendIndicator trend={analysisResult.trend} />
                            </div>
                            
                            <div>
                                <h4 className="text-lg font-semibold text-gray-800 mb-2">Observaciones Clave</h4>
                                <ul className="list-disc list-inside space-y-2 text-gray-700">
                                    {analysisResult.keyObservations.map((obs, i) => <li key={i} className="bg-gray-50 p-3 rounded-md">{formatText(obs)}</li>)}
                                </ul>
                            </div>
                            
                            {analysisResult.nextSteps && analysisResult.nextSteps.length > 0 && (
                                <div>
                                    <h4 className="text-lg font-semibold text-gray-800 mb-2">Próximos Pasos Sugeridos</h4>
                                    <ul className="space-y-3 text-gray-700">
                                        {analysisResult.nextSteps.map((step, i) => (
                                            <li key={i} className="flex items-start bg-gray-50 p-3 rounded-md">
                                                <CheckCircleIcon className="h-6 w-6 text-green-500 mr-3 flex-shrink-0 mt-1" />
                                                <span>{formatText(step)}</span>
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            )}
                        </div>
                    )}

                    {/* Data Visualization */}
                    {studentIncidents.length > 0 ? (
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                            <div className="bg-white p-6 rounded-lg shadow-md">
                                <h3 className="font-semibold text-lg text-gray-800 mb-4">Incidencias por Categoría</h3>
                                <ResponsiveContainer width="100%" height={300}>
                                    <PieChart>
                                        <Pie
                                            data={incidentsByCategory}
                                            cx="50%"
                                            cy="50%"
                                            labelLine={false}
                                            label={({ name, percent }) => `${name.substring(0, 15)}...: ${(percent * 100).toFixed(0)}%`}
                                            outerRadius={100}
                                            fill="#8884d8"
                                            dataKey="count"
                                        >
                                            {incidentsByCategory.map((entry, index) => (
                                                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                            ))}
                                        </Pie>
                                        <Tooltip wrapperClassName="!bg-white !border !border-gray-200 !rounded-md !shadow-lg" />
                                        <Legend />
                                    </PieChart>
                                </ResponsiveContainer>
                            </div>
                            <div className="bg-white p-6 rounded-lg shadow-md">
                                <h3 className="font-semibold text-lg text-gray-800 mb-4">Línea de Tiempo de Incidencias</h3>
                                <ResponsiveContainer width="100%" height={300}>
                                    <BarChart data={incidentsOverTime} margin={{ top: 5, right: 20, left: -10, bottom: 5 }}>
                                        <CartesianGrid strokeDasharray="3 3" />
                                        <XAxis dataKey="date" />
                                        <YAxis allowDecimals={false} />
                                        <Tooltip wrapperClassName="!bg-white !border !border-gray-200 !rounded-md !shadow-lg" />
                                        <Legend />
                                        <Bar dataKey="incidencias" fill="#2D7DD2" />
                                    </BarChart>
                                </ResponsiveContainer>
                            </div>
                        </div>
                    ) : (
                        <div className="bg-white p-10 rounded-lg shadow-md text-center">
                            <h3 className="text-xl text-gray-700">Este estudiante no tiene incidencias registradas.</h3>
                        </div>
                    )}

                </div>
            )}
        </div>
    );
};

export default StudentProgress;
