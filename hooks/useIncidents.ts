
import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { Incident, Student, Teacher, UserRole } from '../types';

interface IncidentsContextType {
  incidents: Incident[];
  students: Student[];
  teachers: Teacher[];
  addIncident: (incident: Omit<Incident, 'id'>) => void;
  addIncidents: (incidents: Omit<Incident, 'id'>[]) => void;
  deleteIncident: (id: string) => void;
  updateIncident: (incident: Incident) => void;
  addStudents: (newStudents: Omit<Student, 'id'>[]) => void;
  addTeachers: (newTeachers: Omit<Teacher, 'id'>[]) => void;
  updateStudentProfile: (originalName: string, newData: { name: string; grade: string; classroom: string }) => void;
  loading: boolean;
  initialStudentFilter: string | null;
  setInitialStudentFilter: (name: string | null) => void;
  searchTerm: string;
  setSearchTerm: (term: string) => void;
  userRole: UserRole;
  setUserRole: (role: UserRole) => void;
}

const IncidentsContext = createContext<IncidentsContextType | undefined>(undefined);

export const useIncidents = () => {
  const context = useContext(IncidentsContext);
  if (!context) {
    throw new Error('useIncidents must be used within an IncidentsProvider');
  }
  return context;
};

export const IncidentsProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [loading, setLoading] = useState(true);
  const [initialStudentFilter, setInitialStudentFilter] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [userRole, setUserRole] = useState<UserRole>('director');

  useEffect(() => {
    try {
      const storedIncidents = localStorage.getItem('incidents');
      if (storedIncidents) {
        setIncidents(JSON.parse(storedIncidents));
      }
      const storedStudents = localStorage.getItem('students');
      if (storedStudents) {
        setStudents(JSON.parse(storedStudents));
      }
      const storedTeachers = localStorage.getItem('teachers');
      if (storedTeachers) {
        setTeachers(JSON.parse(storedTeachers));
      }
    } catch (error) {
      console.error("Failed to load data from localStorage", error);
    } finally {
      setLoading(false);
    }
  }, []);

  const saveIncidents = (newIncidents: Incident[]) => {
    try {
      localStorage.setItem('incidents', JSON.stringify(newIncidents));
      setIncidents(newIncidents);
    } catch (error) {
      console.error("Failed to save incidents to localStorage", error);
    }
  };

  const saveStudents = (newStudents: Student[]) => {
    try {
      localStorage.setItem('students', JSON.stringify(newStudents));
      setStudents(newStudents);
    } catch (error) {
      console.error("Failed to save students to localStorage", error);
    }
  };

  const saveTeachers = (newTeachers: Teacher[]) => {
    try {
      localStorage.setItem('teachers', JSON.stringify(newTeachers));
      setTeachers(newTeachers);
    } catch (error) {
      console.error("Failed to save teachers to localStorage", error);
    }
  };

  const addIncident = (incident: Omit<Incident, 'id'>) => {
    const newIncident: Incident = {
      ...incident,
      id: new Date().toISOString() + Math.random().toString(),
    };
    const updatedIncidents = [...incidents, newIncident];
    saveIncidents(updatedIncidents);
  };

  const addIncidents = (newIncidentsData: Omit<Incident, 'id'>[]) => {
    const newIncidentsWithIds: Incident[] = newIncidentsData.map(inc => ({
      ...inc,
      id: new Date().toISOString() + Math.random().toString() + Math.random().toString(),
    }));
    const updatedIncidents = [...incidents, ...newIncidentsWithIds];
    saveIncidents(updatedIncidents);
  };

  const deleteIncident = (id: string) => {
    const updatedIncidents = incidents.filter(incident => incident.id !== id);
    saveIncidents(updatedIncidents);
  };

  const updateIncident = (updatedIncident: Incident) => {
    const updatedIncidents = incidents.map(incident => 
      incident.id === updatedIncident.id ? updatedIncident : incident
    );
    saveIncidents(updatedIncidents);
  };

  const addStudents = (newStudentsData: Omit<Student, 'id'>[]) => {
    const newStudentsWithIds: Student[] = newStudentsData.map(s => ({
        ...s,
        id: Math.random().toString(36).substring(2, 9)
    }));
    const updatedStudents = [...students, ...newStudentsWithIds];
    saveStudents(updatedStudents);
  };

  const addTeachers = (newTeachersData: Omit<Teacher, 'id'>[]) => {
    const newTeachersWithIds: Teacher[] = newTeachersData.map(t => ({
        ...t,
        id: Math.random().toString(36).substring(2, 9)
    }));
    const updatedTeachers = [...teachers, ...newTeachersWithIds];
    saveTeachers(updatedTeachers);
  };

  const updateStudentProfile = (originalName: string, newData: { name: string; grade: string; classroom: string }) => {
    // 1. Update Student List
    const updatedStudents = students.map(s => 
        s.name === originalName 
        ? { ...s, name: newData.name, grade: newData.grade, classroom: newData.classroom }
        : s
    );
    saveStudents(updatedStudents);

    // 2. Update Incidents (Cascade)
    const updatedIncidents = incidents.map(inc => 
        inc.studentName === originalName
        ? { ...inc, studentName: newData.name, grade: newData.grade, classroom: newData.classroom }
        : inc
    );
    saveIncidents(updatedIncidents);
  };

  const value = { 
      incidents, 
      students,
      teachers, 
      addIncident, 
      addIncidents,
      deleteIncident, 
      updateIncident, 
      addStudents, 
      addTeachers,
      updateStudentProfile,
      loading, 
      initialStudentFilter, 
      setInitialStudentFilter, 
      searchTerm, 
      setSearchTerm,
      userRole,
      setUserRole
  };

  return React.createElement(IncidentsContext.Provider, { value }, children);
};
