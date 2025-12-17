
import { GoogleGenAI, Type } from "@google/genai";
import { Incident, GeminiAnalysis, GeminiProgressAnalysis, IncidentCategory, ActionTaken } from '../types';

// FIX: Aligned with Gemini API guidelines. The API key is passed as a named parameter and is assumed to be set.
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const analyzeStudentBehavior = async (studentName: string, incidents: Incident[]): Promise<GeminiAnalysis> => {
    // FIX: Removed API key check as per Gemini API guidelines, which state to assume it's always available.

    // Get context about grade/classroom from the most recent incident
    const latestIncident = incidents.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())[0];
    const contextInfo = latestIncident ? ` (Grado: ${latestIncident.grade || 'N/A'}, Salón: ${latestIncident.classroom || 'N/A'})` : '';

    const incidentDetails = incidents.map(inc => 
        `- Fecha: ${new Date(inc.date).toLocaleDateString()}, Grado: ${inc.grade || '-'}, Salón: ${inc.classroom || '-'}, Lugar: ${inc.location || 'No esp.'}, Categoría: ${inc.category}, Descripción: ${inc.description}, Acción: ${inc.actionTaken}`
    ).join('\n');

    const prompt = `
Eres un psicólogo educativo y consejero escolar con experiencia. A continuación se presenta una lista de incidentes de conducta para el estudiante "${studentName}"${contextInfo}.

Incidentes:
${incidentDetails}

Basado en estos datos, proporciona un análisis conciso en formato JSON. El JSON debe tener dos claves: "summary" (un resumen objetivo de los patrones de comportamiento observados, de 2-3 frases) y "suggestions" (una lista de 2 a 3 estrategias de intervención positivas y constructivas para que el personal docente las aplique). Ten en cuenta la edad aproximada basada en el grado escolar si está disponible para dar consejos adecuados al desarrollo.
    `;

    try {
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: prompt,
            config: {
                responseMimeType: "application/json",
                responseSchema: {
                    type: Type.OBJECT,
                    properties: {
                        summary: {
                            type: Type.STRING,
                            description: "Resumen de los patrones de comportamiento del estudiante."
                        },
                        suggestions: {
                            type: Type.ARRAY,
                            items: {
                                type: Type.STRING
                            },
                            description: "Lista de sugerencias de intervención."
                        }
                    },
                    required: ["summary", "suggestions"]
                }
            }
        });

        const jsonText = response.text.trim();
        const analysisResult: GeminiAnalysis = JSON.parse(jsonText);
        return analysisResult;
    } catch (error) {
        console.error("Error calling Gemini API:", error);
        throw new Error("No se pudo generar el análisis. Por favor, inténtelo de nuevo.");
    }
};

export const generateDailyReportForTutor = async (tutorName: string, incidents: Incident[]): Promise<string> => {
    const incidentDetails = incidents.map(inc => 
        `- Estudiante: ${inc.studentName} (${inc.grade || '-'} / ${inc.classroom || '-'}), Lugar: ${inc.location || 'No esp.'}, Categoría: ${inc.category}, Descripción: "${inc.description}", Acción Tomada: ${inc.actionTaken}`
    ).join('\n');

    const prompt = `
Eres un coordinador académico. Tu tarea es redactar un reporte diario formal y conciso para el tutor/docente "${tutorName}".
El reporte debe resumir las incidencias ocurridas durante el día. Sé objetivo y claro.

Fecha del Reporte: ${new Date(incidents[0].date).toLocaleDateString('es-ES', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
Tutor: ${tutorName}

Resumen de Incidencias:
${incidentDetails}

Basado en esta información, redacta un párrafo de resumen para el reporte del día.
    `;

    try {
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: prompt,
        });
        return response.text.trim();
    } catch (error) {
        console.error(`Error generating report for ${tutorName}:`, error);
        throw new Error(`No se pudo generar el reporte para ${tutorName}.`);
    }
};

