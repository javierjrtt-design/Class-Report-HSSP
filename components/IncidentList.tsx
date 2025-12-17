
import React, { useState, useMemo, useEffect, useRef } from 'react';
import { useIncidents } from '../hooks/useIncidents';
import { useNotification } from '../hooks/useNotification';
import { analyzeStudentBehavior } from '../services/geminiService';
import { Incident, GeminiAnalysis, IncidentCategory, ActionTaken, POSITIVE_CATEGORIES } from '../types';
import SparklesIcon from './icons/SparklesIcon';
import CloseIcon from './icons/CloseIcon';
import DownloadIcon from './icons/DownloadIcon';
import WarningIcon from './icons/WarningIcon';
import ChevronDownIcon from './icons/ChevronDownIcon';
import ChevronLeftIcon from './icons/ChevronLeftIcon';
import ChevronRightIcon from './icons/ChevronRightIcon';
import PencilIcon from './icons/PencilIcon';
import TrashIcon from './icons/TrashIcon';
import HandIcon from './icons/HandIcon';
import BookIcon from './icons/BookIcon';
import DeviceIcon from './icons/DeviceIcon';
import ClockIcon from './icons/ClockIcon';
import ListIcon from './icons/ListIcon';
import SpeakerIcon from './icons/SpeakerIcon';
import PhotoIcon from './icons/PhotoIcon';
import UsersIcon from './icons/UsersIcon';
import HeartIcon from './icons/HeartIcon';
import TrendingUpIcon from './icons/TrendingUpIcon';

// Helper to format bold text from markdown
const formatText = (text: string) => {
  if (!text) return null;
  return text.split(/(\*\*.*?\*\*)/g).map((part, index) =>
    part.startsWith('**') && part.endsWith('**') ? (
      <strong key={index} className="font-bold text-gray-800">{part.slice(2, -2)}</strong>
    ) : (
      part
    )
  );
};

// Helper Component for Select Filters with polished styles
const FilterSelect = ({ 
    icon: Icon, 
    value, 
    onChange, 
    options, 
    placeholder 
}: { 
    icon: React.FC<React.SVGProps<SVGSVGElement>>, 
    value: string, 
    onChange: (val: string) => void, 
    options: string[], 
    placeholder: string 
}) => (
    <div className="relative group w-full">
        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none transition-colors duration-200">
            <Icon className={`h-5 w-5 ${value ? 'text-primary' : 'text-gray-400 group-hover:text-gray-500'}`} />
        </div>
        <select
            value={value}
            onChange={(e) => onChange(e.target.value)}
            className={`w-full pl-10 pr-8 py-2.5 bg-white border rounded-lg text-sm outline-none transition-all appearance-none cursor-pointer shadow-sm
            ${value ? 'border-primary/30 ring-1 ring-primary/10 text-primary font-medium' : 'border-gray-200 hover:border-gray-300 text-gray-600'}
            focus:ring-2 focus:ring-accent/20 focus:border-accent`}
        >
            <option value="">{placeholder}</option>
            {options.map(opt => <option key={opt} value={opt} className="text-gray-700">{opt}</option>)}
        </select>
         <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
            <ChevronDownIcon className="h-4 w-4 text-gray-400" />
        </div>
    </div>
);

interface EditIncidentFormProps {
    incident: Incident;
    onSave: (incident: Incident) => void;
    onCancel: () => void;
    existingStudents: string[];
    existingTeachers: string[];
}

