
import React, { useState, useMemo, useRef, useEffect } from 'react';
import { useIncidents } from '../hooks/useIncidents';
import { useNotification } from '../hooks/useNotification';
import { IncidentCategory, ActionTaken, POSITIVE_CATEGORIES } from '../types';
import { extractIncidentFromImage } from '../services/geminiService';
import CheckCircleIcon from './icons/CheckCircleIcon';
import WarningIcon from './icons/WarningIcon';
import PhotoIcon from './icons/PhotoIcon';
import CloseIcon from './icons/CloseIcon';
import HeartIcon from './icons/HeartIcon';
import ChevronLeftIcon from './icons/ChevronLeftIcon';
import CameraIcon from './icons/CameraIcon';

const NEW_STUDENT_VALUE = '__NEW_STUDENT__';
const NEW_TEACHER_VALUE = '__NEW_TEACHER__';

const PREDEFINED_LOCATIONS = [
  "Salón de clases",
  "Patio",
  "Baño",
  "Comedor",
  "Kiosko",
  "Auditorio",
  "Rampa",
  "Biblioteca",
  "Capilla",
  "Maker Space",
  "Cancha de fútbol",
  "Cancha techada"
];

interface FormFieldProps {
  label: string;
  error?: string;
  isValid?: boolean;
  children: React.ReactNode;
  required?: boolean;
}

const FormField: React.FC<FormFieldProps> = ({ label, error, isValid, children, required }) => (
  <div className="relative">
    <label className="block text-sm font-medium text-gray-700 mb-1 flex justify-between">
      <span>{label} {required && <span className="text-red-500">*</span>}</span>
      {isValid && <CheckCircleIcon className="h-4 w-4 text-green-500" />}
    </label>
    {children}
    {error && (
        <div className="flex items-center mt-1 text-red-500 text-xs animate-pulse">
            <WarningIcon className="h-3 w-3 mr-1" />
            <span>{error}</span>
        </div>
    )}
  </div>
);

const StepIndicator: React.FC<{ number: number; title: string; active: boolean; completed: boolean; colorClass: string }> = ({ number, title, active, completed, colorClass }) => (
    <div className={`flex items-center gap-2 ${active ? colorClass.replace('bg-', 'text-').replace('border-', 'text-') : completed ? 'text-green-600' : 'text-gray-400'}`}>
        <div className={`
            w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold border-2 transition-all duration-300
            ${active ? `${colorClass} text-white shadow-md scale-110` : completed ? 'border-green-600 bg-green-50 text-green-600' : 'border-gray-300 bg-gray-50'}
        `}>
            {completed ? <CheckCircleIcon className="h-5 w-5" /> : number}
        </div>
        <span className={`text-sm font-medium hidden md:block ${active ? 'font-bold' : ''}`}>{title}</span>
        <div className={`h-1 w-8 rounded mx-2 hidden md:block ${completed ? 'bg-green-200' : 'bg-gray-200'}`}></div>
    </div>
);