export const generateOverallDailySummary = async (incidents: Incident[]): Promise<string> => {
    if (incidents.length === 0) return "No se registraron incidencias hoy.";

    const incidentSummary = incidents.map(inc => 
        `- ${inc.studentName} [${inc.grade || '?'} / ${inc.classroom || '?'} @ ${inc.location || '?'}] (${inc.category}) reportado por ${inc.reportedBy}.`
    ).join('\n');

    const prompt = `
Eres el director de una escuela. A continuación se presenta una lista de todas las incidencias reportadas hoy, ${new Date(incidents[0].date).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' })}.

Incidencias del día:
${incidentSummary}

Basado en estos datos, redacta un resumen general de 2 a 3 frases para el cierre del día. Menciona el número total de incidencias y la categoría más frecuente si es relevante. El objetivo es tener una visión rápida de la jornada para el equipo directivo.
    `;

    try {
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: prompt,
        });
        return response.text.trim();
    } catch (error) {
        console.error(`Error generating overall daily summary:`, error);
        throw new Error('No se pudo generar el resumen general del día.');
    }
};


export const generateMonthlyStudentReport = async (studentName: string, incidents: Incident[], monthName: string, year: number): Promise<string> => {
    // Get context about grade/classroom
    const latestIncident = incidents.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())[0];
    const contextInfo = latestIncident ? ` (Grado: ${latestIncident.grade || 'N/A'}, Salón: ${latestIncident.classroom || 'N/A'})` : '';

    const incidentDetails = incidents.map(inc => 
        `- El ${new Date(inc.date).toLocaleDateString()} en ${inc.location || '?'}: [${inc.category}] ${inc.description} (Acción: ${inc.actionTaken})`
    ).join('\n');

    const prompt = `
Como consejero escolar, analiza el comportamiento del estudiante "${studentName}"${contextInfo} durante ${monthName} de ${year}.
A continuación se listan sus incidentes:
${incidentDetails}

Redacta un resumen breve (2-4 frases) que identifique patrones de comportamiento, áreas de preocupación o mejora, y la frecuencia de las incidencias. El tono debe ser objetivo y constructivo, para ser compartido con el equipo docente. Considera el nivel escolar (grado) para el contexto.
    `;
    try {
        const response = await ai.models.generateContent({ model: "gemini-2.5-flash", contents: prompt });
        return response.text.trim();
    } catch (error) {
        console.error(`Error generating monthly report for student ${studentName}:`, error);
        throw new Error(`No se pudo generar el reporte para ${studentName}.`);
    }
};

export const generateMonthlyTeacherReport = async (teacherName: string, incidents: Incident[], monthName: string, year: number): Promise<string> => {
    const incidentDetails = incidents.map(inc => 
        `- El ${new Date(inc.date).toLocaleDateString()} a ${inc.studentName} (${inc.grade || '?'}/${inc.classroom || '?'}) en ${inc.location || '?'}: [${inc.category}]`
    ).join('\n');

    const prompt = `
Como coordinador académico, analiza los reportes de incidencias realizados por el docente "${teacherName}" durante ${monthName} de ${year}.
A continuación se listan los incidentes que reportó:
${incidentDetails}

Redacta un resumen breve (2-4 frases) que identifique los tipos de conducta más comunes que este docente reporta y si existe algún patrón en los estudiantes o situaciones involucradas (por ejemplo, si ocurren más en cierto grado, salón o lugar específico). El objetivo es entender mejor la dinámica de su aula.
    `;
    try {
        const response = await ai.models.generateContent({ model: "gemini-2.5-flash", contents: prompt });
        return response.text.trim();
    } catch (error) {
        console.error(`Error generating monthly report for teacher ${teacherName}:`, error);
        throw new Error(`No se pudo generar el reporte para ${teacherName}.`);
    }
};

