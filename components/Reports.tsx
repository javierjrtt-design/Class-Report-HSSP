
import React, { useState, useMemo } from 'react';
import { useIncidents } from '../hooks/useIncidents';
import { Incident } from '../types';
import { generateDailyReportForTutor, generateOverallDailySummary } from '../services/geminiService';
import SparklesIcon from './icons/SparklesIcon';
import ChevronDownIcon from './icons/ChevronDownIcon';

type ReportsByTutor = Record<string, string>;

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

const Reports: React.FC = () => {
    const { incidents } = useIncidents();
    const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
    const [selectedTutor, setSelectedTutor] = useState<string>('');
    const [generatedReports, setGeneratedReports] = useState<ReportsByTutor>({});
    const [overallSummary, setOverallSummary] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [copiedTutor, setCopiedTutor] = useState<string | null>(null);
    const [openTutor, setOpenTutor] = useState<string | null>(null);

    const uniqueTutors = useMemo(() => {
        return [...new Set(incidents.map(inc => inc.reportedBy))].sort();
    }, [incidents]);

    const handleGenerateReports = async () => {
        setLoading(true);
        setError(null);
        setGeneratedReports({});
        setOverallSummary(null);
        setOpenTutor(null);

        let incidentsToReport = incidents.filter(inc => inc.date === selectedDate);

        if (selectedTutor) {
            incidentsToReport = incidentsToReport.filter(inc => inc.reportedBy === selectedTutor);
        }

        if (incidentsToReport.length === 0) {
            setLoading(false);
            return;
        }

        const incidentsByTutor: Record<string, Incident[]> = incidentsToReport.reduce((acc, inc) => {
            acc[inc.reportedBy] = acc[inc.reportedBy] || [];
            acc[inc.reportedBy].push(inc);
            return acc;
        }, {} as Record<string, Incident[]>);

        try {
            const reportPromises = Object.entries(incidentsByTutor).map(([tutorName, tutorIncidents]) => 
                generateDailyReportForTutor(tutorName, tutorIncidents)
                .then(report => ({ [tutorName]: report }))
            );
            
            const summaryPromise = generateOverallDailySummary(incidentsToReport);

            const [summary, reports] = await Promise.all([
                summaryPromise,
                Promise.all(reportPromises)
            ]);
            
            setOverallSummary(summary);
            const combinedReports = reports.reduce((acc, report) => ({...acc, ...report}), {} as ReportsByTutor);
            setGeneratedReports(combinedReports);

        // FIX: Replaced the catch block to correctly handle unknown error types.
        } catch (err) {
            if (err instanceof Error) {
                setError(err.message);
            } else {
                setError('Ocurrió un error al generar los reportes.');
            }
        } finally {
            setLoading(false);
        }
    };

    const handleCopyToClipboard = (tutorName: string, text: string) => {
        navigator.clipboard.writeText(`Reporte de Incidencias - ${new Date(selectedDate).toLocaleDateString('es-ES', { day: '2-digit', month: 'long', year: 'numeric' })}\n\nTutor: ${tutorName}\n\n${text}`);
        setCopiedTutor(tutorName);
        setTimeout(() => setCopiedTutor(null), 2000);
    }

    const toggleAccordion = (tutorName: string) => {
        setOpenTutor(openTutor === tutorName ? null : tutorName);
    }

    const hasGeneratedContent = Object.keys(generatedReports).length > 0 || overallSummary;

    return (
        <div className="max-w-4xl mx-auto space-y-6">
            <div className="bg-white p-6 rounded-lg shadow-md">
                <h2 className="text-2xl font-bold text-gray-800 mb-4">Generador de Reportes Diarios</h2>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
                    <div className="w-full">
                        <label htmlFor="date-selector" className="block text-sm font-medium text-gray-700 mb-1">Fecha</label>
                        <input
                            id="date-selector"
                            type="date"
                            value={selectedDate}
                            onChange={(e) => setSelectedDate(e.target.value)}
                            className="w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-accent focus:border-accent"
                        />
                    </div>
                     <div className="w-full">
                        <label htmlFor="tutor-selector" className="block text-sm font-medium text-gray-700 mb-1">Docente</label>
                        <select
                            id="tutor-selector"
                            value={selectedTutor}
                            onChange={(e) => setSelectedTutor(e.target.value)}
                             className="w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-accent focus:border-accent"
                        >
                            <option value="">Todos los Docentes</option>
                            {uniqueTutors.map(tutor => (
                                <option key={tutor} value={tutor}>{tutor}</option>
                            ))}
                        </select>
                    </div>
                    <button
                        onClick={handleGenerateReports}
                        disabled={loading}
                        className="w-full inline-flex items-center justify-center px-6 py-2 border border-transparent text-base font-medium rounded-md shadow-sm text-white bg-primary hover:bg-accent focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-accent disabled:bg-gray-400"
                    >
                        <SparklesIcon className="mr-2 h-5 w-5" />
                        {loading ? 'Generando...' : 'Generar Reportes'}
                    </button>
                </div>
            </div>

            {loading && (
                <div className="flex justify-center items-center py-10">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
                </div>
            )}

            {error && (
                <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-md" role="alert">
                    <strong className="font-bold">Error: </strong>
                    <span>{error}</span>
                </div>
            )}
            
            {hasGeneratedContent && !loading && (
                 <div className="space-y-4">
                    {overallSummary && (
                        <div className="bg-white p-5 rounded-lg shadow">
                            <h3 className="text-xl font-semibold text-primary mb-2">Resumen General del Día</h3>
                             <p className="text-gray-700 whitespace-pre-wrap">{formatText(overallSummary)}</p>
                        </div>
                    )}
                    
                    {Object.keys(generatedReports).length > 0 && (
                        <div className="bg-white rounded-lg shadow">
                            <h3 className="text-xl font-semibold text-primary p-5">Reportes por Docente</h3>
                             <div className="border-t border-gray-200">
                                {Object.entries(generatedReports).map(([tutorName, report]: [string, string]) => (
                                    <div key={tutorName} className="border-b border-gray-200 last:border-b-0">
                                        <button onClick={() => toggleAccordion(tutorName)} className="w-full flex justify-between items-center p-5 text-left font-medium text-gray-800 hover:bg-gray-50 focus:outline-none">
                                            <span>{tutorName}</span>
                                            <ChevronDownIcon className={`h-5 w-5 transition-transform ${openTutor === tutorName ? 'rotate-180' : ''}`} />
                                        </button>
                                        {openTutor === tutorName && (
                                            <div className="px-5 pb-5">
                                                <p className="text-gray-700 whitespace-pre-wrap">{formatText(report)}</p>
                                                <div className="mt-4 text-right">
                                                    <button
                                                        onClick={() => handleCopyToClipboard(tutorName, report)}
                                                        className={`px-3 py-1 text-sm font-medium rounded-md transition-colors ${copiedTutor === tutorName ? 'bg-green-500 text-white' : 'bg-gray-200 text-gray-700 hover:bg-gray-300'}`}
                                                    >
                                                        {copiedTutor === tutorName ? '¡Copiado!' : 'Copiar Reporte'}
                                                    </button>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

export default Reports;