const EditIncidentForm: React.FC<EditIncidentFormProps> = ({ incident, onSave, onCancel, existingStudents, existingTeachers }) => {
    const [formData, setFormData] = useState<Incident>({
        ...incident,
        grade: incident.grade || '',
        classroom: incident.classroom || '',
        location: incident.location || '',
        images: incident.images || []
    });
    const fileInputRef = useRef<HTMLInputElement>(null);
    const { addNotification } = useNotification();

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        onSave(formData);
    };

    const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const files = e.target.files;
        if (!files) return;

        const currentImages = formData.images || [];
        if (currentImages.length + files.length > 3) {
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
                    setFormData(prev => ({
                        ...prev,
                        images: [...(prev.images || []), reader.result as string]
                    }));
                }
            };
            reader.readAsDataURL(file);
        });
        if (fileInputRef.current) fileInputRef.current.value = '';
    };

    const removeImage = (index: number) => {
        setFormData(prev => ({
            ...prev,
            images: (prev.images || []).filter((_, i) => i !== index)
        }));
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1">Estudiante</label>
                    <input type="text" name="studentName" value={formData.studentName} onChange={handleChange} list="student-list" className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-accent/20 focus:border-accent transition-all outline-none" required />
                    <datalist id="student-list">{existingStudents.map(s => <option key={s} value={s} />)}</datalist>
                </div>
                <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1">Fecha</label>
                    <input type="date" name="date" value={formData.date} onChange={handleChange} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-accent/20 focus:border-accent transition-all outline-none" required />
                </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                 <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1">Grado</label>
                    <input type="text" name="grade" value={formData.grade} onChange={handleChange} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-accent/20 focus:border-accent transition-all outline-none" required />
                </div>
                 <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1">Salón / Sección</label>
                    <input type="text" name="classroom" value={formData.classroom} onChange={handleChange} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-accent/20 focus:border-accent transition-all outline-none" required />
                </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1">Categoría</label>
                    <select name="category" value={formData.category} onChange={handleChange} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-accent/20 focus:border-accent transition-all outline-none">
                        {Object.values(IncidentCategory).map(cat => <option key={cat} value={cat}>{cat}</option>)}
                    </select>
                </div>
                <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1">Lugar</label>
                    <input type="text" name="location" value={formData.location} onChange={handleChange} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-accent/20 focus:border-accent transition-all outline-none" />
                </div>
            </div>
             <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">Descripción</label>
                <textarea name="description" value={formData.description} onChange={handleChange} rows={3} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-accent/20 focus:border-accent transition-all outline-none" required />
            </div>
             <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">Observaciones del Docente</label>
                <textarea name="teacherObservations" value={formData.teacherObservations || ''} onChange={handleChange} rows={2} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-accent/20 focus:border-accent transition-all outline-none" />
            </div>
             <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1">Acción Tomada</label>
                    <select name="actionTaken" value={formData.actionTaken} onChange={handleChange} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-accent/20 focus:border-accent transition-all outline-none">
                        {Object.values(ActionTaken).map(act => <option key={act} value={act}>{act}</option>)}
                    </select>
                </div>
                <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1">Reportado por</label>
                     <input type="text" name="reportedBy" value={formData.reportedBy} onChange={handleChange} list="teacher-list" className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-accent/20 focus:border-accent transition-all outline-none" required />
                    <datalist id="teacher-list">{existingTeachers.map(t => <option key={t} value={t} />)}</datalist>
                </div>
             </div>
             <div>
                 <label className="block text-sm font-semibold text-gray-700 mb-2">Evidencia Adjunta</label>
                 <div className="flex flex-wrap gap-4">
                    {formData.images?.map((img, idx) => (
                        <div key={idx} className="relative group w-20 h-20 rounded-lg overflow-hidden border border-gray-200 shadow-sm">
                            <img src={img} alt={`Evidencia ${idx + 1}`} className="w-full h-full object-cover" />
                            <button type="button" onClick={() => removeImage(idx)} className="absolute top-1 right-1 bg-white/90 text-red-500 rounded-full p-1 shadow-sm opacity-0 group-hover:opacity-100 transition-opacity hover:bg-white">
                                <CloseIcon className="w-4 h-4" />
                            </button>
                        </div>
                    ))}
                    {(formData.images?.length || 0) < 3 && (
                        <button type="button" onClick={() => fileInputRef.current?.click()} className="w-20 h-20 border-2 border-dashed border-gray-300 rounded-lg flex flex-col items-center justify-center text-gray-400 hover:border-primary hover:text-primary hover:bg-blue-50 transition-all">
                            <PhotoIcon className="w-6 h-6 mb-1" />
                            <span className="text-[9px] font-bold uppercase">Añadir</span>
                        </button>
                    )}
                    <input type="file" ref={fileInputRef} accept="image/*" multiple onChange={handleImageUpload} className="hidden" />
                 </div>
             </div>
             <div className="flex justify-end pt-4 gap-3 border-t border-gray-100 mt-4">
                <button type="button" onClick={onCancel} className="px-5 py-2.5 border border-gray-300 rounded-lg text-gray-700 bg-white hover:bg-gray-50 font-medium transition-colors">Cancelar</button>
                <button type="submit" className="px-5 py-2.5 rounded-lg shadow-sm text-white bg-primary hover:bg-accent font-medium transition-colors">Guardar Cambios</button>
             </div>
        </form>
    );
};

