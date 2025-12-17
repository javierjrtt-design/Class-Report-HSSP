import React, { useState, useEffect } from 'react';
import { useIncidents } from '../hooks/useIncidents';
import { Page } from '../types';
import BellIcon from './icons/BellIcon';

interface DailyReportPromptProps {
    setActivePage: (page: Page) => void;
}

const DailyReportPrompt: React.FC<DailyReportPromptProps> = ({ setActivePage }) => {
    const { incidents } = useIncidents();
    const [isVisible, setIsVisible] = useState(false);

    useEffect(() => {
        const checkConditions = () => {
            const now = new Date();
            const endOfDayHour = 16; // 4 PM

            if (now.getHours() < endOfDayHour) {
                setIsVisible(false);
                return;
            }

            const todayISOString = now.toISOString().split('T')[0];
            const hasIncidentsToday = incidents.some(inc => inc.date === todayISOString);

            setIsVisible(hasIncidentsToday);
        };

        checkConditions();
        // Optional: Check again every few minutes if the app is left open
        const interval = setInterval(checkConditions, 5 * 60 * 1000); 

        return () => clearInterval(interval);

    }, [incidents]);

    if (!isVisible) {
        return null;
    }

    return (
        <div className="bg-yellow-100 border-l-4 border-secondary text-yellow-800 p-4 rounded-md shadow-md mb-6" role="alert">
            <div className="flex items-center flex-wrap">
                <div className="py-1">
                    <BellIcon className="h-6 w-6 text-secondary mr-3" />
                </div>
                <div className="flex-1 min-w-[200px]">
                    <p className="font-bold">Fin del Día</p>
                    <p className="text-sm">Hay incidencias registradas hoy que están listas para ser incluidas en el reporte diario.</p>
                </div>
                <div className="ml-auto pl-3 mt-2 sm:mt-0">
                    <button
                        onClick={() => setActivePage('reports')}
                        className="w-full sm:w-auto px-4 py-2 bg-secondary text-dark font-semibold rounded-lg hover:bg-yellow-500 transition-colors"
                    >
                        Generar Reportes
                    </button>
                </div>
            </div>
        </div>
    );
};

export default DailyReportPrompt;
