
import React, { useState, useRef, useEffect, useMemo } from 'react';
import { useIncidents } from '../hooks/useIncidents';
import { chatWithSchoolAssistant } from '../services/geminiService';
import { IncidentCategory, Incident } from '../types';
import RobotIcon from './icons/RobotIcon';
import ChatIcon from './icons/ChatIcon';

interface Message {
    role: 'user' | 'model';
    text: string;
}

const Chatbot: React.FC = () => {
    const { incidents, students } = useIncidents();
    const [input, setInput] = useState('');
    const [messages, setMessages] = useState<Message[]>([
        { role: 'model', text: '¡Hola! Soy tu Asistente de Convivencia Escolar. Puedo ayudarte a analizar casos, sugerir estrategias o revisar el historial de estudiantes. ¿En qué te puedo ayudar hoy?' }
    ]);
    const [isLoading, setIsLoading] = useState(false);
    const messagesEndRef = useRef<HTMLDivElement>(null);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    // Crear una lista de nombres únicos de estudiantes para búsqueda
    const uniqueStudentNames = useMemo(() => {
        const namesFromIncidents = incidents.map(i => i.studentName);
        const namesFromRoster = students.map(s => s.name);
        return [...new Set([...namesFromIncidents, ...namesFromRoster])];
    }, [incidents, students]);

    const calculateRiskProfile = (studentName: string) => {
        const studentIncidents = incidents.filter(i => i.studentName.toLowerCase() === studentName.toLowerCase());
        const totalIncidents = studentIncidents.length;
        
        if (totalIncidents === 0) return null;

        // Sort by date to get recent info
        studentIncidents.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
        
        const recentIncident = studentIncidents[0];
        const categories = studentIncidents.map(i => i.category);
        
        // Count occurrences
        const categoryCounts = categories.reduce((acc, curr) => {
            acc[curr] = (acc[curr] || 0) + 1;
            return acc;
        }, {} as Record<string, number>);

        const topCategory = Object.entries(categoryCounts).sort((a, b) => (b[1] as number) - (a[1] as number))[0]?.[0] || 'Varias';
        
        // Risk Logic
        let riskLevel = 'Bajo';
        
        const hasAggression = categories.includes(IncidentCategory.AGGRESSION);
        // FIX: Removed undefined categories BULLYING and THEFT from risk analysis logic
        
        if (totalIncidents > 5 || hasAggression) {
            riskLevel = 'ALTO';
        } else if (totalIncidents > 2) {
            riskLevel = 'Medio';
        }

        return {
            total: totalIncidents,
            level: riskLevel,
            topCategory,
            lastIncident: recentIncident.date,
            summary: `El estudiante ${studentName} tiene ${totalIncidents} incidencias registradas. La categoría más frecuente es "${topCategory}". Su última incidencia fue el ${recentIncident.date} (${recentIncident.category}: ${recentIncident.description}). Nivel de Riesgo calculado: ${riskLevel}.`
        };
    };

    const findContextInInput = (text: string): string | null => {
        // Simple search: check if any student name appears in the input text
        // Sort names by length descending to match "Juan Perez" before "Juan"
        const sortedNames = [...uniqueStudentNames].sort((a, b) => b.length - a.length);
        
        for (const name of sortedNames) {
            // Escape special regex chars in name just in case
            const escapedName = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            const regex = new RegExp(`\\b${escapedName}\\b`, 'i');
            
            if (regex.test(text)) {
                const profile = calculateRiskProfile(name);
                if (profile) {
                    return profile.summary;
                }
            }
        }
        return null;
    };

    const handleSend = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!input.trim()) return;

        const userMessage = input.trim();
        setInput('');
        setMessages(prev => [...prev, { role: 'user', text: userMessage }]);
        setIsLoading(true);

        // 1. Detectar contexto dinámico (Risk Score)
        const studentContext = findContextInInput(userMessage);
        
        // Prepare history for API (map to expected format)
        const apiHistory = messages.map(m => ({
            role: m.role,
            parts: [{ text: m.text }]
        }));

        try {
            // 2. Llamar a Gemini con el contexto inyectado
            const responseText = await chatWithSchoolAssistant(apiHistory, userMessage, studentContext);
            
            setMessages(prev => [...prev, { role: 'model', text: responseText }]);
        } catch (error) {
            setMessages(prev => [...prev, { role: 'model', text: 'Lo siento, hubo un error al conectar con el asistente. Por favor intenta de nuevo.' }]);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="flex flex-col h-[calc(100vh-140px)] bg-white rounded-xl shadow-lg border border-gray-200 overflow-hidden max-w-5xl mx-auto">
            {/* Header */}
            <div className="bg-gradient-to-r from-primary to-blue-600 p-4 flex items-center shadow-sm">
                <div className="bg-white/20 p-2 rounded-full mr-3 backdrop-blur-sm">
                    <ChatIcon className="text-white w-6 h-6" />
                </div>
                <div>
                    <h2 className="text-white font-bold text-lg flex items-center gap-2">
                        Asistente de Convivencia
                        <span className="bg-green-400 text-xs text-white px-2 py-0.5 rounded-full font-bold shadow-sm animate-pulse">Online</span>
                    </h2>
                    <p className="text-blue-100 text-xs">Potenciado por Gemini AI • Acceso a Base de Datos en Tiempo Real</p>
                </div>
            </div>

            {/* Chat Area */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-gray-50/50">
                {messages.map((msg, idx) => (
                    <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                        <div className={`
                            max-w-[80%] rounded-2xl p-4 shadow-sm relative
                            ${msg.role === 'user' 
                                ? 'bg-primary text-white rounded-br-none' 
                                : 'bg-white text-gray-800 border border-gray-100 rounded-bl-none'
                            }
                        `}>
                            {msg.role === 'model' && (
                                <div className="absolute -left-10 top-0 w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center border border-blue-200">
                                    <RobotIcon className="w-5 h-5 text-primary" />
                                </div>
                            )}
                            <div className="whitespace-pre-wrap leading-relaxed text-sm">
                                {msg.text}
                            </div>
                        </div>
                    </div>
                ))}
                
                {isLoading && (
                    <div className="flex justify-start">
                         <div className="bg-white text-gray-800 border border-gray-100 rounded-2xl rounded-bl-none p-4 shadow-sm flex items-center gap-2">
                            <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
                            <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce delay-75"></div>
                            <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce delay-150"></div>
                        </div>
                    </div>
                )}
                <div ref={messagesEndRef} />
            </div>

            {/* Input Area */}
            <div className="p-4 bg-white border-t border-gray-100">
                <form onSubmit={handleSend} className="relative">
                    <input
                        type="text"
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        placeholder="Escribe tu consulta aquí..."
                        disabled={isLoading}
                        className="w-full pl-4 pr-12 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-accent/50 focus:bg-white transition-all shadow-sm text-gray-800"
                    />
                    <button
                        type="submit"
                        disabled={!input.trim() || isLoading}
                        className="absolute right-2 top-2 p-1.5 bg-primary text-white rounded-lg hover:bg-accent disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-sm"
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
                            <path d="M3.478 2.405a.75.75 0 00-.926.94l2.432 7.905H13.5a.75.75 0 010 1.5H4.984l-2.432 7.905a.75.75 0 00.926.94 60.519 60.519 0 0018.445-8.986.75.75 0 000-1.218A60.517 60.517 0 003.478 2.405z" />
                        </svg>
                    </button>
                </form>
                <div className="text-center mt-2">
                    <p className="text-[10px] text-gray-400">La IA puede cometer errores. Verifica la información importante.</p>
                </div>
            </div>
        </div>
    );
};

export default Chatbot;