// --- STYLING CONSTANTS ---
const CATEGORY_STYLES: Record<IncidentCategory, string> = {
    [IncidentCategory.CLASS_INTERRUPTION]: "bg-amber-50 text-amber-700 border-amber-200",
    [IncidentCategory.AGGRESSION]: "bg-rose-50 text-rose-700 border-rose-200",
    [IncidentCategory.DEVICE_MISUSE]: "bg-indigo-50 text-indigo-700 border-indigo-200",
    [IncidentCategory.HOMEWORK_MISSING]: "bg-orange-50 text-orange-700 border-orange-200",
    [IncidentCategory.TARDINESS]: "bg-purple-50 text-purple-700 border-purple-200",
    [IncidentCategory.NO_SUPPLIES]: "bg-teal-50 text-teal-700 border-teal-200",
    [IncidentCategory.UNCLASSIFIED]: "bg-gray-50 text-gray-600 border-gray-200",
    [IncidentCategory.POSITIVE_BEHAVIOR]: "bg-pink-50 text-pink-700 border-pink-200",
    [IncidentCategory.PARTICIPATION]: "bg-pink-50 text-pink-700 border-pink-200",
    [IncidentCategory.COLLABORATION]: "bg-pink-50 text-pink-700 border-pink-200",
    [IncidentCategory.LEADERSHIP]: "bg-pink-50 text-pink-700 border-pink-200",
    [IncidentCategory.EXEMPLARY_COMPLIANCE]: "bg-pink-50 text-pink-700 border-pink-200",
    [IncidentCategory.RESILIENCE]: "bg-pink-50 text-pink-700 border-pink-200",
    [IncidentCategory.INTEGRITY]: "bg-pink-50 text-pink-700 border-pink-200",
    [IncidentCategory.INCLUSION]: "bg-pink-50 text-pink-700 border-pink-200",
};

const getCategoryIcon = (category: IncidentCategory) => {
    const iconClasses = "w-3.5 h-3.5 mr-1.5 flex-shrink-0 opacity-70";
    if (POSITIVE_CATEGORIES.includes(category)) return <HeartIcon className={iconClasses} />;
    switch (category) {
        case IncidentCategory.CLASS_INTERRUPTION: return <SpeakerIcon className={iconClasses} />;
        case IncidentCategory.AGGRESSION: return <HandIcon className={iconClasses} />;
        case IncidentCategory.DEVICE_MISUSE: return <DeviceIcon className={iconClasses} />;
        case IncidentCategory.HOMEWORK_MISSING: return <BookIcon className={iconClasses} />;
        case IncidentCategory.TARDINESS: return <ClockIcon className={iconClasses} />;
        case IncidentCategory.NO_SUPPLIES: return <PencilIcon className={iconClasses} />;
        default: return <ListIcon className={iconClasses} />;
    }
};

const CategoryBadge: React.FC<{ category: IncidentCategory }> = ({ category }) => (
    <span className={`inline-flex items-center px-2.5 py-1 text-[11px] font-semibold rounded-full border transition-transform duration-200 group-hover:scale-105 ${CATEGORY_STYLES[category] || 'bg-gray-100 text-gray-800 border-gray-200'}`}>
        {getCategoryIcon(category)}
        <span className="truncate max-w-[140px]">{category}</span>
    </span>
);

// Traffic Light Logic
const getSeverity = (category: IncidentCategory) => {
    if (POSITIVE_CATEGORIES.includes(category)) return { label: 'Mérito', color: 'text-pink-600 bg-pink-50 border-pink-200', dot: 'bg-pink-500' };
    if (category === IncidentCategory.AGGRESSION) return { label: 'Alta', color: 'text-rose-700 bg-rose-50 border-rose-200', dot: 'bg-rose-500' };
    if ([IncidentCategory.TARDINESS, IncidentCategory.NO_SUPPLIES, IncidentCategory.HOMEWORK_MISSING].includes(category)) return { label: 'Media', color: 'text-amber-700 bg-amber-50 border-amber-200', dot: 'bg-amber-400' };
    return { label: 'Baja', color: 'text-emerald-700 bg-emerald-50 border-emerald-200', dot: 'bg-emerald-500' };
};