const IncidentForm: React.FC = () => {
  const { addIncident, incidents, students, teachers } = useIncidents();
  const { addNotification } = useNotification();
  
  // 0. Initial Selection State
  const [reportType, setReportType] = useState<'positive' | 'negative' | null>(null);

  // 1. Grade and Classroom (Now primary filters)
  const [grade, setGrade] = useState('');
  const [classroom, setClassroom] = useState('');

  // 2. Student selection (Dependent on 1)
  const [studentName, setStudentName] = useState('');
  const [newStudentName, setNewStudentName] = useState('');

  // 3. Other details
  const [reportedBy, setReportedBy] = useState('');
  const [newReportedBy, setNewReportedBy] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  
  // Initialize category based on type whenever type changes
  const [category, setCategory] = useState<IncidentCategory>(IncidentCategory.CLASS_INTERRUPTION);
  
  const [location, setLocation] = useState('');
  const [description, setDescription] = useState('');
  const [teacherObservations, setTeacherObservations] = useState('');
  const [actionTaken, setActionTaken] = useState<ActionTaken>(ActionTaken.VERBAL_WARNING);
  
  // Image State
  const [images, setImages] = useState<string[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  // Scanning State
  const [isScanning, setIsScanning] = useState(false);
  const scanInputRef = useRef<HTMLInputElement>(null);

  // Validation State
  const [touched, setTouched] = useState<Record<string, boolean>>({});

  // Reset category when report type changes
  useEffect(() => {
    if (reportType === 'positive') {
        setCategory(IncidentCategory.POSITIVE_BEHAVIOR);
        setActionTaken(ActionTaken.RECOGNITION); 
    } else if (reportType === 'negative') {
        setCategory(IncidentCategory.CLASS_INTERRUPTION);
        setActionTaken(ActionTaken.VERBAL_WARNING);
    }
  }, [reportType]);

  // --- MEMOIZED DATA FOR SUGGESTIONS ---

  const filteredCategories = useMemo(() => {
      if (reportType === 'positive') {
          return Object.values(IncidentCategory).filter(cat => POSITIVE_CATEGORIES.includes(cat));
      } else {
          // Negative reports show everything EXCEPT the specific positive categories
          return Object.values(IncidentCategory).filter(cat => !POSITIVE_CATEGORIES.includes(cat));
      }
  }, [reportType]);

  const uniqueGrades = useMemo(() => {
    const gradesFromIncidents = incidents.map(i => i.grade || '').filter(Boolean);
    const gradesFromRoster = students.map(s => s.grade || '').filter(Boolean);
    return [...new Set([...gradesFromIncidents, ...gradesFromRoster])].sort();
  }, [incidents, students]);

  const uniqueClassrooms = useMemo(() => {
    const incidentClassrooms = incidents
        .filter(i => !grade || i.grade === grade)
        .map(i => i.classroom || '')
        .filter(Boolean);
    
    const rosterClassrooms = students
        .filter(s => !grade || s.grade === grade)
        .map(s => s.classroom || '')
        .filter(Boolean);

    return [...new Set([...incidentClassrooms, ...rosterClassrooms])].sort();
  }, [incidents, students, grade]);

  const availableStudents = useMemo(() => {
    if (!grade || !classroom) return [];
    
    const incidentStudents = incidents
        .filter(i => i.grade === grade && i.classroom === classroom)
        .map(i => i.studentName);

    const rosterStudents = students
        .filter(s => s.grade === grade && s.classroom === classroom)
        .map(s => s.name);
    
    return [...new Set([...incidentStudents, ...rosterStudents])].sort();
  }, [incidents, students, grade, classroom]);

  const uniqueTeacherNames = useMemo(() => {
    const incidentTeachers = incidents.map(inc => inc.reportedBy);
    const rosterTeachers = teachers.map(t => t.name);
    return [...new Set([...incidentTeachers, ...rosterTeachers])].sort();
  }, [incidents, teachers]);

  // --- VALIDATION LOGIC ---
  const validate = () => {
    const errors: Record<string, string> = {};

    if (!grade.trim()) errors.grade = "Requerido";
    if (!classroom.trim()) errors.classroom = "Requerido";

    if (!studentName) errors.studentName = "Requerido";
    if (studentName === NEW_STUDENT_VALUE && !newStudentName.trim()) {
        errors.newStudentName = "Nombre requerido";
    }

    if (!date) errors.date = "Fecha requerida";
    if (!location.trim()) errors.location = "Lugar requerido";
    if (!description.trim()) errors.description = "Descripción requerida";

    if (!reportedBy) errors.reportedBy = "Docente requerido";
    if (reportedBy === NEW_TEACHER_VALUE && !newReportedBy.trim()) {
        errors.newReportedBy = "Nombre requerido";
    }

    return errors;
  };

  const errors = validate();
  const isStep1Valid = !errors.grade && !errors.classroom && !errors.studentName && !errors.newStudentName;
  const isStep2Valid = !errors.date && !errors.location && !errors.description;
  const isStep3Valid = !errors.reportedBy && !errors.newReportedBy;
  const isValid = Object.keys(errors).length === 0;

  const handleBlur = (field: string) => {
      setTouched(prev => ({ ...prev, [field]: true }));
  };

  const getInputClass = (field: string, isSelect = false) => {
      const hasError = touched[field] && errors[field];
      const isFilled = !errors[field] && (field === 'studentName' ? studentName !== '' : true); 
      
      let base = "mt-1 block w-full px-3 py-2 bg-white border rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-offset-0 transition-all duration-200 ";
      
      // Determine focus color based on report type
      const focusColor = reportType === 'positive' 
        ? 'focus:ring-pink-500 focus:border-pink-500' 
        : 'focus:ring-red-500 focus:border-red-500';

      if (hasError) return base + "border-red-300 text-red-900 placeholder-red-300 focus:ring-red-500 focus:border-red-500";
      if (isFilled && touched[field]) return base + "border-green-300 focus:ring-green-500 focus:border-green-500";
      return base + `border-gray-300 ${focusColor}`;
  };

  // --- HANDLERS ---

  const handleGradeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setGrade(e.target.value);
    setStudentName('');
    setNewStudentName('');
    setTouched(prev => ({ ...prev, studentName: false, newStudentName: false }));
  };

  const handleClassroomChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setClassroom(e.target.value);
    setStudentName('');
    setNewStudentName('');
    setTouched(prev => ({ ...prev, studentName: false, newStudentName: false }));
  };

  const handleStudentChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setStudentName(e.target.value);
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;

    if (images.length + files.length > 3) {
        addNotification('Máximo 3 imágenes permitidas.', 'warning');
        return;
    }

    Array.from(files).forEach((file: File) => {
        if (file.size > 1024 * 1024) { // 1MB limit
            addNotification(`La imagen ${file.name} es muy pesada (máx 1MB).`, 'warning');
            return;
        }

        const reader = new FileReader();
        reader.onloadend = () => {
            if (typeof reader.result === 'string') {
                setImages(prev => [...prev, reader.result as string]);
            }
        };
        reader.readAsDataURL(file);
    });

    if (fileInputRef.current) {
        fileInputRef.current.value = '';
    }
  };

  const handleScanUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsScanning(true);
    addNotification("Analizando documento con IA...", "info");

    const reader = new FileReader();
    reader.onloadend = async () => {
        if (typeof reader.result === 'string') {
            try {
                const data = await extractIncidentFromImage(reader.result);
                
                // Determine logic flow based on category
                const isPositive = POSITIVE_CATEGORIES.includes(data.category as IncidentCategory);
                setReportType(isPositive ? 'positive' : 'negative');
                
                // Populate fields
                if (data.grade) setGrade(data.grade);
                if (data.classroom) setClassroom(data.classroom);
                if (data.studentName) {
                    // Try to match existing or set as new
                    setStudentName(NEW_STUDENT_VALUE);
                    setNewStudentName(data.studentName);
                }
                if (data.date) setDate(data.date);
                if (data.location) setLocation(data.location);
                if (data.description) setDescription(data.description);
                if (data.category) setCategory(data.category as IncidentCategory);
                if (data.actionTaken) setActionTaken(data.actionTaken as ActionTaken);
                if (data.reportedBy) {
                     setReportedBy(NEW_TEACHER_VALUE);
                     setNewReportedBy(data.reportedBy);
                }
                
                // Attach the scanned image as evidence
                setImages(prev => [...prev, reader.result as string]);
                
                addNotification("Formulario autocompletado con éxito.", "success");
            } catch (error) {
                console.error(error);
                addNotification("No se pudo leer el documento. Intente una imagen más clara.", "error");
            } finally {
                setIsScanning(false);
            }
        }
    };
    reader.readAsDataURL(file);
    
    // Reset
    if (scanInputRef.current) scanInputRef.current.value = '';
  };

  const removeImage = (index: number) => {
      setImages(prev => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    setTouched({
        grade: true, classroom: true, studentName: true, newStudentName: true,
        date: true, location: true, description: true, reportedBy: true, newReportedBy: true
    });

    if (!isValid) {
        addNotification('Complete todos los campos requeridos.', 'error');
        return;
    }

    const finalStudentName = studentName === NEW_STUDENT_VALUE ? newStudentName.trim() : studentName;
    const finalReportedBy = reportedBy === NEW_TEACHER_VALUE ? newReportedBy.trim() : reportedBy;

    try {
        addIncident({ 
          studentName: finalStudentName, 
          grade: grade.trim(),
          classroom: classroom.trim(),
          date, 
          category, 
          location: location.trim(),
          description, 
          teacherObservations: teacherObservations.trim(),
          actionTaken, 
          reportedBy: finalReportedBy,
          images: images 
        });
        
        addNotification('Reporte registrado exitosamente.', 'success');
        
        // Full Reset
        setGrade('');
        setClassroom('');
        setStudentName('');
        setNewStudentName('');
        setDescription('');
        setTeacherObservations('');
        setLocation('');
        setReportedBy('');
        setNewReportedBy('');
        setImages([]);
        setDate(new Date().toISOString().split('T')[0]);
        setTouched({});
        // Return to selection
        setReportType(null);

    } catch (error) {
        addNotification('Error al guardar.', 'error');
    }
  };
  
  // --- RENDER SELECTION SCREEN ---
  if (!reportType) {
      return (
          <div className="max-w-4xl mx-auto space-y-10 animate-in fade-in zoom-in duration-300">
              <div className="text-center">
                   <h2 className="text-3xl font-bold text-gray-800 mb-2">Nuevo Registro</h2>
                   <p className="text-gray-500">Selecciona el tipo de evento o escanea un reporte físico.</p>
              </div>

              {/* Scan Option */}
              <div className="bg-gradient-to-r from-blue-600 to-indigo-700 rounded-2xl p-1 shadow-lg transform transition-all hover:scale-[1.01]">
                   <div className="bg-white rounded-xl p-6 flex flex-col md:flex-row items-center justify-between gap-6 relative overflow-hidden">
                       <div className="absolute top-0 right-0 -mt-10 -mr-10 w-40 h-40 bg-blue-100 rounded-full blur-3xl opacity-50"></div>
                       <div className="flex items-center gap-4 z-10">
                           <div className="bg-blue-100 p-4 rounded-full">
                               <CameraIcon className="w-8 h-8 text-blue-600" />
                           </div>
                           <div>
                               <h3 className="text-lg font-bold text-gray-900">Digitalizar Reporte de Papel</h3>
                               <p className="text-sm text-gray-600">Sube una foto de la bitácora física y la IA llenará los datos por ti.</p>
                           </div>
                       </div>
                       <div className="z-10 w-full md:w-auto">
                           <button 
                                onClick={() => scanInputRef.current?.click()}
                                disabled={isScanning}
                                className="w-full md:w-auto px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg shadow transition-colors flex items-center justify-center gap-2"
                            >
                               {isScanning ? (
                                   <>
                                     <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                                     <span>Procesando...</span>
                                   </>
                               ) : (
                                   <>
                                     <CameraIcon className="w-5 h-5" />
                                     <span>Escanear Documento</span>
                                   </>
                               )}
                           </button>
                           <input 
                                type="file" 
                                ref={scanInputRef} 
                                accept="image/*" 
                                className="hidden" 
                                onChange={handleScanUpload}
                           />
                       </div>
                   </div>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div 
                    onClick={() => setReportType('negative')}
                    className="bg-white p-8 rounded-xl shadow-md border-2 border-transparent hover:border-red-500 hover:shadow-xl cursor-pointer transition-all group flex flex-col items-center text-center relative overflow-hidden"
                  >
                        <div className="absolute top-0 left-0 w-full h-1 bg-red-500"></div>
                        <div className="w-24 h-24 bg-red-100 rounded-full flex items-center justify-center mb-6 group-hover:scale-110 transition-transform shadow-inner">
                            <WarningIcon className="w-12 h-12 text-red-600" />
                        </div>
                        <h3 className="text-xl font-bold text-gray-800 mb-2 group-hover:text-red-600 transition-colors">Conducta Negativa</h3>
                        <p className="text-gray-500 leading-relaxed">
                            Reportar faltas de conducta, interrupciones, agresiones o incumplimiento de normas.
                        </p>
                  </div>
                  
                   <div 
                    onClick={() => setReportType('positive')}
                    className="bg-white p-8 rounded-xl shadow-md border-2 border-transparent hover:border-pink-500 hover:shadow-xl cursor-pointer transition-all group flex flex-col items-center text-center relative overflow-hidden"
                  >
                        <div className="absolute top-0 left-0 w-full h-1 bg-pink-500"></div>
                        <div className="w-24 h-24 bg-pink-100 rounded-full flex items-center justify-center mb-6 group-hover:scale-110 transition-transform shadow-inner">
                            <HeartIcon className="w-12 h-12 text-pink-600" />
                        </div>
                        <h3 className="text-xl font-bold text-gray-800 mb-2 group-hover:text-pink-600 transition-colors">Conducta Positiva</h3>
                        <p className="text-gray-500 leading-relaxed">
                            Reconocer logros, participación activa, ayuda a compañeros o liderazgo positivo.
                        </p>
                  </div>
              </div>
          </div>
      );
  }

  // --- RENDER FORM ---
  // Theme colors based on report type
  const headerColor = reportType === 'positive' 
      ? 'bg-gradient-to-r from-pink-500 to-purple-600' 
      : 'bg-gradient-to-r from-red-600 to-orange-600';
      
  const stepColor = reportType === 'positive' 
      ? 'bg-pink-500 border-pink-500' 
      : 'bg-red-600 border-red-600';
      
  const badgeColor = reportType === 'positive'
      ? 'bg-pink-500'
      : 'bg-red-600';

  return (
    <div className="max-w-4xl mx-auto bg-white rounded-xl shadow-lg overflow-hidden border border-gray-100">
      <div className={`${headerColor} p-6 text-white flex justify-between items-center transition-colors duration-300`}>
        <div>
            <h2 className="text-2xl font-bold flex items-center gap-2">
                {reportType === 'positive' ? <HeartIcon className="w-7 h-7" /> : <WarningIcon className="w-7 h-7" />}
                {reportType === 'positive' ? 'Registrar Conducta Positiva' : 'Registrar Conducta Negativa'}
            </h2>
            <p className="text-white/80 text-sm mt-1 ml-9">
                {reportType === 'positive' ? 'Reconociendo el buen comportamiento' : 'Documentando el evento conductual'}
            </p>
        </div>
        <button 
            onClick={() => setReportType(null)} 
            className="text-white/90 hover:text-white bg-white/20 hover:bg-white/30 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors flex items-center backdrop-blur-sm"
        >
            <ChevronLeftIcon className="w-4 h-4 mr-1" /> Volver
        </button>
      </div>

      {/* Progress Steps */}
      <div className="flex flex-wrap justify-between px-6 py-4 bg-gray-50 border-b border-gray-200 gap-y-2">
          <StepIndicator number={1} title="Identificación" active={!isStep1Valid} completed={isStep1Valid} colorClass={stepColor} />
          <StepIndicator number={2} title="Detalles" active={isStep1Valid && !isStep2Valid} completed={isStep2Valid} colorClass={stepColor} />
          <StepIndicator number={3} title="Resolución" active={isStep2Valid && !isStep3Valid} completed={isStep3Valid} colorClass={stepColor} />
      </div>
      
      <form onSubmit={handleSubmit} className="p-6 md:p-8 space-y-8">
        
        {/* STEP 1: IDENTIFICATION */}
        <section className="animate-in slide-in-from-bottom-2 duration-500">
            <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
                <span className={`w-6 h-6 rounded flex items-center justify-center text-xs mr-2 text-white font-bold ${badgeColor}`}>1</span>
                Grupo y Estudiante
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
                <div className="md:col-span-3">
                    <FormField label="Grado" required error={touched.grade ? errors.grade : undefined} isValid={!!grade && !errors.grade}>
                        <input
                            type="text"
                            list="grade-options"
                            placeholder="Ej. 5to"
                            value={grade}
                            onChange={handleGradeChange}
                            onBlur={() => handleBlur('grade')}
                            className={getInputClass('grade')}
                        />
                        <datalist id="grade-options">
                            {uniqueGrades.map(g => <option key={g} value={g} />)}
                        </datalist>
                    </FormField>
                </div>
                <div className="md:col-span-3">
                    <FormField label="Salón" required error={touched.classroom ? errors.classroom : undefined} isValid={!!classroom && !errors.classroom}>
                        <input
                            type="text"
                            list="classroom-options"
                            placeholder="Ej. A"
                            value={classroom}
                            onChange={handleClassroomChange}
                            onBlur={() => handleBlur('classroom')}
                            className={getInputClass('classroom')}
                        />
                        <datalist id="classroom-options">
                            {uniqueClassrooms.map(c => <option key={c} value={c} />)}
                        </datalist>
                    </FormField>
                </div>
                <div className="md:col-span-6">
                     <FormField 
                        label="Estudiante" 
                        required
                        error={(touched.studentName && errors.studentName) || (touched.newStudentName && errors.newStudentName) || undefined}
                        isValid={!!studentName && !errors.studentName && !errors.newStudentName}
                    >
                        <select
                            value={studentName}
                            onChange={handleStudentChange}
                            onBlur={() => handleBlur('studentName')}
                            className={`${getInputClass('studentName', true)} ${(!grade || !classroom) ? 'bg-gray-100 cursor-not-allowed opacity-70' : ''}`}
                            disabled={!grade || !classroom}
                        >
                            <option value="" disabled>
                                {(!grade || !classroom) ? 'Primero seleccione Grado y Salón' : 'Seleccione...'}
                            </option>
                            {availableStudents.length > 0 && (
                                <optgroup label="Lista Actual">
                                    {availableStudents.map(name => <option key={name} value={name}>{name}</option>)}
                                </optgroup>
                            )}
                            <option value={NEW_STUDENT_VALUE} className="font-semibold text-blue-600">+ Nuevo Estudiante</option>
                        </select>
                        
                        {studentName === NEW_STUDENT_VALUE && (
                            <input
                                type="text"
                                placeholder="Nombre completo del nuevo estudiante"
                                value={newStudentName}
                                onChange={(e) => setNewStudentName(e.target.value)}
                                onBlur={() => handleBlur('newStudentName')}
                                className={`${getInputClass('newStudentName')} mt-2`}
                                autoFocus
                            />
                        )}
                    </FormField>
                </div>
            </div>
        </section>

        <hr className="border-gray-100" />

        {/* STEP 2: INCIDENT DETAILS */}
        <section className={`transition-opacity duration-300 ${isStep1Valid ? 'opacity-100' : 'opacity-50 pointer-events-none grayscale'}`}>
             <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
                <span className={`w-6 h-6 rounded flex items-center justify-center text-xs mr-2 text-white font-bold ${badgeColor}`}>2</span>
                Detalles del Evento
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-4">
                <FormField label="Fecha" required error={touched.date ? errors.date : undefined} isValid={!errors.date}>
                    <input
                        type="date"
                        value={date}
                        onChange={(e) => setDate(e.target.value)}
                        onBlur={() => handleBlur('date')}
                        className={getInputClass('date')}
                    />
                </FormField>
                 <FormField label="Categoría" required isValid={true}>
                    <select
                        value={category}
                        onChange={(e) => setCategory(e.target.value as IncidentCategory)}
                        className={getInputClass('category', true)}
                    >
                        {filteredCategories.map(cat => <option key={cat} value={cat}>{cat}</option>)}
                    </select>
                </FormField>
            </div>

            <div className="mb-4">
                <FormField label="Lugar" required error={touched.location ? errors.location : undefined} isValid={!!location && !errors.location}>
                    <input
                        type="text"
                        list="location-options"
                        placeholder="Seleccione o escriba..."
                        value={location}
                        onChange={(e) => setLocation(e.target.value)}
                        onBlur={() => handleBlur('location')}
                        className={getInputClass('location')}
                    />
                    <datalist id="location-options">
                        {PREDEFINED_LOCATIONS.map(l => <option key={l} value={l} />)}
                    </datalist>
                </FormField>
            </div>
            
            <FormField label="Descripción Detallada" required error={touched.description ? errors.description : undefined} isValid={!!description && !errors.description}>
                <textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    onBlur={() => handleBlur('description')}
                    rows={3}
                    placeholder="Describa objetivamente qué sucedió..."
                    className={getInputClass('description')}
                />
            </FormField>

             <div className="mt-4">
                <FormField label="Observaciones del Docente (Opcional)" isValid={!!teacherObservations}>
                    <textarea
                        value={teacherObservations}
                        onChange={(e) => setTeacherObservations(e.target.value)}
                        onBlur={() => handleBlur('teacherObservations')}
                        rows={2}
                        placeholder="Comentarios adicionales, contexto, etc. (No obligatorio)"
                        className={`${getInputClass('teacherObservations')} focus:ring-secondary focus:border-secondary`}
                    />
                </FormField>
            </div>

            <div className="mt-4">
                 <label className="block text-sm font-medium text-gray-700 mb-2">Evidencia Fotográfica (Opcional)</label>
                 <div className="flex flex-wrap gap-4">
                    {images.map((img, idx) => (
                        <div key={idx} className="relative group w-24 h-24 rounded-lg overflow-hidden border border-gray-200 shadow-sm">
                            <img src={img} alt={`Evidencia ${idx + 1}`} className="w-full h-full object-cover" />
                            <button
                                type="button"
                                onClick={() => removeImage(idx)}
                                className="absolute top-1 right-1 bg-white/90 text-red-500 rounded-full p-1 shadow-sm opacity-0 group-hover:opacity-100 transition-opacity hover:bg-white"
                            >
                                <CloseIcon className="w-4 h-4" />
                            </button>
                        </div>
                    ))}
                    
                    {images.length < 3 && (
                        <div className="w-24 h-24">
                            <input 
                                type="file" 
                                ref={fileInputRef} 
                                accept="image/*" 
                                multiple 
                                onChange={handleImageUpload} 
                                className="hidden" 
                            />
                            <button 
                                type="button" 
                                onClick={() => fileInputRef.current?.click()}
                                className="w-full h-full border-2 border-dashed border-gray-300 rounded-lg flex flex-col items-center justify-center text-gray-400 hover:border-primary hover:text-primary hover:bg-blue-50 transition-all"
                            >
                                <PhotoIcon className="w-8 h-8 mb-1" />
                                <span className="text-[10px] font-medium">Adjuntar</span>
                            </button>
                        </div>
                    )}
                 </div>
                 <p className="text-xs text-gray-400 mt-2">Máximo 3 imágenes. Use archivos pequeños para mejor rendimiento.</p>
            </div>
        </section>

        <hr className="border-gray-100" />

        {/* STEP 3: RESOLUTION */}
        <section className={`transition-opacity duration-300 ${isStep2Valid ? 'opacity-100' : 'opacity-50 pointer-events-none grayscale'}`}>
            <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
                <span className={`w-6 h-6 rounded flex items-center justify-center text-xs mr-2 text-white font-bold ${badgeColor}`}>3</span>
                Acción y Reporte
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <FormField label="Acción Tomada" required isValid={true}>
                    <select
                        value={actionTaken}
                        onChange={(e) => setActionTaken(e.target.value as ActionTaken)}
                        className={getInputClass('actionTaken', true)}
                    >
                        {Object.values(ActionTaken).map(act => <option key={act} value={act}>{act}</option>)}
                    </select>
                </FormField>
                <FormField 
                    label="Reportado por"
                    required
                    error={(touched.reportedBy && errors.reportedBy) || (touched.newReportedBy && errors.newReportedBy) || undefined}
                    isValid={!!reportedBy && !errors.reportedBy && !errors.newReportedBy}
                >
                    <select
                        value={reportedBy}
                        onChange={(e) => setReportedBy(e.target.value)}
                        onBlur={() => handleBlur('reportedBy')}
                        className={getInputClass('reportedBy', true)}
                    >
                        <option value="" disabled>Seleccione Docente</option>
                        {uniqueTeacherNames.map(name => <option key={name} value={name}>{name}</option>)}
                        <option value={NEW_TEACHER_VALUE} className="font-semibold text-blue-600">+ Nuevo Docente</option>
                    </select>
                    {reportedBy === NEW_TEACHER_VALUE && (
                        <input
                            type="text"
                            placeholder="Nombre completo"
                            value={newReportedBy}
                            onChange={(e) => setNewReportedBy(e.target.value)}
                            onBlur={() => handleBlur('newReportedBy')}
                            className={`${getInputClass('newReportedBy')} mt-2`}
                        />
                    )}
                </FormField>
            </div>
        </section>

        <div className="flex justify-end pt-6 border-t border-gray-100">
          <button
            type="submit"
            disabled={!isValid}
            className={`
                inline-flex justify-center py-3 px-8 border border-transparent shadow-sm text-lg font-medium rounded-md text-white focus:outline-none focus:ring-2 focus:ring-offset-2 transition-all duration-200
                ${!isValid 
                    ? 'bg-gray-300 cursor-not-allowed transform-none' 
                    : reportType === 'positive' 
                        ? 'bg-gradient-to-r from-pink-500 to-purple-600 hover:shadow-lg hover:scale-105 focus:ring-pink-500'
                        : 'bg-gradient-to-r from-red-600 to-orange-600 hover:shadow-lg hover:scale-105 focus:ring-red-600'
                }
            `}
          >
            {reportType === 'positive' ? 'Registrar Mérito' : 'Guardar Incidencia'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default IncidentForm;
