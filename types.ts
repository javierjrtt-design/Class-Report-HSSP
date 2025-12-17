
export enum IncidentCategory {
  CLASS_INTERRUPTION = "Interrupción de Clase",
  AGGRESSION = "Agresión",
  DEVICE_MISUSE = "Uso Indebido de Dispositivos",
  HOMEWORK_MISSING = "Tarea No Realizada",
  TARDINESS = "Tardanza/Llegada Tarde",
  NO_SUPPLIES = "No Trae Útiles",
  POSITIVE_BEHAVIOR = "Conductas positivas",
  PARTICIPATION = "Participación Activa",
  COLLABORATION = "Colaboración y Ayuda",
  LEADERSHIP = "Liderazgo Positivo",
  EXEMPLARY_COMPLIANCE = "Cumplimiento Ejemplar",
  RESILIENCE = "Superación / Resiliencia",
  INTEGRITY = "Integridad y Honestidad",
  INCLUSION = "Promoción de la Inclusión",
  UNCLASSIFIED = "Incidencia No Clasificada",
}

export const POSITIVE_CATEGORIES = [
    IncidentCategory.POSITIVE_BEHAVIOR,
    IncidentCategory.PARTICIPATION,
    IncidentCategory.COLLABORATION,
    IncidentCategory.LEADERSHIP,
    IncidentCategory.EXEMPLARY_COMPLIANCE,
    IncidentCategory.RESILIENCE,
    IncidentCategory.INTEGRITY,
    IncidentCategory.INCLUSION
];

export enum ActionTaken {
  VERBAL_WARNING = "Advertencia verbal",
  SEAT_CHANGE = "Cambio de asiento",
  TEMPORARY_REMOVAL = "Retiro temporal de clase",
  DETENTION = "Castigo/Detención",
  REFERRAL = "Remisión a Dirección/Normas",
  SUSPENSION = "Suspensión",
  PARENT_CONTACT = "Contacto con PP.FF",
  RECOGNITION = "Reconocimiento / Felicitación",
}

export interface Incident {
  id: string;
  studentName: string;
  grade: string;
  classroom: string;
  date: string; // ISO string format
  category: IncidentCategory;
  location?: string;
  description: string;
  actionTaken: ActionTaken;
  reportedBy: string; 
  images?: string[]; // Base64 strings
  teacherObservations?: string;
}

export interface Student {
  id: string;
  name: string;
  grade: string;
  classroom: string;
}

export interface Teacher {
  id: string;
  name: string;
}

export type Page = 'dashboard' | 'new-incident' | 'incident-log' | 'reports' | 'monthly-reports' | 'student-progress' | 'import-data' | 'chatbot' | 'rewards';
export type UserRole = 'director' | 'coordinator' | 'tutor';

export interface GeminiAnalysis {
    summary: string;
    suggestions: string[];
}

export interface GeminiProgressAnalysis {
    summary: string;
    trend: 'Positiva' | 'Negativa' | 'Neutra';
    keyObservations: string[];
    nextSteps: string[];
}