const SeverityBadge: React.FC<{ category: IncidentCategory }> = ({ category }) => {
    const severity = getSeverity(category);
    return (
        <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md border text-xs font-medium shadow-sm ${severity.color}`}>
            <span className={`w-2 h-2 rounded-full ${severity.dot} animate-pulse`}></span>
            {severity.label}
        </span>
    );
};

const IncidentCard: React.FC<{ incident: Incident, onAnalyze: (name: string) => void, onEdit: (inc: Incident) => void, onDelete: (id: string) => void }> = ({ incident, onAnalyze, onEdit, onDelete }) => {
    const severity = getSeverity(incident.category);
    const isHighRisk = severity.label === 'Alta';
    const [isExpanded, setIsExpanded] = useState(false);
    
    return (
        <div className={`
            relative p-4 sm:p-5 rounded-xl border transition-all duration-300 group hover:-translate-y-1 hover:shadow-lg
            ${isHighRisk ? 'bg-red-50/50 border-red-200 shadow-red-100' : 'bg-white border-gray-200 shadow-sm'}
        `}>
            {/* Left Border Indicator */}
            <div className={`absolute top-4 bottom-4 left-0 w-1 rounded-r-full ${severity.dot}`}></div>

            <div className="pl-3 sm:pl-4 flex flex-col sm:flex-row sm:justify-between sm:items-start mb-3 gap-2 sm:gap-0">
                <div className="flex-1 min-w-0 pr-2">
                    <h3 className="font-bold text-gray-900 text-lg leading-tight truncate">{incident.studentName}</h3>
                    <p className="text-xs text-gray-500 font-medium mt-1 flex flex-wrap items-center gap-y-1">
                        <span className="bg-gray-100 px-2 py-0.5 rounded mr-2 border border-gray-200 text-gray-600 whitespace-nowrap">
                            {new Date(incident.date).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })}
                        </span>
                        <span className="truncate">{incident.grade} • {incident.classroom}</span>
                    </p>
                </div>
                <div className="self-start sm:self-auto flex-shrink-0">
                    <SeverityBadge category={incident.category} />
                </div>
            </div>

            <div className="pl-3 sm:pl-4 mb-3 flex flex-wrap gap-2">
                <CategoryBadge category={incident.category} />
                {incident.location && (
                    <span className="inline-flex items-center px-2 py-1 text-[10px] font-medium text-gray-500 bg-gray-50 border border-gray-100 rounded-md">
                        📍 {incident.location}
                    </span>
                )}
            </div>

            <div 
                onClick={() => setIsExpanded(!isExpanded)}
                className={`pl-3 sm:pl-4 text-sm text-gray-600 bg-white/60 p-3 rounded-lg border border-gray-100/50 mb-3 backdrop-blur-sm relative cursor-pointer transition-colors hover:bg-white/80`}
            >
                <p className={`italic text-gray-700 transition-all duration-300 ${isExpanded ? '' : 'line-clamp-2'}`}>
                    "{incident.description}"
                </p>
                
                {isExpanded && (
                    <div className="mt-3 pt-3 border-t border-gray-200/60 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs animate-in fade-in slide-in-from-top-1">
                        <div>
                            <span className="block font-bold text-gray-400 uppercase tracking-wider mb-0.5">Acción Tomada</span>
                            <span className="text-gray-800 font-medium">{incident.actionTaken}</span>
                        </div>
                        <div>
                            <span className="block font-bold text-gray-400 uppercase tracking-wider mb-0.5">Reportado por</span>
                            <span className="text-gray-800">{incident.reportedBy}</span>
                        </div>
                        {incident.teacherObservations && (
                            <div className="sm:col-span-2">
                                <span className="block font-bold text-gray-400 uppercase tracking-wider mb-0.5">Observaciones</span>
                                <span className="text-gray-700 bg-yellow-50 px-2 py-1 rounded border border-yellow-100 block">
                                    {incident.teacherObservations}
                                </span>
                            </div>
                        )}
                    </div>
                )}

                <button 
                    className="text-xs font-bold text-primary mt-2 hover:underline focus:outline-none flex items-center gap-1"
                >
                    {isExpanded ? 'Ver menos detalles' : 'Ver más detalles'}
                    <ChevronDownIcon className={`w-3 h-3 transition-transform ${isExpanded ? 'rotate-180' : ''}`} />
                </button>
            </div>

            <div className="pl-3 sm:pl-4 flex flex-wrap justify-between items-center border-t border-gray-100 pt-3 mt-1 gap-3">
                 <div className="flex gap-2 flex-wrap">
                    {incident.images && incident.images.length > 0 && (
                         <div className="flex -space-x-2">
                            {incident.images.map((img, idx) => (
                                <img key={idx} src={img} alt="Thumb" className="w-8 h-8 rounded-full object-cover border-2 border-white ring-1 ring-gray-200 hover:scale-110 transition-transform z-0 hover:z-10" />
                            ))}
                        </div>
                    )}
                </div>
                <div className="flex gap-1 ml-auto">
                    <button onClick={() => onAnalyze(incident.studentName)} className="p-2 text-accent bg-accent/5 hover:bg-accent hover:text-white rounded-lg transition-colors flex items-center gap-1 group/btn" title="Analizar con IA">
                        <SparklesIcon className="w-4 h-4" />
                        <span className="text-xs font-medium hidden sm:inline-block">Analizar</span>
                    </button>
                    <button onClick={() => onEdit(incident)} className="p-2 text-gray-500 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors" title="Editar">
                        <PencilIcon className="w-4 h-4" />
                    </button>
                    <button onClick={() => onDelete(incident.id)} className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors" title="Eliminar">
                        <TrashIcon className="w-4 h-4" />
                    </button>
                </div>
            </div>
        </div>
    );
};

const IncidentList: React.FC = () => {
  const { incidents, loading, deleteIncident, updateIncident, initialStudentFilter, setInitialStudentFilter, searchTerm } = useIncidents();
  const { addNotification } = useNotification();
  
  // Load filters from localStorage
  const getSavedFilters = () => {
      try {
          const saved = localStorage.getItem('incident_list_filters');
          return saved ? JSON.parse(saved) : {};
      } catch (e) {
          return {};
      }
  };

  const savedFilters = getSavedFilters();

  // Filters & State - Initialize with saved values
  const [filter, setFilter] = useState(savedFilters.filter || '');
  const [teacherFilter, setTeacherFilter] = useState(savedFilters.teacherFilter || '');
  const [categoryFilter, setCategoryFilter] = useState(savedFilters.categoryFilter || '');
  const [classroomFilter, setClassroomFilter] = useState(savedFilters.classroomFilter || '');
  const [gradeFilter, setGradeFilter] = useState(savedFilters.gradeFilter || '');
  const [startDate, setStartDate] = useState(savedFilters.startDate || '');
  const [endDate, setEndDate] = useState(savedFilters.endDate || '');
  const [activePreset, setActivePreset] = useState<string | null>(savedFilters.activePreset || null);
  
  // Sorting State
  const [sortBy, setSortBy] = useState<'date' | 'student' | 'classroom'>('date');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  // Modal State
  const [selectedStudent, setSelectedStudent] = useState<string | null>(null);
  const [isAnalysisModalOpen, setAnalysisModalOpen] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<GeminiAnalysis | null>(null);
  const [isAnalysisLoading, setAnalysisLoading] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [isConfirmModalOpen, setConfirmModalOpen] = useState(false);
  const [incidentToDelete, setIncidentToDelete] = useState<string | null>(null);
  const [editingIncident, setEditingIncident] = useState<Incident | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  // Save filters to localStorage whenever they change
  useEffect(() => {
      const filtersToSave = {
          filter,
          teacherFilter,
          categoryFilter,
          classroomFilter,
          gradeFilter,
          startDate,
          endDate,
          activePreset
      };
      localStorage.setItem('incident_list_filters', JSON.stringify(filtersToSave));
  }, [filter, teacherFilter, categoryFilter, classroomFilter, gradeFilter, startDate, endDate, activePreset]);

  // Handle drill-down from Dashboard
  useEffect(() => {
    if (initialStudentFilter) {
      setFilter(initialStudentFilter);
      // Reset other filters to ensure the selected student is visible
      setTeacherFilter('');
      setCategoryFilter('');
      setClassroomFilter('');
      setGradeFilter('');
      setStartDate('');
      setEndDate('');
      setActivePreset(null);
      
      setInitialStudentFilter(null); 
    }
  }, [initialStudentFilter, setInitialStudentFilter]);

  // Reset pagination when filters change
  useEffect(() => { setCurrentPage(1); }, [filter, teacherFilter, categoryFilter, classroomFilter, gradeFilter, startDate, endDate, searchTerm]);

  // Derived Data
  const uniqueGrades = useMemo(() => [...new Set(incidents.map(inc => inc.grade || '').filter(Boolean))].sort(), [incidents]);
  
  const uniqueClassrooms = useMemo(() => {
    let filtered = incidents;
    if (gradeFilter) {
        filtered = filtered.filter(i => i.grade === gradeFilter);
    }
    return [...new Set(filtered.map(inc => inc.classroom || '').filter(Boolean))].sort();
  }, [incidents, gradeFilter]);

  const uniqueTeachers = useMemo(() => [...new Set(incidents.map(inc => inc.reportedBy))].sort(), [incidents]);
  const uniqueStudents = useMemo(() => [...new Set(incidents.map(inc => inc.studentName))].sort(), [incidents]);

  // Date Presets Logic
  const handlePresetChange = (preset: string) => {
    setActivePreset(preset);
    const end = new Date();
    const start = new Date();
    
    if (preset === 'today') {
        // Start and end are today
    } else if (preset === 'week') {
        start.setDate(end.getDate() - 7);
    } else if (preset === 'month') {
        start.setMonth(end.getMonth() - 1);
    } else if (preset === 'all') {
        setStartDate('');
        setEndDate('');
        return;
    }
    setStartDate(start.toISOString().split('T')[0]);
    setEndDate(end.toISOString().split('T')[0]);
  };

  const handleResetFilters = () => {
    setFilter('');
    setTeacherFilter('');
    setCategoryFilter('');
    setClassroomFilter('');
    setGradeFilter('');
    setStartDate('');
    setEndDate('');
    setActivePreset(null);
  };

  const filteredIncidents = useMemo(() => {
      return incidents.filter(incident => {
          const matchesStudent = filter === '' || incident.studentName.toLowerCase().includes(filter.toLowerCase());
          const matchesTeacher = teacherFilter === '' || incident.reportedBy === teacherFilter;
          const matchesCategory = categoryFilter === '' || incident.category === categoryFilter;
          const matchesGrade = gradeFilter === '' || incident.grade === gradeFilter;
          const matchesClassroom = classroomFilter === '' || incident.classroom === classroomFilter;
          const matchesSearch = searchTerm === '' || 
              incident.studentName.toLowerCase().includes(searchTerm.toLowerCase()) || 
              incident.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
              incident.category.toLowerCase().includes(searchTerm.toLowerCase());
          
          let matchesDate = true;
          if (startDate && endDate) {
              matchesDate = incident.date >= startDate && incident.date <= endDate;
          }

          return matchesStudent && matchesTeacher && matchesCategory && matchesGrade && matchesClassroom && matchesSearch && matchesDate;
      }).sort((a, b) => {
          let comparison = 0;
          switch (sortBy) {
              case 'date':
                  comparison = new Date(a.date).getTime() - new Date(b.date).getTime();
                  break;
              case 'student':
                  comparison = a.studentName.localeCompare(b.studentName);
                  break;
              case 'classroom':
                  const gradeA = a.grade || '';
                  const gradeB = b.grade || '';
                  // Compare grades first
                  const gradeComp = gradeA.localeCompare(gradeB, undefined, { numeric: true });
                  if (gradeComp !== 0) {
                      comparison = gradeComp;
                  } else {
                      // Compare classrooms if grades are equal
                      comparison = (a.classroom || '').localeCompare(b.classroom || '', undefined, { numeric: true });
                  }
                  break;
              default:
                  comparison = 0;
          }
          return sortOrder === 'asc' ? comparison : -comparison;
      });
  }, [incidents, filter, teacherFilter, categoryFilter, gradeFilter, classroomFilter, searchTerm, startDate, endDate, sortBy, sortOrder]);

  // Pagination
  const totalPages = Math.ceil(filteredIncidents.length / itemsPerPage);
  const paginatedIncidents = filteredIncidents.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  // Action Handlers
  const handleAnalyze = async (studentName: string) => {
    setSelectedStudent(studentName);
    setAnalysisModalOpen(true);
    setAnalysisLoading(true);
    setAnalysisResult(null);
    setAnalysisError(null);

    const studentIncidents = incidents.filter(i => i.studentName === studentName);
    
    try {
        const result = await analyzeStudentBehavior(studentName, studentIncidents);
        setAnalysisResult(result);
    } catch (err) {
        if (err instanceof Error) setAnalysisError(err.message);
        else setAnalysisError("Error desconocido al analizar.");
    } finally {
        setAnalysisLoading(false);
    }
  };

  const handleDelete = (id: string) => {
      setIncidentToDelete(id);
      setConfirmModalOpen(true);
  };

  const confirmDelete = () => {
      if (incidentToDelete) {
          deleteIncident(incidentToDelete);
          addNotification("Incidencia eliminada.", "success");
      }
      setConfirmModalOpen(false);
      setIncidentToDelete(null);
  };

  const handleEdit = (incident: Incident) => {
      setEditingIncident(incident);
  };

  const saveEdit = (updated: Incident) => {
      updateIncident(updated);
      setEditingIncident(null);
      addNotification("Incidencia actualizada.", "success");
  };

  const toggleSortOrder = () => {
      setSortOrder(prev => prev === 'asc' ? 'desc' : 'asc');
  };

  if (loading) return <div className="flex justify-center py-20"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div></div>;

  return (
    <div className="space-y-6">
        
        {/* Filters Panel */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-4 gap-4">
                 <h2 className="text-lg font-bold text-gray-800 flex items-center gap-2">
                    <ListIcon className="w-5 h-5 text-primary" />
                    Filtros de Búsqueda
                 </h2>
                 <div className="flex gap-2">
                    {['today', 'week', 'month', 'all'].map(preset => (
                        <button
                            key={preset}
                            onClick={() => handlePresetChange(preset)}
                            className={`px-3 py-1.5 text-xs font-medium rounded-full transition-colors ${activePreset === preset ? 'bg-primary text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}
                        >
                            {preset === 'today' ? 'Hoy' : preset === 'week' ? '7 Días' : preset === 'month' ? 'Este Mes' : 'Todo'}
                        </button>
                    ))}
                 </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <input 
                    type="text" 
                    placeholder="Filtrar por nombre..." 
                    value={filter} 
                    onChange={(e) => setFilter(e.target.value)}
                    className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-accent/20 focus:border-accent transition-all"
                />
                
                <FilterSelect 
                    icon={UsersIcon} 
                    value={teacherFilter} 
                    onChange={setTeacherFilter} 
                    options={uniqueTeachers} 
                    placeholder="Todos los Docentes" 
                />

                <FilterSelect 
                    icon={UsersIcon} 
                    value={gradeFilter} 
                    onChange={setGradeFilter} 
                    options={uniqueGrades} 
                    placeholder="Todos los Grados" 
                />
                
                <FilterSelect 
                    icon={UsersIcon} 
                    value={classroomFilter} 
                    onChange={setClassroomFilter} 
                    options={uniqueClassrooms} 
                    placeholder="Todos los Salones" 
                />

                <FilterSelect 
                    icon={ListIcon} 
                    value={categoryFilter} 
                    onChange={setCategoryFilter} 
                    options={Object.values(IncidentCategory)} 
                    placeholder="Todas las Categorías" 
                />

                <div className="sm:col-span-2 lg:col-span-1 grid grid-cols-2 gap-2">
                     <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} className="w-full px-2 py-2.5 bg-white border border-gray-200 rounded-lg text-xs outline-none focus:border-accent text-gray-600" />
                     <input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} className="w-full px-2 py-2.5 bg-white border border-gray-200 rounded-lg text-xs outline-none focus:border-accent text-gray-600" />
                </div>

                <div className="sm:col-span-2 lg:col-span-2 flex justify-end">
                    {/* Placeholder for alignment */}
                </div>
                
                <button onClick={handleResetFilters} className="w-full py-2.5 text-sm text-red-500 hover:bg-red-50 rounded-lg transition-colors border border-transparent hover:border-red-100 font-medium">
                    Limpiar Filtros
                </button>
            </div>
        </div>

        {/* Results Info & Sort */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center px-2 gap-3">
            <div className="flex flex-wrap items-center gap-2">
                <p className="text-sm text-gray-500">
                    Mostrando <span className="font-bold text-gray-800">{paginatedIncidents.length}</span> de <span className="font-bold text-gray-800">{filteredIncidents.length}</span> registros
                </p>
                {searchTerm && <span className="text-xs bg-yellow-100 text-yellow-800 px-2 py-1 rounded-full">Búsqueda: "{searchTerm}"</span>}
            </div>
            
            {/* Sorting Controls */}
            <div className="flex items-center gap-2 bg-white border border-gray-200 rounded-lg p-1 shadow-sm">
                <span className="text-xs font-medium text-gray-500 pl-2">Ordenar por:</span>
                <select 
                    value={sortBy} 
                    onChange={(e) => setSortBy(e.target.value as any)} 
                    className="text-xs font-semibold text-gray-700 bg-transparent border-none focus:ring-0 cursor-pointer"
                >
                    <option value="date">Fecha</option>
                    <option value="student">Estudiante</option>
                    <option value="classroom">Grado/Salón</option>
                </select>
                <div className="h-4 w-px bg-gray-200 mx-1"></div>
                <button onClick={toggleSortOrder} className="p-1 hover:bg-gray-100 rounded transition-colors" title={sortOrder === 'asc' ? 'Ascendente' : 'Descendente'}>
                    <ChevronDownIcon className={`w-3 h-3 text-gray-500 transition-transform ${sortOrder === 'asc' ? 'rotate-180' : ''}`} />
                </button>
            </div>
        </div>

        {/* Incidents Grid */}
        <div className="grid grid-cols-1 gap-4">
            {paginatedIncidents.map(incident => (
                <IncidentCard 
                    key={incident.id} 
                    incident={incident} 
                    onAnalyze={handleAnalyze} 
                    onEdit={handleEdit} 
                    onDelete={handleDelete}
                />
            ))}
            
            {paginatedIncidents.length === 0 && (
                <div className="text-center py-16 bg-white rounded-xl border border-dashed border-gray-300">
                    <div className="bg-gray-50 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                        <ListIcon className="w-8 h-8 text-gray-300" />
                    </div>
                    <h3 className="text-lg font-medium text-gray-900">No se encontraron incidencias</h3>
                    <p className="text-gray-500 mt-1">Intenta ajustar los filtros de búsqueda.</p>
                    <button onClick={handleResetFilters} className="mt-4 text-primary font-medium hover:underline">Restablecer todo</button>
                </div>
            )}
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
            <div className="flex justify-center gap-2 mt-8">
                <button 
                    onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                    disabled={currentPage === 1}
                    className="p-2 rounded-lg border border-gray-200 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                    <ChevronLeftIcon className="w-5 h-5 text-gray-600" />
                </button>
                <div className="flex items-center gap-1 px-2">
                    {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                        // Simple logic to show window of pages around current
                        let pNum = i + 1;
                        if (totalPages > 5 && currentPage > 3) {
                            pNum = currentPage - 2 + i;
                        }
                        if (pNum > totalPages) return null;

                        return (
                            <button
                                key={pNum}
                                onClick={() => setCurrentPage(pNum)}
                                className={`w-8 h-8 rounded-lg text-sm font-medium transition-all ${currentPage === pNum ? 'bg-primary text-white shadow-sm' : 'text-gray-600 hover:bg-gray-100'}`}
                            >
                                {pNum}
                            </button>
                        );
                    })}
                </div>
                <button 
                    onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                    disabled={currentPage === totalPages}
                    className="p-2 rounded-lg border border-gray-200 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                    <ChevronRightIcon className="w-5 h-5 text-gray-600" />
                </button>
            </div>
        )}

        {/* --- MODALS --- */}

        {/* Edit Modal */}
        {editingIncident && (
            <div className="fixed inset-0 bg-gray-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-in fade-in duration-200">
                <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl overflow-hidden max-h-[90vh] flex flex-col">
                    <div className="p-4 border-b border-gray-100 flex justify-between items-center bg-gray-50">
                        <h3 className="font-bold text-gray-800 flex items-center gap-2">
                            <PencilIcon className="w-5 h-5 text-primary" />
                            Editar Incidencia
                        </h3>
                        <button onClick={() => setEditingIncident(null)} className="text-gray-400 hover:text-gray-600">
                            <CloseIcon className="w-5 h-5" />
                        </button>
                    </div>
                    <div className="p-6 overflow-y-auto">
                        <EditIncidentForm 
                            incident={editingIncident} 
                            onSave={saveEdit} 
                            onCancel={() => setEditingIncident(null)} 
                            existingStudents={uniqueStudents}
                            existingTeachers={uniqueTeachers}
                        />
                    </div>
                </div>
            </div>
        )}

        {/* Analysis Modal */}
        {isAnalysisModalOpen && (
            <div className="fixed inset-0 bg-gray-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-in fade-in duration-200">
                <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl overflow-hidden max-h-[90vh] flex flex-col">
                    <div className="p-4 border-b border-gray-100 flex justify-between items-center bg-gradient-to-r from-blue-600 to-indigo-700 text-white">
                        <h3 className="font-bold flex items-center gap-2">
                            <SparklesIcon className="w-5 h-5" />
                            Análisis con IA: {selectedStudent}
                        </h3>
                        <button onClick={() => setAnalysisModalOpen(false)} className="text-white/70 hover:text-white">
                            <CloseIcon className="w-5 h-5" />
                        </button>
                    </div>
                    
                    <div className="p-6 overflow-y-auto">
                        {isAnalysisLoading ? (
                            <div className="flex flex-col items-center py-8">
                                <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary mb-3"></div>
                                <p className="text-gray-500 text-sm animate-pulse">Analizando patrones de comportamiento...</p>
                            </div>
                        ) : analysisError ? (
                            <div className="p-4 bg-red-50 text-red-700 rounded-lg border border-red-200">
                                <strong>Error:</strong> {analysisError}
                            </div>
                        ) : analysisResult ? (
                            <div className="space-y-6">
                                <div>
                                    <h4 className="text-sm font-bold text-gray-500 uppercase tracking-wider mb-2">Resumen de Conducta</h4>
                                    <div className="p-4 bg-blue-50 rounded-lg border border-blue-100 text-gray-700 leading-relaxed">
                                        {formatText(analysisResult.summary)}
                                    </div>
                                </div>
                                
                                <div>
                                    <h4 className="text-sm font-bold text-gray-500 uppercase tracking-wider mb-2">Estrategias Sugeridas</h4>
                                    <ul className="space-y-3">
                                        {analysisResult.suggestions.map((sug, idx) => (
                                            <li key={idx} className="flex items-start gap-3 p-3 bg-white border border-gray-100 rounded-lg shadow-sm">
                                                <div className="bg-green-100 p-1 rounded-full mt-0.5">
                                                    <SparklesIcon className="w-4 h-4 text-green-600" />
                                                </div>
                                                <span className="text-gray-700 text-sm">{formatText(sug)}</span>
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            </div>
                        ) : null}
                    </div>
                </div>
            </div>
        )}

        {/* Delete Confirmation Modal */}
        {isConfirmModalOpen && (
             <div className="fixed inset-0 bg-gray-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-in fade-in duration-200">
                <div className="bg-white rounded-xl shadow-xl w-full max-w-sm p-6 text-center">
                    <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                        <TrashIcon className="w-6 h-6 text-red-600" />
                    </div>
                    <h3 className="text-lg font-bold text-gray-900 mb-2">¿Eliminar registro?</h3>
                    <p className="text-gray-500 text-sm mb-6">Esta acción no se puede deshacer.</p>
                    <div className="flex gap-3 justify-center">
                        <button onClick={() => setConfirmModalOpen(false)} className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg font-medium hover:bg-gray-200 transition-colors">Cancelar</button>
                        <button onClick={confirmDelete} className="px-4 py-2 bg-red-600 text-white rounded-lg font-medium hover:bg-red-700 transition-colors">Sí, Eliminar</button>
                    </div>
                </div>
             </div>
        )}
    </div>
  );
};

export default IncidentList;
