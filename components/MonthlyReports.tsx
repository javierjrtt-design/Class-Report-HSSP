
import React, { useState, useMemo } from 'react';
import { useIncidents } from '../hooks/useIncidents';
import { Incident } from '../types';
import { generateMonthlyStudentReport, generateMonthlyTeacherReport } from '../services/geminiService';
import SparklesIcon from './icons/SparklesIcon';

type ReportsByEntity = Record<string, string>;

const MONTH_NAMES = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];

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

const MonthlyReports: React.FC = () => {
    const { incidents } = useIncidents();
    const currentYear = new Date().getFullYear();
    const currentMonth = new Date().getMonth();

    const [selectedYear, setSelectedYear] = useState(currentYear);
    const [selectedMonth, setSelectedMonth] = useState(currentMonth);
    const [studentReports, setStudentReports] = useState<ReportsByEntity>({});
    const [teacherReports, setTeacherReports] = useState<ReportsByEntity>({});
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [copiedKey, setCopiedKey] = useState<string | null>(null);

    const availableYears = useMemo(() => {
        const years = new Set(incidents.map(inc => new Date(inc.date).getFullYear()));
        // FIX: Explicitly specify the types of the sort callback parameters as numbers to prevent type errors during the arithmetic operation.
        return Array.from(years).sort((a: number, b: number) => b - a);
    }, [incidents]);

    const handleGenerateReports = async () => {
        setLoading(true);
        setError(null);
        setStudentReports({});
        setTeacherReports({});

        const incidentsForMonth = incidents.filter(inc => {
            const incDate = new Date(inc.date);
            return incDate.getFullYear() === selectedYear && incDate.getMonth() === selectedMonth;
        });

        if (incidentsForMonth.length === 0) {
            setLoading(false);
            return;
        }

        // FIX: Explicitly typed the accumulator for `reduce` to ensure `acc` is correctly typed as an object with string keys and Incident array values.
        const incidentsByStudent = incidentsForMonth.reduce((acc, inc) => {
            if (!acc[inc.studentName]) {
                acc[inc.studentName] = [];
            }
            acc[inc.studentName].push(inc);
            return acc;
        }, {} as Record<string, Incident[]>);

        // FIX: Explicitly typed the accumulator for `reduce` to ensure `acc` is correctly typed as an object with string keys and Incident array values.
        const incidentsByTeacher = incidentsForMonth.reduce((acc, inc) => {
            if (!acc[inc.reportedBy]) {
                acc[inc.reportedBy] = [];
            }
            acc[inc.reportedBy].push(inc);
            return acc;
        }, {} as Record<string, Incident[]>);
        
        const monthName = MONTH_NAMES[selectedMonth];

        try {
            const studentReportPromises = Object.entries(incidentsByStudent).map(([studentName, studentIncidents]: [string, Incident[]]) =>
                generateMonthlyStudentReport(studentName, studentIncidents, monthName, selectedYear).then(report => ({ [studentName]: report }))
            );
            
            const teacherReportPromises = Object.entries(incidentsByTeacher).map(([teacherName, teacherIncidents]: [string, Incident[]]) =>
                generateMonthlyTeacherReport(teacherName, teacherIncidents, monthName, selectedYear).then(report => ({ [teacherName]: report }))
            );

            const [studentResults, teacherResults] = await Promise.all([
                Promise.all(studentReportPromises),
                Promise.all(teacherReportPromises)
            ]);

            setStudentReports(studentResults.reduce((acc, report) => ({ ...acc, ...report }), {}));
            setTeacherReports(teacherResults.reduce((acc, report) => ({ ...acc, ...report }), {}));

        } catch (err) {
            if (err instanceof Error) {
                setError(err.message);
            } else {
                setError('Ocurrió un error desconocido al generar los reportes.');
            }
        } finally {
            setLoading(false);
        }
    };
    
    const handleCopyToClipboard = (key: string, text: string) => {
        const monthName = MONTH_NAMES[selectedMonth];
        navigator.clipboard.writeText(`Reporte Mensual - ${monthName} ${selectedYear}\n\n${key}\n\n${text}`);
        setCopiedKey(key);
        setTimeout(() => setCopiedKey(null), 2000);
    };

    const ReportCard: React.FC<{ entityName: string; report: string }> = ({ entityName, report }) => (
        <div className="bg-white p-4 rounded-lg shadow">
            <div className="flex justify-between items-start">
                <h4 className="text-lg font-semibold text-primary">{entityName}</h4>
                <button
                    onClick={() => handleCopyToClipboard(entityName, report)}
                    className={`px-3 py-1 text-sm font-medium rounded-md transition-colors ${copiedKey === entityName ? 'bg-green-500 text-white' : 'bg-gray-200 text-gray-700 hover:bg-gray-300'}`}
                >
                    {copiedKey === entityName ? '¡Copiado!' : 'Copiar'}
                </button>
            </div>
            <p className="mt-2 text-gray-700 whitespace-pre-wrap">{formatText(report)}</p>
        </div>
    );

    const hasGeneratedReports = Object.keys(studentReports).length > 0 || Object.keys(teacherReports).length > 0;

    return (
        <div className="max-w-6xl mx-auto space-y-6">
            <div className="bg-white p-6 rounded-lg shadow-md">
                <h2 className="text-2xl font-bold text-gray-800 mb-4">Generador de Reportes Mensuales</h2>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
                    <div>
                        <label htmlFor="month-select" className="block text-sm font-medium text-gray-700 mb-1">Mes</label>
                        <select id="month-select" value={selectedMonth} onChange={e => setSelectedMonth(Number(e.target.value))} className="w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-accent focus:border-accent">
                            {MONTH_NAMES.map((name, index) => <option key={name} value={index}>{name}</option>)}
                        </select>
                    </div>
                    <div>
                        <label htmlFor="year-select" className="block text-sm font-medium text-gray-700 mb-1">Año</label>
                        <select id="year-select" value={selectedYear} onChange={e => setSelectedYear(Number(e.target.value))} className="w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-accent focus:border-accent">
                            {availableYears.length > 0 ? availableYears.map(year => <option key={year} value={year}>{year}</option>) : <option>{currentYear}</option>}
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

            {loading && <div className="flex justify-center py-10"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div></div>}
            {error && <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-md" role="alert"><strong>Error:</strong> {error}</div>}
            
            {!loading && !error && hasGeneratedReports && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <div className="space-y-4">
                        <h3 className="text-xl font-bold text-gray-800">Reportes por Estudiante</h3>
                        {Object.keys(studentReports).length > 0 ? 
                            Object.entries(studentReports).map(([name, report]) => <ReportCard key={name} entityName={name} report={report} />) :
                            <p className="text-gray-500">No hay reportes de estudiantes para este mes.</p>
                        }
                    </div>
                    <div className="space-y-4">
                        <h3 className="text-xl font-bold text-gray-800">Reportes por Docente</h3>
                        {Object.keys(teacherReports).length > 0 ?
                            Object.entries(teacherReports).map(([name, report]) => <ReportCard key={name} entityName={name} report={report} />) :
                            <p className="text-gray-500">No hay reportes de docentes para este mes.</p>
                        }
                    </div>
                </div>
            )}
            
            {!loading && !hasGeneratedReports && (
                 <div className="text-center py-10 bg-white rounded-lg shadow-md">
                    <h3 className="text-xl text-gray-700">Listo para generar reportes.</h3>
                    <p className="text-gray-500 mt-2">Seleccione un mes y año y presione "Generar Reportes" para ver los resúmenes.</p>
                </div>
            )}
        </div>
    );
};

export default MonthlyReports;