export const generateStudentProgressReport = async (studentName: string, incidents: Incident[]): Promise<GeminiProgressAnalysis> => {
    if (incidents.length < 2) {
        return {
            summary: "No hay suficientes datos para analizar el progreso. Se necesita un mínimo de 2 incidentes.",
            trend: 'Neutra',
            keyObservations: ["Se requieren más datos para una evaluación significativa."],
            nextSteps: []
        };
    }
    
    // Sort incidents by date to analyze trends
    const sortedIncidents = incidents.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

    // Get context
    const latestIncident = sortedIncidents[sortedIncidents.length - 1]; // Last one because sorted by date ascending
    const contextInfo = latestIncident ? ` (Grado actual: ${latestIncident.grade || 'N/A'}, Salón: ${latestIncident.classroom || 'N/A'})` : '';

    const incidentDetails = sortedIncidents.map(inc => 
        `- Fecha: ${new Date(inc.date).toLocaleDateString()}, Grado: ${inc.grade || '-'}, Lugar: ${inc.location || '-'}, Categoría: ${inc.category}, Descripción: ${inc.description}`
    ).join('\n');

    const prompt = `
Eres un psicólogo educativo y consejero escolar analizando el progreso conductual de un estudiante a lo largo del tiempo.
Estudiante: "${studentName}"${contextInfo}

Historial de Incidentes (en orden cronológico):
${incidentDetails}

Tu tarea es analizar la trayectoria del comportamiento de este estudiante. Compara los incidentes más recientes con los más antiguos para identificar una tendencia.
Proporciona tu análisis en formato JSON con las siguientes claves:
1. "summary": Un resumen de 2-3 frases sobre el progreso general del estudiante (si ha mejorado, empeorado o se ha mantenido igual).
2. "trend": Clasifica la tendencia como 'Positiva', 'Negativa' o 'Neutra'.
3. "keyObservations": Una lista de 2 a 3 observaciones clave y específicas. Por ejemplo, "La frecuencia de 'Interrupción en clase' ha disminuido en el último mes" o "Un nuevo patrón de 'Falta de respeto' ha surgido recientemente".
4. "nextSteps": Una lista de 2 a 3 próximos pasos accionables y constructivos para que el docente apoye al estudiante. Por ejemplo, "Agendar un breve check-in positivo al inicio de la clase" o "Establecer una pequeña meta semanal sobre comunicación respetuosa".

Sé objetivo y basa tu análisis estrictamente en los datos proporcionados.
    `;

    try {
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: prompt,
            config: {
                responseMimeType: "application/json",
                responseSchema: {
                    type: Type.OBJECT,
                    properties: {
                        summary: {
                            type: Type.STRING,
                            description: "Resumen del progreso conductual del estudiante."
                        },
                        trend: {
                            type: Type.STRING,
                            description: "La tendencia general: 'Positiva', 'Negativa' o 'Neutra'."
                        },
                        keyObservations: {
                            type: Type.ARRAY,
                            items: {
                                type: Type.STRING
                            },
                            description: "Lista de observaciones clave sobre el comportamiento."
                        },
                        nextSteps: {
                            type: Type.ARRAY,
                            items: {
                                type: Type.STRING
                            },
                            description: "Lista de próximos pasos accionables para el docente."
                        }
                    },
                    required: ["summary", "trend", "keyObservations", "nextSteps"]
                }
            }
        });

        const jsonText = response.text.trim();
        // The API returns a GeminiProgressAnalysis-like object, but the trend might not be strictly one of the enum values
        const parsedResult = JSON.parse(jsonText);
        
        // Ensure the trend value is one of the allowed literals
        const validTrends: GeminiProgressAnalysis['trend'][] = ['Positiva', 'Negativa', 'Neutra'];
        if (!validTrends.includes(parsedResult.trend)) {
            // Default to 'Neutra' if the value is unexpected
            parsedResult.trend = 'Neutra';
        }

        return parsedResult as GeminiProgressAnalysis;
    } catch (error) {
        console.error("Error calling Gemini API for progress report:", error);
        throw new Error("No se pudo generar el análisis de progreso. Por favor, inténtelo de nuevo.");
    }
};

