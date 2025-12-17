
import React, { useState, useMemo, useRef } from 'react';
import { useIncidents } from '../hooks/useIncidents';
import { useNotification } from '../hooks/useNotification';
import { IncidentCategory, ActionTaken, Page, Incident } from '../types';
import UsersIcon from './icons/UsersIcon';
import DocumentTextIcon from './icons/DocumentTextIcon';
import RobotIcon from './icons/RobotIcon';
import SparklesIcon from './icons/SparklesIcon';

interface ImportDataProps {
    setActivePage: (page: Page) => void;
}

const ImportData: React.FC<ImportDataProps> = ({ setActivePage }) => {
  const { addStudents, addTeachers, addIncidents, students, teachers, incidents } = useIncidents();
  const { addNotification } = useNotification();
  const [activeTab, setActiveTab] = useState<'manual' | 'csv' | 'simulation'>('manual');
  
  // Global category selection for both Manual and CSV
  const [importCategory, setImportCategory] = useState<'student' | 'teacher'>('student');

  // Manual Entry State
  const [grade, setGrade] = useState('');
  const [classroom, setClassroom] = useState('');
  const [rawNames, setRawNames] = useState('');

  // CSV Import State
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [previewData, setPreviewData] = useState<{ students: any[], teachers: any[] } | null>(null);
  const [isProcessingFile, setIsProcessingFile] = useState(false);
  
  // Helper to get unique grades/classrooms for autocomplete
  const existingGrades = useMemo(() => {
      const fromIncidents = incidents.map(i => i.grade).filter(Boolean);
      const fromStudents = students.map(s => s.grade).filter(Boolean);
      return [...new Set([...fromIncidents, ...fromStudents])].sort();
  }, [incidents, students]);

  const existingClassrooms = useMemo(() => {
      const fromIncidents = incidents.map(i => i.classroom).filter(Boolean);
      const fromStudents = students.map(s => s.classroom).filter(Boolean);
      return [...new Set([...fromIncidents, ...fromStudents])].sort();
  }, [incidents, students]);

  const handleManualImport = () => {
      if (!rawNames.trim()) {
          addNotification('Por favor ingrese la lista de nombres', 'error');
          return;
      }

      const names = rawNames.split('\n')
        .map(name => name.trim())
        .filter(name => name.length > 0);

      if (names.length === 0) {
        addNotification('No se encontraron nombres válidos', 'error');
        return;
      }

      if (importCategory === 'student') {
        if (!grade.trim() || !classroom.trim()) {
            addNotification('Por favor ingrese Grado y Salón', 'error');
            return;
        }

        const newStudents = names.filter(name => {
            const exists = students.some(s => 
                s.name.toLowerCase() === name.toLowerCase() && 
                s.grade === grade && 
                s.classroom === classroom
            );
            return !exists;
        }).map(name => ({
            name,
            grade: grade.trim(),
            classroom: classroom.trim()
        }));

        if (newStudents.length === 0) {
            addNotification('Todos los estudiantes de esta lista ya existen en este salón.', 'info');
            return;
        }

        addStudents(newStudents);
        addNotification(`Se han cargado ${newStudents.length} estudiantes exitosamente.`, 'success');

      } else {
          // Teacher Import
          const newTeachers = names.filter(name => {
             const exists = teachers.some(t => t.name.toLowerCase() === name.toLowerCase());
             return !exists;
          }).map(name => ({
              name
          }));

          if (newTeachers.length === 0) {
              addNotification('Todos los docentes de esta lista ya existen.', 'info');
              return;
          }

          addTeachers(newTeachers);
          addNotification(`Se han cargado ${newTeachers.length} docentes exitosamente.`, 'success');
      }

      setRawNames('');
  };

  const parseCSVLine = (line: string, delimiter: string) => {
    const values = [];
    let current = '';
    let inQuotes = false;
    
    for(let i = 0; i < line.length; i++) {
        const char = line[i];
        
        if(char === '"') {
            inQuotes = !inQuotes;
        }
        else if(char === delimiter && !inQuotes) {
             // Clean quotes from the value if present
            let val = current.trim();
            if (val.startsWith('"') && val.endsWith('"') && val.length > 1) {
                val = val.slice(1, -1).replace(/""/g, '"'); // Handle escaped quotes
            }
            values.push(val);
            current = '';
        }
        else {
            current += char;
        }
    }
    
    // Push last value
    let val = current.trim();
    if (val.startsWith('"') && val.endsWith('"') && val.length > 1) {
        val = val.slice(1, -1).replace(/""/g, '"');
    }
    values.push(val);
    
    return values;
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsProcessingFile(true);
    setPreviewData(null);

    const reader = new FileReader();
    reader.onload = (event) => {
        try {
            const text = event.target?.result as string;
            // Normalize line endings to just \n
            const normalizedText = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
            const lines = normalizedText.split('\n');
            
            // Detect delimiter (comma or semicolon)
            const firstLine = lines.find(l => l.trim().length > 0) || '';
            const delimiter = firstLine.includes(';') ? ';' : ',';
            
            // Skip header if present
            const headerKeywords = ['nombre', 'name', 'estudiante', 'student', 'docente', 'teacher', 'grado', 'salón', 'salon'];
            const firstLineLower = lines[0]?.toLowerCase() || '';
            const startIndex = headerKeywords.some(k => firstLineLower.includes(k)) ? 1 : 0;
            
            const newStudents: any[] = [];
            const newTeachers: any[] = [];

            for (let i = startIndex; i < lines.length; i++) {
                const line = lines[i].trim();
                if (!line) continue;

                const cols = parseCSVLine(line, delimiter);
                // cols[0] is always Name
                const name = cols[0];
                
                if (!name) continue;

                if (importCategory === 'teacher') {
                    // Teacher Mode: Expects [Name]
                    if (!teachers.some(t => t.name.toLowerCase() === name.toLowerCase())) {
                        newTeachers.push({ name });
                    }
                } else {
                    // Student Mode: Expects [Name, Grade, Classroom]
                    const gradeVal = cols[1] || '';
                    const classroomVal = cols[2] || '';

                    if (gradeVal && classroomVal) {
                        if (!students.some(s => s.name.toLowerCase() === name.toLowerCase() && s.grade === gradeVal && s.classroom === classroomVal)) {
                            newStudents.push({ name, grade: gradeVal, classroom: classroomVal });
                        }
                    }
                }
            }

            setPreviewData({ students: newStudents, teachers: newTeachers });
            
            const count = importCategory === 'student' ? newStudents.length : newTeachers.length;

            if (count === 0) {
                addNotification("No se encontraron datos nuevos o válidos en el archivo.", "warning");
            } else {
                addNotification(`Archivo analizado. ${count} registros encontrados.`, "info");
            }
        } catch (err) {
            console.error(err);
            addNotification("Error al procesar el archivo CSV.", "error");
        } finally {
            setIsProcessingFile(false);
        }
    };

    reader.onerror = () => {
        addNotification("Error al leer el archivo.", "error");
        setIsProcessingFile(false);
    };

    reader.readAsText(file);
  };

  const confirmCSVImport = () => {
      if (!previewData) return;
      
      if (importCategory === 'student' && previewData.students.length > 0) {
          addStudents(previewData.students);
          addNotification(`Importación completada: ${previewData.students.length} estudiantes.`, 'success');
      } else if (importCategory === 'teacher' && previewData.teachers.length > 0) {
          addTeachers(previewData.teachers);
          addNotification(`Importación completada: ${previewData.teachers.length} docentes.`, 'success');
      } else {
          addNotification("No hay datos para importar.", "info");
      }

      setPreviewData(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
  };

  // --- SIMULATION DATA GENERATOR ---
  const handleGenerateSimulation = () => {
      // 1. Teachers (5 total)
      const simTeachers = [
          { name: "Prof. Alejandro Martínez" },
          { name: "Mtra. Lucía Fernández" },
          { name: "Prof. Roberto Gómez" },
          { name: "Mtra. Elena Torres" },
          { name: "Coord. Patricia Vega" }
      ];
      addTeachers(simTeachers);

      // 2. Students (20 total)
      const simStudents = [
          { name: "Juan Pérez", grade: "5to", classroom: "A" },
          { name: "María Rodríguez", grade: "5to", classroom: "A" },
          { name: "Carlos López", grade: "5to", classroom: "B" },
          { name: "Ana García", grade: "4to", classroom: "A" },
          { name: "Pedro Sánchez", grade: "4to", classroom: "A" },
          { name: "Sofía Ramírez", grade: "3ro", classroom: "C" },
          { name: "Luis Hernández", grade: "6to", classroom: "A" },
          { name: "Valentina Díaz", grade: "1ro", classroom: "A" },
          { name: "Diego Torres", grade: "2do", classroom: "B" },
          { name: "Camila Flores", grade: "3ro", classroom: "A" },
          { name: "Mateo Ruiz", grade: "5to", classroom: "A" },
          { name: "Isabella Morales", grade: "4to", classroom: "B" },
          { name: "Gabriel Castro", grade: "6to", classroom: "B" },
          { name: "Victoria Ortiz", grade: "2do", classroom: "A" },
          { name: "Daniel Gutiérrez", grade: "1ro", classroom: "B" },
          { name: "Natalia Chávez", grade: "3ro", classroom: "B" },
          { name: "Emiliano Ramos", grade: "5to", classroom: "B" },
          { name: "Ximena Reyes", grade: "4to", classroom: "A" },
          { name: "Samuel Méndez", grade: "6to", classroom: "A" },
          { name: "Fernanda Cruz", grade: "2do", classroom: "B" }
      ];
      addStudents(simStudents);

      // 3. Incidents (Generate 40 random incidents)
      const categoriesPos = [
          { cat: IncidentCategory.LEADERSHIP, desc: "Organizó a sus compañeros para limpiar el aula sin que se lo pidieran." },
          { cat: IncidentCategory.PARTICIPATION, desc: "Respondió correctamente a todas las preguntas difíciles de la lección." },
          { cat: IncidentCategory.COLLABORATION, desc: "Ayudó a un compañero nuevo a encontrar su casillero." },
          { cat: IncidentCategory.EXEMPLARY_COMPLIANCE, desc: "Entregó todas sus tareas de la semana antes de tiempo." },
          { cat: IncidentCategory.INTEGRITY, desc: "Encontró dinero en el patio y lo devolvió a dirección." }
      ];

      const categoriesNeg = [
          { cat: IncidentCategory.CLASS_INTERRUPTION, desc: "Hablaba constantemente durante la explicación interrumpiendo la clase.", action: ActionTaken.VERBAL_WARNING },
          { cat: IncidentCategory.HOMEWORK_MISSING, desc: "No trajo la tarea de matemáticas por segunda vez consecutiva.", action: ActionTaken.PARENT_CONTACT },
          { cat: IncidentCategory.TARDINESS, desc: "Llegó 15 minutos tarde después del recreo.", action: ActionTaken.VERBAL_WARNING },
          { cat: IncidentCategory.NO_SUPPLIES, desc: "Vino sin mochila ni cuadernos.", action: ActionTaken.VERBAL_WARNING },
          { cat: IncidentCategory.DEVICE_MISUSE, desc: "Usando el celular para jugar durante el examen.", action: ActionTaken.TEMPORARY_REMOVAL },
          { cat: IncidentCategory.AGGRESSION, desc: "Empujó a un compañero durante un partido de fútbol.", action: ActionTaken.DETENTION } // High risk
      ];

      // Helper to get random date in last 30 days
      const getRandomDate = () => {
          const date = new Date();
          date.setDate(date.getDate() - Math.floor(Math.random() * 30));
          return date.toISOString().split('T')[0];
      };

      const incidentsBatch: Omit<Incident, 'id'>[] = [];
      
      // Generate incidents
      for (let i = 0; i < 40; i++) {
          const student = simStudents[Math.floor(Math.random() * simStudents.length)];
          const teacher = simTeachers[Math.floor(Math.random() * simTeachers.length)];
          const isPositive = Math.random() > 0.4; // 60% positive for rewards demo
          
          let incidentData;
          if (isPositive) {
              const type = categoriesPos[Math.floor(Math.random() * categoriesPos.length)];
              incidentData = {
                  studentName: student.name,
                  grade: student.grade,
                  classroom: student.classroom,
                  date: getRandomDate(),
                  category: type.cat,
                  location: "Salón de Clases",
                  description: type.desc,
                  teacherObservations: "¡Buen trabajo!",
                  actionTaken: ActionTaken.RECOGNITION,
                  reportedBy: teacher.name,
                  images: []
              };
          } else {
              const type = categoriesNeg[Math.floor(Math.random() * categoriesNeg.length)];
              incidentData = {
                  studentName: student.name,
                  grade: student.grade,
                  classroom: student.classroom,
                  date: getRandomDate(),
                  category: type.cat,
                  location: Math.random() > 0.5 ? "Salón de Clases" : "Patio",
                  description: type.desc,
                  teacherObservations: "Se requiere seguimiento.",
                  actionTaken: type.action || ActionTaken.VERBAL_WARNING,
                  reportedBy: teacher.name,
                  images: []
              };
          }
          
          incidentsBatch.push(incidentData);
      }
      
      addIncidents(incidentsBatch);

      addNotification(`Simulación generada: 20 Estudiantes, 5 Docentes y 40 Incidencias.`, 'success');
      
      // Redirect to dashboard to see results
      setTimeout(() => {
          setActivePage('dashboard');
      }, 1500);
  };

  return (
    <div className="max-w-4xl mx-auto bg-white p-8 rounded-lg shadow-md">
      <div className="flex items-center mb-4 text-primary">
        <UsersIcon className="h-8 w-8 mr-3" />
        <h2 className="text-2xl font-bold text-gray-800">Cargar Listas de Datos</h2>
      </div>

      {/* Type Selector (Only relevant for manual/csv) */}
      {activeTab !== 'simulation' && (
        <div className="mb-6 p-4 bg-gray-50 rounded-lg border border-gray-200">
            <label className="block text-sm font-bold text-gray-700 mb-3">¿Qué tipo de datos desea cargar?</label>
            <div className="flex space-x-6">
                <label className="inline-flex items-center cursor-pointer">
                    <input 
                        type="radio" 
                        className="form-radio h-5 w-5 text-primary focus:ring-accent" 
                        name="importCategory" 
                        value="student" 
                        checked={importCategory === 'student'}
                        onChange={() => { setImportCategory('student'); setPreviewData(null); }}
                    />
                    <span className="ml-2 text-lg text-gray-700 font-medium">Estudiantes</span>
                </label>
                <label className="inline-flex items-center cursor-pointer">
                    <input 
                        type="radio" 
                        className="form-radio h-5 w-5 text-primary focus:ring-accent" 
                        name="importCategory" 
                        value="teacher" 
                        checked={importCategory === 'teacher'}
                        onChange={() => { setImportCategory('teacher'); setPreviewData(null); }}
                    />
                    <span className="ml-2 text-lg text-gray-700 font-medium">Docentes</span>
                </label>
            </div>
        </div>
      )}

      {/* Tabs */}
      <div className="flex border-b border-gray-200 mb-6 overflow-x-auto">
        <button
            className={`py-2 px-4 font-medium text-sm focus:outline-none transition-colors whitespace-nowrap ${activeTab === 'manual' ? 'border-b-2 border-primary text-primary' : 'text-gray-500 hover:text-gray-700'}`}
            onClick={() => setActiveTab('manual')}
        >
            Entrada Manual
        </button>
        <button
            className={`py-2 px-4 font-medium text-sm focus:outline-none transition-colors whitespace-nowrap ${activeTab === 'csv' ? 'border-b-2 border-primary text-primary' : 'text-gray-500 hover:text-gray-700'}`}
            onClick={() => { setActiveTab('csv'); setPreviewData(null); }}
        >
            Importar CSV
        </button>
         <button
            className={`py-2 px-4 font-medium text-sm focus:outline-none transition-colors whitespace-nowrap flex items-center gap-2 ${activeTab === 'simulation' ? 'border-b-2 border-purple-500 text-purple-600' : 'text-gray-500 hover:text-purple-600'}`}
            onClick={() => { setActiveTab('simulation'); }}
        >
            <SparklesIcon className="w-4 h-4" />
            Simulación (Demo)
        </button>
      </div>

      {activeTab === 'manual' && (
        <div className="fade-in">
            <p className="text-gray-600 mb-4 bg-blue-50 p-4 rounded border border-blue-100 text-sm">
                Pegue la lista de nombres (uno por línea) desde Excel o Word.
            </p>
            
            {importCategory === 'student' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Grado</label>
                        <input
                            type="text"
                            list="grade-options-manual"
                            placeholder="Ej. 5to, 10mo"
                            value={grade}
                            onChange={(e) => setGrade(e.target.value)}
                            className="mt-1 block w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-accent focus:border-accent"
                        />
                        <datalist id="grade-options-manual">
                            {existingGrades.map(g => <option key={g} value={g} />)}
                        </datalist>
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Salón / Sección</label>
                        <input
                            type="text"
                            list="classroom-options-manual"
                            placeholder="Ej. A, B, 101"
                            value={classroom}
                            onChange={(e) => setClassroom(e.target.value)}
                            className="mt-1 block w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-accent focus:border-accent"
                        />
                        <datalist id="classroom-options-manual">
                            {existingClassrooms.map(c => <option key={c} value={c} />)}
                        </datalist>
                    </div>
                </div>
            )}

            <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                    Lista de Nombres ({importCategory === 'student' ? 'Estudiantes' : 'Docentes'}) - Uno por línea
                </label>
                <textarea
                    value={rawNames}
                    onChange={(e) => setRawNames(e.target.value)}
                    rows={10}
                    placeholder={`Juan Pérez\nMaría González\nCarlos Rodríguez`}
                    className="mt-1 block w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-accent focus:border-accent font-mono text-sm"
                />
            </div>

            <div className="flex justify-end">
                <button
                    onClick={handleManualImport}
                    className="inline-flex items-center px-6 py-3 border border-transparent text-base font-medium rounded-md shadow-sm text-white bg-primary hover:bg-accent focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-accent transition-colors"
                >
                    Cargar Lista {importCategory === 'student' ? 'de Estudiantes' : 'de Docentes'}
                </button>
            </div>
        </div>
      )}

      {activeTab === 'csv' && (
          <div className="fade-in">
            <div className="text-gray-600 mb-6 bg-green-50 p-4 rounded border border-green-100 text-sm">
                <p className="font-semibold mb-2">Instrucciones para el archivo CSV:</p>
                {importCategory === 'student' ? (
                    <>
                        <p>Para <strong>Estudiantes</strong>, el archivo debe tener las siguientes columnas:</p>
                        <code className="block bg-white p-2 mt-2 border rounded text-gray-800">Columna 1: Nombre Completo, Columna 2: Grado, Columna 3: Salón</code>
                    </>
                ) : (
                    <>
                        <p>Para <strong>Docentes</strong>, el archivo debe tener una sola columna:</p>
                        <code className="block bg-white p-2 mt-2 border rounded text-gray-800">Columna 1: Nombre Completo</code>
                    </>
                )}
                <p className="mt-2 italic">Acepta separadores de coma (,) o punto y coma (;)</p>
            </div>

            <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-2">Seleccionar Archivo CSV ({importCategory === 'student' ? 'Estudiantes' : 'Docentes'})</label>
                <div className="flex items-center justify-center w-full">
                    {isProcessingFile ? (
                        <div className="flex flex-col items-center justify-center w-full h-32 border-2 border-gray-300 border-dashed rounded-lg bg-gray-50">
                             <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mb-2"></div>
                             <p className="text-sm text-gray-600 font-medium">Procesando archivo, por favor espere...</p>
                        </div>
                    ) : (
                        <label htmlFor="dropzone-file" className="flex flex-col items-center justify-center w-full h-32 border-2 border-gray-300 border-dashed rounded-lg cursor-pointer bg-gray-50 hover:bg-gray-100 transition-colors group">
                            <div className="flex flex-col items-center justify-center pt-5 pb-6">
                                <DocumentTextIcon className="w-8 h-8 mb-2 text-gray-400 group-hover:text-primary transition-colors" />
                                <p className="mb-2 text-sm text-gray-500"><span className="font-semibold">Haga clic para subir</span> o arrastre y suelte</p>
                                <p className="text-xs text-gray-500">CSV (Separado por comas o punto y coma)</p>
                            </div>
                            <input id="dropzone-file" ref={fileInputRef} type="file" accept=".csv" className="hidden" onChange={handleFileUpload} />
                        </label>
                    )}
                </div>
            </div>

            {previewData && (
                <div className="mb-6 border rounded-md overflow-hidden shadow-sm animate-in fade-in slide-in-from-bottom-4 duration-500">
                    <div className="bg-gray-100 px-4 py-2 border-b font-semibold text-gray-700 flex justify-between items-center">
                        <span>Vista Previa: {importCategory === 'student' ? 'Estudiantes' : 'Docentes'} Nuevos</span>
                        <button onClick={() => setPreviewData(null)} className="text-red-500 text-xs hover:underline">Cancelar</button>
                    </div>
                    <div className="p-4 bg-white space-y-4">
                         {importCategory === 'student' && (
                            <div>
                                <h4 className="font-medium text-primary mb-2">Estudiantes Detectados ({previewData.students.length})</h4>
                                {previewData.students.length > 0 ? (
                                    <ul className="text-sm text-gray-600 max-h-48 overflow-y-auto border p-2 rounded bg-gray-50">
                                        {previewData.students.map((s, i) => (
                                            <li key={i} className="py-1 border-b last:border-0 border-gray-200">{s.name} <span className="text-gray-400 text-xs">({s.grade} - {s.classroom})</span></li>
                                        ))}
                                    </ul>
                                ) : <p className="text-sm text-gray-400 italic">Ningún estudiante nuevo encontrado.</p>}
                            </div>
                         )}
                         
                         {importCategory === 'teacher' && (
                            <div>
                                <h4 className="font-medium text-secondary mb-2">Docentes Detectados ({previewData.teachers.length})</h4>
                                 {previewData.teachers.length > 0 ? (
                                    <ul className="text-sm text-gray-600 max-h-48 overflow-y-auto border p-2 rounded bg-gray-50">
                                        {previewData.teachers.map((t, i) => (
                                            <li key={i} className="py-1 border-b last:border-0 border-gray-200">{t.name}</li>
                                        ))}
                                    </ul>
                                ) : <p className="text-sm text-gray-400 italic">Ningún docente nuevo encontrado.</p>}
                            </div>
                         )}
                    </div>
                    <div className="p-4 bg-gray-50 border-t flex justify-end">
                         <button
                            onClick={confirmCSVImport}
                            disabled={(importCategory === 'student' && previewData.students.length === 0) || (importCategory === 'teacher' && previewData.teachers.length === 0)}
                            className="inline-flex items-center px-6 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-green-600 hover:bg-green-700 focus:outline-none disabled:bg-gray-400 transition-colors"
                        >
                            Confirmar Importación
                        </button>
                    </div>
                </div>
            )}
          </div>
      )}

      {activeTab === 'simulation' && (
          <div className="fade-in">
              <div className="bg-gradient-to-r from-purple-500 to-indigo-600 rounded-xl p-8 text-white text-center shadow-lg relative overflow-hidden">
                  <div className="relative z-10">
                      <RobotIcon className="w-16 h-16 mx-auto mb-4 text-white/90" />
                      <h3 className="text-2xl font-bold mb-2">Generar Datos de Prueba</h3>
                      <p className="mb-6 text-purple-100 max-w-md mx-auto">
                          Esta acción poblará la base de datos con 20 estudiantes ficticios, 5 docentes y 40 incidencias (positivas y negativas) distribuidas en el último mes para probar el Dashboard y el Sistema de Recompensas.
                      </p>
                      <button
                        onClick={handleGenerateSimulation}
                        className="bg-white text-purple-600 hover:bg-purple-50 font-bold py-3 px-8 rounded-full shadow-lg transition-transform transform hover:scale-105 flex items-center gap-2 mx-auto"
                      >
                          <SparklesIcon className="w-5 h-5" />
                          Generar Simulación Completa
                      </button>
                  </div>
                  {/* Decorative circles */}
                  <div className="absolute top-0 left-0 w-32 h-32 bg-white/10 rounded-full -ml-16 -mt-16 blur-2xl"></div>
                  <div className="absolute bottom-0 right-0 w-40 h-40 bg-purple-900/20 rounded-full -mr-10 -mb-10 blur-xl"></div>
              </div>
              <div className="mt-6 text-center text-sm text-gray-500">
                  <p>Nota: Esto no borrará los datos existentes, solo agregará nuevos registros.</p>
              </div>
          </div>
      )}
    </div>
  );
};

export default ImportData;