export const chatWithSchoolAssistant = async (
    history: { role: 'user' | 'model'; parts: { text: string }[] }[],
    message: string,
    studentContext: string | null
): Promise<string> => {
    
    // Configurar instrucciones del sistema
    const systemInstruction = `
Eres un Asistente de Convivencia Escolar inteligente y empático.
Tu objetivo es ayudar a docentes y directivos a gestionar situaciones conductuales, sugerir estrategias pedagógicas y analizar riesgos.

REGLAS DE INTERACCIÓN:
1. Si se te proporciona "INFORMACIÓN DE CONTEXTO" sobre un estudiante, ÚSALA para dar una respuesta personalizada basada en su historial de riesgo y comportamiento previo.
2. Si el estudiante tiene un riesgo ALTO, sugiere intervención inmediata, contacto con padres o derivación a psicología.
3. Mantén un tono profesional, calmado y constructivo.
4. Tus respuestas deben ser breves (máximo 1 o 2 párrafos) a menos que se te pida un análisis detallado.
5. Prioriza siempre el bienestar del estudiante y la seguridad del entorno escolar.
    `;

    // Si hay contexto dinámico, lo inyectamos en el mensaje del usuario de forma oculta para el modelo
    // O lo agregamos como un turno de "sistema" previo (aunque la API de chat prefiere user/model alternados).
    // La estrategia más efectiva aquí es prepender el contexto al mensaje actual del usuario.
    
    let finalMessage = message;
    
    if (studentContext) {
        finalMessage = `[SISTEMA: INFORMACIÓN DE CONTEXTO OBTENIDA DE LA BASE DE DATOS]\n${studentContext}\n\n[PREGUNTA DEL USUARIO]: ${message}`;
    }

    try {
        const chat = ai.chats.create({
            model: "gemini-2.5-flash",
            config: {
                systemInstruction: systemInstruction,
            },
            history: history
        });

        const result = await chat.sendMessage({ message: finalMessage });
        return result.text;

    } catch (error) {
        console.error("Error en el chat con el asistente:", error);
        throw new Error("Lo siento, tuve problemas para procesar tu consulta. Intenta de nuevo.");
    }
};

export const extractIncidentFromImage = async (imageBase64: string): Promise<any> => {
    // Clean base64 header if present
    const base64Data = imageBase64.includes('base64,') ? imageBase64.split('base64,')[1] : imageBase64;

    const categories = Object.values(IncidentCategory).join('", "');
    const actions = Object.values(ActionTaken).join('", "');

    const prompt = `
        Analiza esta imagen de un reporte de incidencia escolar (puede ser manuscrito o impreso).
        Tu objetivo es extraer la información clave para digitalizarla.
        
        Extrae la información y devuélvela en formato JSON estricto con los siguientes campos:
        - studentName: nombre del estudiante detectado.
        - grade: grado escolar (ej 5to, 1ro, 3ero).
        - classroom: salón o sección (A, B, Roja, Azul).
        - date: fecha del incidente en formato ISO YYYY-MM-DD. Si no aparece el año, usa el actual.
        - category: Clasifica el hecho en una de estas categorías exactas: "${categories}". Si no encaja, usa "Incidencia No Clasificada".
        - description: Una descripción detallada de lo que ocurrió basada en el texto de la imagen.
        - location: Lugar donde ocurrió (Aula, Patio, Baño, etc).
        - reportedBy: Nombre del docente o persona que reporta.
        - actionTaken: La acción tomada, clasificada en: "${actions}".

        Si algún campo no es legible o no está presente, déjalo como cadena vacía "".
    `;

    try {
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: {
                parts: [
                    { inlineData: { mimeType: "image/jpeg", data: base64Data } },
                    { text: prompt }
                ]
            },
            config: {
                responseMimeType: "application/json",
                responseSchema: {
                    type: Type.OBJECT,
                    properties: {
                        studentName: { type: Type.STRING },
                        grade: { type: Type.STRING },
                        classroom: { type: Type.STRING },
                        date: { type: Type.STRING },
                        category: { type: Type.STRING },
                        description: { type: Type.STRING },
                        location: { type: Type.STRING },
                        reportedBy: { type: Type.STRING },
                        actionTaken: { type: Type.STRING }
                    },
                    required: ["studentName", "category", "description"]
                }
            }
        });

        return JSON.parse(response.text.trim());
    } catch (error) {
        console.error("Error extracting incident from image:", error);
        throw new Error("No se pudo leer la imagen. Asegúrate de que el texto sea legible.");
    }
};
