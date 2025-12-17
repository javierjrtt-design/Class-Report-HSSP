
import React, { useState, useMemo, useEffect } from 'react';
import { useIncidents } from '../hooks/useIncidents';
import { useNotification } from '../hooks/useNotification';
import { Incident, POSITIVE_CATEGORIES, IncidentCategory } from '../types';
import TrophyIcon from './icons/TrophyIcon';
import StarIcon from './icons/StarIcon';
import UsersIcon from './icons/UsersIcon';
import MedalIcon from './icons/MedalIcon';
import GoldMedalIcon from './icons/GoldMedalIcon';
import SilverMedalIcon from './icons/SilverMedalIcon';
import FireIcon from './icons/FireIcon';
import SearchIcon from './icons/SearchIcon';
import CheckCircleIcon from './icons/CheckCircleIcon';
import TrendingUpIcon from './icons/TrendingUpIcon';
import HeartIcon from './icons/HeartIcon';
import CrownIcon from './icons/CrownIcon';
import LaurelWreathIcon from './icons/LaurelWreathIcon';
import PencilIcon from './icons/PencilIcon';
import CloseIcon from './icons/CloseIcon';
import PhotoIcon from './icons/PhotoIcon';
import TrashIcon from './icons/TrashIcon';
import GiftIcon from './icons/GiftIcon';
import ChevronDownIcon from './icons/ChevronDownIcon';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend } from 'recharts';

// --- TYPES & CONFIG ---

type BadgeCategory = 'Hitos' | 'Liderazgo' | 'Valores' | 'Académico';

interface Badge {
    id: string;
    title: string;
    description: string;
    icon: React.ReactNode;
    color: string;
    category: BadgeCategory;
    condition: (positiveIncidents: Incident[], allIncidents: Incident[]) => boolean;
    getProgress: (positiveIncidents: Incident[], allIncidents: Incident[]) => number; // Returns 0-100
    getMeta?: (positiveIncidents: Incident[], allIncidents: Incident[]) => { current: number; target: number; unit: string };
}

interface Redemption {
    id: string;
    studentName: string;
    rewardId: number;
    title: string;
    cost: number;
    date: string;
}

interface BadgeOverride {
    unlocked?: boolean;
    progress?: number;
}

type BadgeOverrides = Record<string, Record<string, BadgeOverride>>; // { studentName: { badgeId: override } }

// --- POINT SYSTEM CONFIGURATION ---
const CATEGORY_POINTS: Record<string, number> = {
    [IncidentCategory.POSITIVE_BEHAVIOR]: 1,
    [IncidentCategory.PARTICIPATION]: 1,
    [IncidentCategory.COLLABORATION]: 2,
    [IncidentCategory.LEADERSHIP]: 3,
    [IncidentCategory.EXEMPLARY_COMPLIANCE]: 2,
    [IncidentCategory.RESILIENCE]: 3,
    [IncidentCategory.INTEGRITY]: 3,
    [IncidentCategory.INCLUSION]: 3,
};

const getPointsForCategory = (category: string) => CATEGORY_POINTS[category] || 1;

// Helper to calculate streak ignoring weekends
const calculateStreak = (incidents: Incident[]) => {
    if (incidents.length === 0) return 0;
    
    // Unique dates (YYYY-MM-DD) sorted ascending
    const dates = [...new Set(incidents.map(i => i.date.split('T')[0]))].sort();
    
    let maxStreak = 1;
    let currentStreak = 1;

    for (let i = 1; i < dates.length; i++) {
        // Create dates at midnight to ensure diffDays calculation is accurate based on calendar days
        const prev = new Date(dates[i-1] + 'T00:00:00');
        const curr = new Date(dates[i] + 'T00:00:00');
        
        const diffTime = curr.getTime() - prev.getTime();
        const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24)); 

        if (diffDays === 1) {
            currentStreak++;
        } else {
            // Check if the gap consists ONLY of weekends
            let isGapOnlyWeekends = true;
            
            // Iterate through the days between prev and curr
            for (let j = 1; j < diffDays; j++) {
                const intermediate = new Date(prev);
                intermediate.setDate(intermediate.getDate() + j);
                const day = intermediate.getDay(); // 0 is Sunday, 6 is Saturday
                
                if (day !== 0 && day !== 6) { 
                    isGapOnlyWeekends = false;
                    break;
                }
            }

            if (isGapOnlyWeekends && diffDays > 0) {
                currentStreak++;
            } else {
                maxStreak = Math.max(maxStreak, currentStreak);
                currentStreak = 1;
            }
        }
    }
    maxStreak = Math.max(maxStreak, currentStreak);
    return maxStreak;
};

const getMaxStreak = (incidents: Incident[]): number => {
    return calculateStreak(incidents);
};

const checkStreak = (incidents: Incident[], daysRequired: number): boolean => {
    return calculateStreak(incidents) >= daysRequired;
};

// Helper to estimate the date a badge was earned based on incident history
const getBadgeEarnedDate = (badgeId: string, allPositives: Incident[]): string | undefined => {
    // Sort chronologically ascending
    const sorted = [...allPositives].sort((a,b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    
    // Helper sub-filters
    const leadership = sorted.filter(i => i.category === IncidentCategory.LEADERSHIP);
    const collaboration = sorted.filter(i => i.category === IncidentCategory.COLLABORATION);
    const academic = sorted.filter(i => [IncidentCategory.PARTICIPATION, IncidentCategory.EXEMPLARY_COMPLIANCE].includes(i.category));
    const compliance = sorted.filter(i => i.category === IncidentCategory.EXEMPLARY_COMPLIANCE);
    
    switch(badgeId) {
        case 'first_step': return sorted[0]?.date;
        case 'bronze_star': return sorted[4]?.date; // 5th item (index 4)
        case 'silver_star': return sorted[14]?.date; // 15th item
        case 'gold_star': return sorted[29]?.date; // 30th item
        case 'platinum_star': return sorted[49]?.date; // 50th item
        case 'diamond_star': return sorted[99]?.date; // 100th item
        
        case 'leader': return leadership[2]?.date; // 3rd leadership
        case 'helper': return collaboration[2]?.date; // 3rd collaboration
        case 'academic': return academic[4]?.date; // 5th academic
        case 'exemplary_behavior': return compliance[2]?.date; // 3rd compliance
        
        case 'peacemaker': return sorted.find(i => [IncidentCategory.INTEGRITY, IncidentCategory.INCLUSION].includes(i.category))?.date;
        case 'resilient': return sorted.find(i => i.category === IncidentCategory.RESILIENCE)?.date;
        
        case 'exemplary_student': return sorted[sorted.length - 1]?.date; 
        
        default: return undefined;
    }
};

const BADGES_CONFIG: Badge[] = [
    {
        id: 'first_step',
        title: 'Primer Paso',
        description: 'Recibió su primer mérito escolar.',
        icon: <StarIcon className="w-6 h-6" />,
        color: 'bg-yellow-100 text-yellow-600 border-yellow-200',
        category: 'Hitos',
        condition: (pos) => pos.length >= 1,
        getProgress: (pos) => Math.min(100, (pos.length / 1) * 100),
        getMeta: (pos) => ({ current: pos.length, target: 1, unit: 'incidencia' })
    },
    {
        id: 'exemplary_student',
        title: 'Estudiante Ejemplar',
        description: 'Mantuvo una racha de 10 días consecutivos.',
        icon: <StarIcon className="w-6 h-6" />,
        color: 'bg-indigo-100 text-indigo-700 border-indigo-300 ring-2 ring-indigo-500/20',
        category: 'Hitos',
        condition: (pos) => checkStreak(pos, 10),
        getProgress: (pos) => Math.min(100, (getMaxStreak(pos) / 10) * 100),
        getMeta: (pos) => ({ current: getMaxStreak(pos), target: 10, unit: 'días racha' })
    },
    {
        id: 'exemplary_behavior',
        title: 'Comportamiento Ejemplar',
        description: 'Reconocido 3+ veces por Cumplimiento Ejemplar.',
        icon: <LaurelWreathIcon className="w-6 h-6" />,
        color: 'bg-teal-100 text-teal-700 border-teal-200 ring-2 ring-teal-500/20',
        category: 'Valores',
        condition: (pos) => pos.filter(i => i.category === IncidentCategory.EXEMPLARY_COMPLIANCE).length >= 3,
        getProgress: (pos) => Math.min(100, (pos.filter(i => i.category === IncidentCategory.EXEMPLARY_COMPLIANCE).length / 3) * 100),
        getMeta: (pos) => ({ current: pos.filter(i => i.category === IncidentCategory.EXEMPLARY_COMPLIANCE).length, target: 3, unit: 'incidencias' })
    },
    {
        id: 'bronze_star',
        title: 'Estudiante Bronce',
        description: 'Acumuló 5 incidencias positivas.',
        icon: <MedalIcon className="w-6 h-6" />,
        color: 'bg-orange-100 text-orange-700 border-orange-200',
        category: 'Hitos',
        condition: (pos) => pos.length >= 5,
        getProgress: (pos) => Math.min(100, (pos.length / 5) * 100),
        getMeta: (pos) => ({ current: pos.length, target: 5, unit: 'incidencias' })
    },
    {
        id: 'silver_star',
        title: 'Estudiante Plata',
        description: 'Acumuló 15 incidencias positivas.',
        icon: <SilverMedalIcon className="w-6 h-6" />,
        color: 'bg-gray-100 text-gray-600 border-gray-300',
        category: 'Hitos',
        condition: (pos) => pos.length >= 15,
        getProgress: (pos) => Math.min(100, (pos.length / 15) * 100),
        getMeta: (pos) => ({ current: pos.length, target: 15, unit: 'incidencias' })
    },
    {
        id: 'gold_star',
        title: 'Estudiante Oro',
        description: 'Alcanzó 30 incidencias positivas.',
        icon: <GoldMedalIcon className="w-6 h-6" />,
        color: 'bg-yellow-50 text-yellow-600 border-yellow-300 ring-2 ring-yellow-400/20',
        category: 'Hitos',
        condition: (pos) => pos.length >= 30,
        getProgress: (pos) => Math.min(100, (pos.length / 30) * 100),
        getMeta: (pos) => ({ current: pos.length, target: 30, unit: 'incidencias' })
    },
    {
        id: 'platinum_star',
        title: 'Estudiante Platino',
        description: 'Excelencia sostenida: 50 méritos.',
        icon: <MedalIcon className="w-6 h-6" />,
        color: 'bg-indigo-50 text-indigo-600 border-indigo-200 ring-2 ring-indigo-400/20',
        category: 'Hitos',
        condition: (pos) => pos.length >= 50,
        getProgress: (pos) => Math.min(100, (pos.length / 50) * 100),
        getMeta: (pos) => ({ current: pos.length, target: 50, unit: 'incidencias' })
    },
    {
        id: 'diamond_star',
        title: 'Estudiante Diamante',
        description: 'Leyenda escolar: 100 méritos.',
        icon: <TrophyIcon className="w-6 h-6" />,
        color: 'bg-cyan-50 text-cyan-600 border-cyan-200 ring-4 ring-cyan-400/20',
        category: 'Hitos',
        condition: (pos) => pos.length >= 100,
        getProgress: (pos) => Math.min(100, (pos.length / 100) * 100),
        getMeta: (pos) => ({ current: pos.length, target: 100, unit: 'incidencias' })
    },
    {
        id: 'leader',
        title: 'Líder Nato',
        description: 'Reconocido 3+ veces por Liderazgo.',
        icon: <UsersIcon className="w-6 h-6" />,
        color: 'bg-blue-100 text-blue-600 border-blue-200',
        category: 'Liderazgo',
        condition: (pos) => pos.filter(i => i.category === IncidentCategory.LEADERSHIP).length >= 3,
        getProgress: (pos) => Math.min(100, (pos.filter(i => i.category === IncidentCategory.LEADERSHIP).length / 3) * 100),
        getMeta: (pos) => ({ current: pos.filter(i => i.category === IncidentCategory.LEADERSHIP).length, target: 3, unit: 'liderazgo' })
    },
    {
        id: 'helper',
        title: 'Gran Colaborador',
        description: 'Reconocido 3+ veces por Colaboración.',
        icon: <CheckCircleIcon className="w-6 h-6" />,
        color: 'bg-green-100 text-green-600 border-green-200',
        category: 'Liderazgo',
        condition: (pos) => pos.filter(i => i.category === IncidentCategory.COLLABORATION).length >= 3,
        getProgress: (pos) => Math.min(100, (pos.filter(i => i.category === IncidentCategory.COLLABORATION).length / 3) * 100),
        getMeta: (pos) => ({ current: pos.filter(i => i.category === IncidentCategory.COLLABORATION).length, target: 3, unit: 'colaboración' })
    },
    {
        id: 'peacemaker',
        title: 'Promotor de Paz',
        description: 'Reconocido por Integridad o Inclusión.',
        icon: <HeartIcon className="w-6 h-6" />,
        color: 'bg-pink-100 text-pink-600 border-pink-200',
        category: 'Valores',
        condition: (pos) => pos.some(i => [IncidentCategory.INTEGRITY, IncidentCategory.INCLUSION].includes(i.category)),
        getProgress: (pos) => Math.min(100, pos.filter(i => [IncidentCategory.INTEGRITY, IncidentCategory.INCLUSION].includes(i.category)).length > 0 ? 100 : 0),
        getMeta: (pos) => ({ current: pos.filter(i => [IncidentCategory.INTEGRITY, IncidentCategory.INCLUSION].includes(i.category)).length, target: 1, unit: 'valores' })
    },
    {
        id: 'resilient',
        title: 'Espíritu Resiliente',
        description: 'Reconocido por Superación/Resiliencia.',
        icon: <FireIcon className="w-6 h-6" />,
        color: 'bg-red-100 text-red-600 border-red-200',
        category: 'Valores',
        condition: (pos) => pos.some(i => i.category === IncidentCategory.RESILIENCE),
        getProgress: (pos) => Math.min(100, pos.filter(i => i.category === IncidentCategory.RESILIENCE).length > 0 ? 100 : 0),
        getMeta: (pos) => ({ current: pos.filter(i => i.category === IncidentCategory.RESILIENCE).length, target: 1, unit: 'resiliencia' })
    },
    {
        id: 'academic',
        title: 'Excelencia Académica',
        description: '5+ reconocimientos por Participación o Cumplimiento.',
        icon: <TrophyIcon className="w-6 h-6" />,
        color: 'bg-purple-100 text-purple-600 border-purple-200',
        category: 'Académico',
        condition: (pos) => pos.filter(i => [IncidentCategory.PARTICIPATION, IncidentCategory.EXEMPLARY_COMPLIANCE].includes(i.category)).length >= 5,
        getProgress: (pos) => Math.min(100, (pos.filter(i => [IncidentCategory.PARTICIPATION, IncidentCategory.EXEMPLARY_COMPLIANCE].includes(i.category)).length / 5) * 100),
        getMeta: (pos) => ({ current: pos.filter(i => [IncidentCategory.PARTICIPATION, IncidentCategory.EXEMPLARY_COMPLIANCE].includes(i.category)).length, target: 5, unit: 'logros' })
    }
];

const REWARDS_CATALOG = [
    { id: 1, title: 'Diploma de Honor', cost: 10, description: 'Certificado oficial de mérito académico.' },
    { id: 2, title: '5 Min. Recreo Extra', cost: 5, description: 'Tiempo libre adicional para toda la clase.' },
    { id: 3, title: 'Lápiz/Bolígrafo Especial', cost: 3, description: 'Material escolar premium.' },
    { id: 4, title: 'Pase de Tarea', cost: 15, description: 'Exención de una tarea pequeña.' },
    { id: 5, title: 'Almuerzo con Director', cost: 25, description: 'Mesa reservada especial.' },
    { id: 6, title: 'Ayudante del Día', cost: 8, description: 'Rol de liderazgo en el aula.' },
];

const RewardsSystem: React.FC = () => {
    const { incidents, students, updateStudentProfile } = useIncidents();
    const { addNotification } = useNotification();
    const [selectedStudent, setSelectedStudent] = useState<string>('');
    const [searchQuery, setSearchQuery] = useState('');
    
    // --- FILTERS STATE ---
    const [badgeFilter, setBadgeFilter] = useState<BadgeCategory | 'Todos'>('Todos');

    // --- EXPANDED BADGE STATE ---
    const [expandedBadgeId, setExpandedBadgeId] = useState<string | null>(null);

    // --- CUSTOM ICONS STATE ---
    const [customIcons, setCustomIcons] = useState<Record<string, string>>({});

    // --- REDEMPTION STATE ---
    const [redemptions, setRedemptions] = useState<Redemption[]>([]);
    
    // --- OVERRIDES STATE ---
    const [overrides, setOverrides] = useState<BadgeOverrides>({});
    const [isEditMode, setIsEditMode] = useState(false);

    // --- ANIMATION STATE ---
    const [animatingBalance, setAnimatingBalance] = useState(false);
    const [redeemedRewardId, setRedeemedRewardId] = useState<number | null>(null);

    // Load custom icons, redemptions, and overrides from localStorage
    useEffect(() => {
        try {
            const storedIcons = localStorage.getItem('customBadgeIcons');
            if (storedIcons) setCustomIcons(JSON.parse(storedIcons));
            
            const storedRedemptions = localStorage.getItem('student_redemptions');
            if (storedRedemptions) setRedemptions(JSON.parse(storedRedemptions));

            const storedOverrides = localStorage.getItem('badge_overrides');
            if (storedOverrides) setOverrides(JSON.parse(storedOverrides));
        } catch (e) {
            console.error("Failed to load local storage data", e);
        }
    }, []);

    // --- EDIT PROFILE STATE ---
    const [isEditing, setIsEditing] = useState(false);
    const [editForm, setEditForm] = useState({ name: '', grade: '', classroom: '' });

    // --- GLOBAL STATS ---
    const positiveIncidents = useMemo(() => incidents.filter(inc => POSITIVE_CATEGORIES.includes(inc.category)), [incidents]);
    
    // Calculate leaderboard logic (Based on Points now, not just count)
    const studentLeaderboard = useMemo(() => {
        const points = positiveIncidents.reduce((acc, curr) => {
            const pts = getPointsForCategory(curr.category);
            acc[curr.studentName] = (acc[curr.studentName] || 0) + pts;
            return acc;
        }, {} as Record<string, number>);

        return Object.entries(points)
            .map(([name, count]) => {
                const lastInc = positiveIncidents.find(i => i.studentName === name);
                return { name, count: count as number, grade: lastInc?.grade || '-', classroom: lastInc?.classroom || '-' };
            })
            .sort((a, b) => b.count - a.count)
            .slice(0, 5);
    }, [positiveIncidents]);

    // --- SELECTED STUDENT LOGIC ---
    const studentProfile = useMemo(() => {
        if (!selectedStudent) return null;

        const allStudentIncidents = incidents.filter(i => i.studentName === selectedStudent);
        const positives = allStudentIncidents.filter(i => POSITIVE_CATEGORIES.includes(i.category));
        const negatives = allStudentIncidents.filter(i => !POSITIVE_CATEGORIES.includes(i.category));
        
        const studentOverrides = overrides[selectedStudent] || {};

        const earnedBadges = BADGES_CONFIG.filter(badge => {
            const ov = studentOverrides[badge.id];
            // If explicit unlock status is set, use it. Otherwise use condition.
            if (ov?.unlocked !== undefined) return ov.unlocked;
            return badge.condition(positives, allStudentIncidents);
        });
        
        // Find next level badge for progress bar (Based on count of badges/incidents mostly for unlocking structure)
        const levelBadges = ['first_step', 'exemplary_student', 'bronze_star', 'silver_star', 'gold_star', 'platinum_star', 'diamond_star'];
        const nextBadgeId = levelBadges.find(id => !earnedBadges.some(b => b.id === id));
        const nextBadge = BADGES_CONFIG.find(b => b.id === nextBadgeId);
        
        // Calculate progress to next badge (Badge milestones are based on Count, not Points)
        let progress = 100;
        let target = 0;
        if (nextBadgeId === 'first_step') target = 1;
        else if (nextBadgeId === 'exemplary_student') target = 10;
        else if (nextBadgeId === 'bronze_star') target = 5;
        else if (nextBadgeId === 'silver_star') target = 15;
        else if (nextBadgeId === 'gold_star') target = 30;
        else if (nextBadgeId === 'platinum_star') target = 50;
        else if (nextBadgeId === 'diamond_star') target = 100;

        if (target > 0) {
             if (nextBadgeId === 'exemplary_student') {
                progress = Math.min(100, (getMaxStreak(positives) / target) * 100);
             } else {
                progress = Math.min(100, (positives.length / target) * 100);
             }
        }

        // Apply override progress for next badge if exists
        if (nextBadgeId && studentOverrides[nextBadgeId]?.progress !== undefined) {
            progress = Math.min(100, studentOverrides[nextBadgeId]!.progress!);
        }

        // Map of progress for all badges (for manual setting display)
        const badgeProgressMap: Record<string, number> = {};
        BADGES_CONFIG.forEach(b => {
            if (studentOverrides[b.id]?.progress !== undefined) {
                badgeProgressMap[b.id] = studentOverrides[b.id]!.progress!;
            } else if (b.getProgress) {
                badgeProgressMap[b.id] = b.getProgress(positives, allStudentIncidents);
            } else {
                badgeProgressMap[b.id] = 0;
            }
        });

        // --- ECONOMY LOGIC ---
        const studentRedemptions = redemptions.filter(r => r.studentName === selectedStudent);
        
        // Calculate total points based on category weights
        const totalPoints = positives.reduce((acc, curr) => acc + getPointsForCategory(curr.category), 0);
        
        const spentPoints = studentRedemptions.reduce((acc, curr) => acc + curr.cost, 0);
        const availableBalance = totalPoints - spentPoints;
        
        // Combine history (Earned points and Spent points)
        const historyItems = [
            ...positives.map(p => ({
                id: p.id,
                title: `Mérito: ${p.category}`,
                date: p.date,
                amount: getPointsForCategory(p.category),
                type: 'earn' as const
            })),
            ...studentRedemptions.map(r => ({
                id: r.id,
                title: `Canje: ${r.title}`,
                date: r.date,
                amount: -r.cost,
                type: 'spend' as const
            }))
        ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

        return {
            total: allStudentIncidents.length,
            positives,
            negatives,
            allStudentIncidents,
            earnedBadges,
            balance: positives.length - negatives.length,
            nextBadge,
            progressToNext: progress,
            badgeProgressMap,
            target,
            totalPoints,
            spentPoints,
            availableBalance,
            history: historyItems
        };
    }, [incidents, selectedStudent, redemptions, overrides]);

    // --- CHART DATA LOGIC: Dual Accumulation ---
    const progressData = useMemo(() => {
        if (!selectedStudent) return [];
        // Combine and sort all incidents
        const sorted = incidents
            .filter(i => i.studentName === selectedStudent)
            .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
            
        let accPoints = 0;
        let accNegative = 0;
        const result: { date: string; merits: number; demerits: number; desc: string }[] = [];
        
        // Map to data points with cumulative sums, grouping by date
        sorted.forEach(inc => {
             const isPositive = POSITIVE_CATEGORIES.includes(inc.category);
             if (isPositive) {
                 accPoints += getPointsForCategory(inc.category);
             } else {
                 accNegative++;
             }
             
             const dateStr = new Date(inc.date).toLocaleDateString('es-ES', { month: 'short', day: 'numeric' });
             const lastEntry = result[result.length - 1];

             if (lastEntry && lastEntry.date === dateStr) {
                 lastEntry.merits = accPoints;
                 lastEntry.demerits = accNegative;
                 lastEntry.desc = inc.category;
             } else {
                 result.push({
                     date: dateStr,
                     merits: accPoints,
                     demerits: accNegative,
                     desc: inc.category
                 });
             }
        });
        
        return result;
    }, [incidents, selectedStudent]);

    // Filter unique students for dropdown
    const uniqueStudents = useMemo(() => {
        const names = new Set([...incidents.map(i => i.studentName), ...students.map(s => s.name)]);
        return Array.from(names).sort().filter(n => n.toLowerCase().includes(searchQuery.toLowerCase()));
    }, [incidents, students, searchQuery]);

    // --- HANDLERS ---
    const handleEditClick = () => {
        // Find current info from student record OR latest incident
        const studentRecord = students.find(s => s.name === selectedStudent);
        const lastIncident = incidents.filter(i => i.studentName === selectedStudent).sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime())[0];
        
        setEditForm({
            name: selectedStudent,
            grade: studentRecord?.grade || lastIncident?.grade || '',
            classroom: studentRecord?.classroom || lastIncident?.classroom || ''
        });
        setIsEditing(true);
    };

    const handleSaveProfile = (e: React.FormEvent) => {
        e.preventDefault();
        if(!editForm.name.trim()) return;
        
        updateStudentProfile(selectedStudent, editForm);
        
        // Update local selection if name changed
        if (selectedStudent !== editForm.name) {
            setSelectedStudent(editForm.name);
        }
        setIsEditing(false);
    };

    const handleIconUpload = (badgeId: string, e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        if (file.size > 500 * 1024) { // 500KB limit for icons to keep LS happy
            alert("El icono debe ser menor a 500KB.");
            return;
        }

        const reader = new FileReader();
        reader.onloadend = () => {
            if (typeof reader.result === 'string') {
                setCustomIcons(prev => {
                    const next = { ...prev, [badgeId]: reader.result as string };
                    localStorage.setItem('customBadgeIcons', JSON.stringify(next));
                    return next;
                });
            }
        };
        reader.readAsDataURL(file);
    };

    const handleResetIcon = (badgeId: string) => {
        setCustomIcons(prev => {
            const next = { ...prev };
            delete next[badgeId];
            localStorage.setItem('customBadgeIcons', JSON.stringify(next));
            return next;
        });
    };

    const handleRedeemReward = (reward: typeof REWARDS_CATALOG[0]) => {
        if (!studentProfile || studentProfile.availableBalance < reward.cost) {
            addNotification("Saldo insuficiente para canjear esta recompensa.", 'error');
            return;
        }

        if (!window.confirm(`¿Confirmar canje de "${reward.title}" por ${reward.cost} puntos?`)) return;

        const newRedemption: Redemption = {
            id: Math.random().toString(36).substring(2),
            studentName: selectedStudent,
            rewardId: reward.id,
            title: reward.title,
            cost: reward.cost,
            date: new Date().toISOString()
        };

        setRedemptions(prev => {
            const updated = [...prev, newRedemption];
            localStorage.setItem('student_redemptions', JSON.stringify(updated));
            return updated;
        });

        // Trigger animations
        setAnimatingBalance(true);
        setRedeemedRewardId(reward.id);
        addNotification(`¡Canje exitoso! Disfruta de: ${reward.title}`, 'success');

        // Reset animations after 2 seconds
        setTimeout(() => {
            setAnimatingBalance(false);
            setRedeemedRewardId(null);
        }, 2000);
    };
    
    const handleToggleBadge = (badgeId: string) => {
        setExpandedBadgeId(prev => prev === badgeId ? null : badgeId);
    };

    // Override Handlers
    const updateOverride = (badgeId: string, changes: Partial<BadgeOverride>) => {
        setOverrides(prev => {
            const studentOverrides = prev[selectedStudent] || {};
            const currentBadgeOverride = studentOverrides[badgeId] || {};
            const next = {
                ...prev,
                [selectedStudent]: {
                    ...studentOverrides,
                    [badgeId]: { ...currentBadgeOverride, ...changes }
                }
            };
            localStorage.setItem('badge_overrides', JSON.stringify(next));
            return next;
        });
    };

    const removeOverride = (badgeId: string) => {
        setOverrides(prev => {
            const studentOverrides = prev[selectedStudent] || {};
            // Create copy and remove specific badge override
            const { [badgeId]: removed, ...rest } = studentOverrides;
            
            const next = {
                ...prev,
                [selectedStudent]: rest
            };
            localStorage.setItem('badge_overrides', JSON.stringify(next));
            return next;
        });
    };

    return (
        <div className="space-y-8 animate-in fade-in duration-500">
            
            {/* Header Banner */}
            <div className="bg-gradient-to-r from-purple-700 to-indigo-700 rounded-xl p-8 text-white shadow-xl relative overflow-hidden">
                <div className="relative z-10 grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
                    <div>
                        <h2 className="text-3xl font-bold flex items-center gap-3">
                            <MedalIcon className="h-10 w-10 text-yellow-400" />
                            Insignias y Méritos
                        </h2>
                        <p className="mt-2 text-purple-100">
                            Fomenta la conducta positiva mediante un sistema de gamificación. 
                            Los estudiantes ganan puntos y desbloquean insignias automáticamente.
                        </p>
                    </div>
                    {/* Student Selector in Header */}
                    <div className="bg-white/10 p-4 rounded-lg backdrop-blur-sm border border-white/20">
                         <label className="block text-xs font-bold text-purple-200 uppercase mb-2">Consultar Perfil de Estudiante</label>
                         <div className="relative">
                            <select 
                                value={selectedStudent} 
                                onChange={(e) => setSelectedStudent(e.target.value)}
                                className="w-full pl-10 pr-4 py-2 bg-white text-gray-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-yellow-400 shadow-lg appearance-none cursor-pointer"
                            >
                                <option value="">-- Seleccionar Estudiante --</option>
                                {uniqueStudents.map(s => <option key={s} value={s}>{s}</option>)}
                            </select>
                            <SearchIcon className="absolute left-3 top-2.5 h-5 w-5 text-gray-400 pointer-events-none" />
                         </div>
                    </div>
                </div>
                {/* Decoration */}
                <div className="absolute top-0 right-0 -mr-20 -mt-20 w-64 h-64 bg-white/10 rounded-full blur-3xl"></div>
            </div>

            {/* SELECTED STUDENT VIEW */}
            {selectedStudent && studentProfile ? (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-in slide-in-from-bottom-4 duration-500">
                    
                    {/* Left Column: Profile Card */}
                    <div className="bg-white rounded-xl shadow-md border border-gray-100 overflow-hidden">
                        <div className="bg-gradient-to-b from-blue-50 to-white p-6 text-center border-b border-gray-100">
                            <div className="w-20 h-20 bg-primary text-white rounded-full flex items-center justify-center text-2xl font-bold mx-auto mb-3 shadow-md relative">
                                {selectedStudent.charAt(0)}
                                {studentProfile.nextBadge === undefined && (
                                     <div className="absolute -top-1 -right-1 bg-yellow-400 rounded-full p-1 border-2 border-white" title="Nivel Máximo Alcanzado">
                                         <CrownIcon className="w-4 h-4 text-white" />
                                     </div>
                                )}
                            </div>
                            <h3 className="text-xl font-bold text-gray-800 flex items-center gap-2 justify-center">
                                {selectedStudent}
                                <button onClick={handleEditClick} className="text-gray-400 hover:text-blue-500 transition-colors p-1" title="Editar Perfil">
                                    <PencilIcon className="h-4 w-4" />
                                </button>
                            </h3>
                            <p className="text-sm text-gray-500 font-medium">Balance Conductual</p>
                            
                            <div className="flex justify-center items-center gap-4 mt-4">
                                <div className="text-center">
                                    <span className="block text-xl font-bold text-green-600">+{studentProfile.totalPoints}</span>
                                    <span className="text-[10px] text-green-600 font-bold uppercase">Pts Totales</span>
                                </div>
                                <div className="h-8 w-px bg-gray-200"></div>
                                <div className={`text-center transition-transform duration-300 ${animatingBalance ? 'scale-125 text-red-500' : ''}`}>
                                    <span className="block text-xl font-bold text-blue-600">{studentProfile.availableBalance}</span>
                                    <span className="text-[10px] text-blue-600 font-bold uppercase">Disponibles</span>
                                </div>
                                <div className="h-8 w-px bg-gray-200"></div>
                                <div className="text-center">
                                    <span className="block text-xl font-bold text-red-500">-{studentProfile.negatives.length}</span>
                                    <span className="text-[10px] text-red-500 font-bold uppercase">Alertas</span>
                                </div>
                            </div>
                        </div>

                        {/* Progress Bar */}
                        <div className="p-6 bg-gray-50/50 border-t border-gray-100">
                            <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3">Siguiente Meta (Insignia)</h4>
                            {studentProfile.nextBadge ? (
                                <div className="flex items-center gap-3">
                                    {/* Next Badge Icon Preview */}
                                    <div className="w-10 h-10 rounded-full bg-gray-200 flex items-center justify-center grayscale opacity-70 border-2 border-dashed border-gray-300 flex-shrink-0">
                                        {studentProfile.nextBadge.icon}
                                    </div>
                                    <div className="flex-1">
                                        <div className="flex justify-between items-center mb-1">
                                            <span className="text-sm font-bold text-gray-700 leading-tight">{studentProfile.nextBadge.title}</span>
                                            {studentProfile.nextBadge.id === 'exemplary_student' ? (
                                                <span className="text-xs text-purple-600 font-semibold">{getMaxStreak(studentProfile.positives)} / {studentProfile.target}</span>
                                            ) : (
                                                <span className="text-xs text-purple-600 font-semibold">{studentProfile.positives.length} / {studentProfile.target}</span>
                                            )}
                                        </div>
                                        <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden">
                                            <div 
                                                className="bg-gradient-to-r from-purple-500 to-indigo-600 h-full rounded-full transition-all duration-1000 ease-out shadow-[0_0_10px_rgba(168,85,247,0.4)]"
                                                style={{ width: `${studentProfile.progressToNext}%` }}
                                            ></div>
                                        </div>
                                        {studentProfile.nextBadge.id === 'exemplary_student' ? (
                                             <p className="text-[10px] text-gray-500 mt-1 text-right">Faltan {Math.max(0, studentProfile.target - getMaxStreak(studentProfile.positives))} días consecutivos</p>
                                        ) : (
                                            <p className="text-[10px] text-gray-500 mt-1 text-right">Faltan {Math.max(0, studentProfile.target - studentProfile.positives.length)} méritos</p>
                                        )}
                                    </div>
                                </div>
                            ) : (
                                <div className="flex items-center gap-2 bg-yellow-50 p-3 rounded-lg border border-yellow-200">
                                    <CrownIcon className="w-5 h-5 text-yellow-600" />
                                    <span className="text-sm font-bold text-yellow-700">¡Nivel Máximo Alcanzado!</span>
                                </div>
                            )}

                            <div className="mt-6 pt-6 border-t border-gray-100">
                                <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3">Historial de Actividad</h4>
                                <div className="space-y-2 max-h-48 overflow-y-auto pr-1 custom-scrollbar">
                                    {studentProfile.history.length > 0 ? (
                                        studentProfile.history.map((item, idx) => (
                                            <div key={idx} className="flex justify-between items-center text-xs p-2 bg-gray-50 rounded border border-gray-100 text-gray-600 animate-in fade-in slide-in-from-top-1">
                                                <div className="flex items-center gap-2">
                                                    {item.type === 'earn' ? (
                                                        <StarIcon className="w-3 h-3 text-green-500" />
                                                    ) : (
                                                        <GiftIcon className="w-3 h-3 text-red-500" />
                                                    )}
                                                    <div className="flex flex-col">
                                                        <span className="truncate max-w-[110px] font-medium" title={item.title}>{item.title}</span>
                                                        <span className="text-[9px] text-gray-400">{new Date(item.date).toLocaleDateString()}</span>
                                                    </div>
                                                </div>
                                                <span className={`font-bold ${item.amount > 0 ? 'text-green-600' : 'text-red-400'}`}>
                                                    {item.amount > 0 ? '+' : ''}{item.amount}
                                                </span>
                                            </div>
                                        ))
                                    ) : (
                                        <p className="text-xs text-gray-400 italic text-center py-2">No hay actividad registrada.</p>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Middle & Right Column: Accumulation Graph & Badges */}
                    <div className="lg:col-span-2 space-y-6">
                        {/* Store Section */}
                        <div className="bg-white rounded-xl shadow-md border border-gray-100 p-6 relative overflow-hidden">
                             <div className="absolute top-0 right-0 w-32 h-32 bg-green-50 rounded-full -mr-10 -mt-10 opacity-50"></div>
                             <div className="flex justify-between items-center mb-4 relative z-10">
                                <h3 className="text-lg font-bold text-gray-800 flex items-center">
                                    <GiftIcon className="h-5 w-5 text-green-600 mr-2" />
                                    Tienda de Recompensas
                                </h3>
                                <div className={`bg-green-100 text-green-800 px-3 py-1 rounded-full text-sm font-bold border border-green-200 flex items-center gap-1 shadow-sm transition-all duration-300 ${animatingBalance ? 'scale-110 bg-green-200 border-green-300 ring-2 ring-green-400' : ''}`}>
                                    <StarIcon className="w-4 h-4 text-green-600" />
                                    {studentProfile.availableBalance} pts disponibles
                                </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                                {REWARDS_CATALOG.map(reward => {
                                    const canAfford = studentProfile.availableBalance >= reward.cost;
                                    const isJustRedeemed = redeemedRewardId === reward.id;

                                    return (
                                        <div key={reward.id} className={`
                                            border rounded-lg p-4 flex flex-col justify-between transition-all duration-300 relative overflow-hidden
                                            ${isJustRedeemed ? 'ring-2 ring-green-500 bg-green-50 scale-105 shadow-lg' : ''}
                                            ${canAfford ? 'bg-white border-green-100 hover:border-green-300 hover:shadow-md' : 'bg-gray-50 border-gray-200 opacity-70'}
                                        `}>
                                            {isJustRedeemed && (
                                                <div className="absolute inset-0 flex items-center justify-center bg-white/80 z-20 animate-in fade-in zoom-in">
                                                    <div className="bg-green-100 text-green-700 px-3 py-1 rounded-full text-xs font-bold shadow-sm border border-green-200 flex items-center gap-1">
                                                        <CheckCircleIcon className="w-4 h-4" />
                                                        ¡Canjeado!
                                                    </div>
                                                </div>
                                            )}
                                            
                                            <div>
                                                <div className="flex justify-between items-start mb-2">
                                                    <h4 className="font-bold text-gray-800 text-sm leading-tight">{reward.title}</h4>
                                                    <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${canAfford ? 'bg-green-100 text-green-700' : 'bg-gray-200 text-gray-500'}`}>
                                                        {reward.cost} pts
                                                    </span>
                                                </div>
                                                <p className="text-xs text-gray-500 mb-4">{reward.description}</p>
                                            </div>
                                            <button 
                                                onClick={() => handleRedeemReward(reward)}
                                                disabled={!canAfford}
                                                className={`w-full py-1.5 rounded text-xs font-bold transition-colors ${canAfford ? 'bg-green-600 text-white hover:bg-green-700 shadow-sm' : 'bg-gray-200 text-gray-400 cursor-not-allowed'}`}
                                            >
                                                {canAfford ? 'Canjear' : 'Saldo Insuficiente'}
                                            </button>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>

                        {/* Badge Wallet */}
                        <div className="bg-white rounded-xl shadow-md border border-gray-100 p-6">
                            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-4">
                                <h3 className="text-lg font-bold text-gray-800 flex items-center">
                                    <TrophyIcon className="h-5 w-5 text-yellow-500 mr-2" />
                                    Billetera de Insignias
                                </h3>
                                <div className="flex gap-2">
                                    {/* Admin/Edit Mode Toggle */}
                                    <label className="flex items-center cursor-pointer relative bg-gray-100 rounded-full p-1 border border-gray-200 shadow-inner mr-2" title="Modo Edición Manual">
                                        <input 
                                            type="checkbox" 
                                            className="sr-only peer" 
                                            checked={isEditMode}
                                            onChange={() => setIsEditMode(!isEditMode)}
                                        />
                                        <div className="w-9 h-5 bg-gray-300 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-blue-300 rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                                        <span className="ml-2 text-xs font-medium text-gray-700 pr-1">{isEditMode ? 'Edición' : 'Ver'}</span>
                                    </label>

                                    {/* Filter Dropdown */}
                                    <div className="relative">
                                        <select
                                            value={badgeFilter}
                                            onChange={(e) => setBadgeFilter(e.target.value as any)}
                                            className="appearance-none bg-gray-50 border border-gray-200 text-gray-700 py-2 pl-4 pr-10 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm font-bold shadow-sm cursor-pointer hover:bg-gray-100 transition-colors"
                                        >
                                            {['Todos', 'Hitos', 'Liderazgo', 'Valores', 'Académico'].map((cat) => (
                                                <option key={cat} value={cat}>{cat}</option>
                                            ))}
                                        </select>
                                        <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3 text-gray-500">
                                            <ChevronDownIcon className="h-4 w-4" />
                                        </div>
                                    </div>
                                </div>
                            </div>
                            
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                {BADGES_CONFIG.filter(b => badgeFilter === 'Todos' || b.category === badgeFilter).map((badge, index) => {
                                    const isUnlocked = studentProfile.earnedBadges.some(b => b.id === badge.id);
                                    const hasCustomIcon = !!customIcons[badge.id];
                                    const isExpanded = expandedBadgeId === badge.id;
                                    const earnedDate = isUnlocked ? getBadgeEarnedDate(badge.id, studentProfile.positives) : null;
                                    const isNextToUnlock = studentProfile.nextBadge?.id === badge.id;
                                    const currentProgress = studentProfile.badgeProgressMap[badge.id] || 0;
                                    const meta = badge.getMeta ? badge.getMeta(studentProfile.positives, studentProfile.allStudentIncidents) : null;
                                    const hasOverride = !!overrides[selectedStudent]?.[badge.id];

                                    return (
                                        <div 
                                            key={badge.id} 
                                            onClick={() => !isEditMode && handleToggleBadge(badge.id)}
                                            className={`
                                                relative p-4 rounded-xl border-2 flex flex-col gap-2 transition-all duration-300 group
                                                ${isEditMode ? 'border-dashed border-blue-300 bg-blue-50/50' : 'cursor-pointer'}
                                                ${!isEditMode && isUnlocked 
                                                    ? `${badge.color} shadow-md transform hover:-translate-y-1 hover:shadow-lg` 
                                                    : !isEditMode ? 'bg-gray-50 border-gray-100 text-gray-300 opacity-60 grayscale hover:opacity-100 hover:grayscale-0' : ''
                                                }
                                                ${!isEditMode && isExpanded ? 'ring-2 ring-offset-2 ring-blue-300 shadow-lg scale-[1.02]' : ''}
                                            `}
                                            style={{ animationDelay: `${index * 100}ms`, animationFillMode: 'backwards' }}
                                        >
                                            <div className="flex items-start gap-4 w-full">
                                                {/* Icon Container */}
                                                <div className="relative group/icon flex-shrink-0">
                                                    <div className={`p-3 rounded-full transition-all duration-500 overflow-hidden relative flex items-center justify-center ${isUnlocked && !isEditMode ? 'bg-white/40 scale-110 shadow-sm' : 'bg-gray-200 scale-100'} ${hasCustomIcon ? 'p-0 w-12 h-12' : ''}`}>
                                                        {hasCustomIcon ? (
                                                            <img src={customIcons[badge.id]} alt="Custom Badge" className="w-full h-full object-cover" />
                                                        ) : (
                                                            badge.icon
                                                        )}
                                                    </div>
                                                    
                                                    {/* Hover Controls for Icon */}
                                                    <div className="absolute -bottom-2 -right-2 flex gap-1 opacity-0 group-hover/icon:opacity-100 transition-opacity z-10 scale-90" onClick={e => e.stopPropagation()}>
                                                        <label className="cursor-pointer bg-blue-100 hover:bg-blue-200 text-blue-600 p-1.5 rounded-full shadow-md border border-white" title="Cambiar icono">
                                                            <PhotoIcon className="w-3 h-3" />
                                                            <input type="file" className="hidden" accept="image/*" onChange={(e) => handleIconUpload(badge.id, e)} />
                                                        </label>
                                                        {hasCustomIcon && (
                                                            <button 
                                                                onClick={(e) => { e.stopPropagation(); handleResetIcon(badge.id); }}
                                                                className="bg-red-100 hover:bg-red-200 text-red-600 p-1.5 rounded-full shadow-md border border-white"
                                                                title="Restaurar icono original"
                                                            >
                                                                <TrashIcon className="w-3 h-3" />
                                                            </button>
                                                        )}
                                                    </div>
                                                </div>

                                                <div className="flex-1 min-w-0">
                                                    <div className="flex justify-between items-start">
                                                        <h4 className={`font-bold text-sm ${isUnlocked || isEditMode ? 'text-gray-800' : 'text-gray-400'}`}>{badge.title}</h4>
                                                        
                                                        <div className="flex items-center gap-2">
                                                            {hasOverride && !isEditMode && (
                                                                <span className="text-[9px] font-bold px-1.5 py-0.5 bg-blue-100 text-blue-700 rounded-full border border-blue-200" title="Estado modificado manualmente">
                                                                    Manual
                                                                </span>
                                                            )}
                                                            
                                                            {!isEditMode && <ChevronDownIcon className={`w-4 h-4 transition-transform ${isExpanded ? 'rotate-180' : ''} ${isUnlocked ? 'opacity-50' : 'opacity-20'}`} />}
                                                            
                                                            {isEditMode && (
                                                                <label className="relative inline-flex items-center cursor-pointer" title="Forzar Desbloqueo">
                                                                    <input type="checkbox" className="sr-only peer" checked={isUnlocked} onChange={(e) => updateOverride(badge.id, { unlocked: e.target.checked })} />
                                                                    <div className="w-9 h-5 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-green-600"></div>
                                                                </label>
                                                            )}
                                                        </div>
                                                    </div>
                                                    
                                                    <p className={`text-xs mt-1 leading-snug transition-all duration-300 ${isExpanded ? 'line-clamp-none' : 'line-clamp-2'}`}>
                                                        {badge.description}
                                                    </p>
                                                    
                                                    {isUnlocked && !isEditMode && !hasOverride && <span className="absolute top-2 right-8 text-[9px] font-bold px-1.5 py-0.5 bg-white/50 rounded-full animate-pulse opacity-0 group-hover:opacity-100 transition-opacity">¡Logrado!</span>}
                                                </div>
                                            </div>

                                            {/* Progress Bar Area */}
                                            <div className="w-full mt-1">
                                                {isEditMode ? (
                                                    <div className="mt-2 space-y-2">
                                                        {!isUnlocked && (
                                                            <div className="flex items-center gap-2 bg-white/50 p-2 rounded border border-blue-200">
                                                                <span className="text-[10px] font-bold text-blue-600">Progreso:</span>
                                                                <input 
                                                                    type="range" 
                                                                    min="0" 
                                                                    max="100" 
                                                                    value={currentProgress || 0} 
                                                                    onChange={(e) => updateOverride(badge.id, { progress: parseInt(e.target.value) })}
                                                                    className="flex-1 h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
                                                                />
                                                                <span className="text-[10px] w-8 text-right font-mono">{currentProgress}%</span>
                                                            </div>
                                                        )}
                                                        
                                                        {hasOverride && (
                                                            <div className="flex justify-end">
                                                                <button 
                                                                    onClick={(e) => { e.stopPropagation(); removeOverride(badge.id); }}
                                                                    className="text-[10px] bg-red-100 hover:bg-red-200 text-red-600 px-2 py-1 rounded flex items-center gap-1 transition-colors"
                                                                    title="Restaurar cálculo automático"
                                                                >
                                                                    <TrashIcon className="w-3 h-3" /> Restaurar Auto
                                                                </button>
                                                            </div>
                                                        )}
                                                    </div>
                                                ) : (
                                                    !isUnlocked && (
                                                        <div className="mt-2">
                                                            <div className="flex justify-between text-[10px] font-semibold text-blue-500 mb-1">
                                                                <span>Progreso</span>
                                                                {meta ? (
                                                                    <span>{meta.current}/{meta.target} {meta.unit} ({currentProgress.toFixed(0)}%)</span>
                                                                ) : (
                                                                    <span>{currentProgress.toFixed(0)}%</span>
                                                                )}
                                                            </div>
                                                            <div className="w-full bg-gray-100 rounded-full h-2 border border-gray-200 overflow-hidden">
                                                                <div 
                                                                    className="bg-blue-400 h-full rounded-full transition-all duration-500"
                                                                    style={{ width: `${currentProgress}%` }}
                                                                ></div>
                                                            </div>
                                                        </div>
                                                    )
                                                )}

                                                {/* Expanded Content (View Mode Only) */}
                                                {!isEditMode && isExpanded && (
                                                    <div className="mt-3 pt-2 border-t border-black/5 animate-in fade-in slide-in-from-top-1">
                                                        {earnedDate && (
                                                            <p className="text-xs font-medium opacity-80 flex items-center gap-1">
                                                                <CheckCircleIcon className="w-3 h-3" />
                                                                Obtenida el: {new Date(earnedDate).toLocaleDateString()}
                                                            </p>
                                                        )}
                                                        {!isUnlocked && !isNextToUnlock && currentProgress === 0 && (
                                                            <p className="text-xs italic opacity-70 mt-1">
                                                                Completa los requisitos para desbloquear esta insignia.
                                                            </p>
                                                        )}
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>

                         {/* Accumulation Graph */}
                         <div className="bg-white rounded-xl shadow-md border border-gray-100 p-6">
                            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-4">
                                <h3 className="text-lg font-bold text-gray-800 flex items-center">
                                    <TrendingUpIcon className="h-5 w-5 text-blue-500 mr-2" />
                                    Evolución de Méritos vs Deméritos
                                </h3>
                            </div>
                            
                            {progressData.length > 0 ? (
                                <div className="h-64 w-full">
                                    <ResponsiveContainer width="100%" height="100%">
                                        <AreaChart data={progressData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                                            <defs>
                                                <linearGradient id="colorMerits" x1="0" y1="0" x2="0" y2="1">
                                                    <stop offset="5%" stopColor="#10B981" stopOpacity={0.8}/>
                                                    <stop offset="95%" stopColor="#10B981" stopOpacity={0}/>
                                                </linearGradient>
                                                <linearGradient id="colorDemerits" x1="0" y1="0" x2="0" y2="1">
                                                    <stop offset="5%" stopColor="#EF4444" stopOpacity={0.8}/>
                                                    <stop offset="95%" stopColor="#EF4444" stopOpacity={0}/>
                                                </linearGradient>
                                            </defs>
                                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" />
                                            <XAxis dataKey="date" tick={{fontSize: 10}} stroke="#9CA3AF" />
                                            <YAxis tick={{fontSize: 10}} stroke="#9CA3AF" allowDecimals={false} />
                                            <Tooltip 
                                                contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)' }}
                                                labelStyle={{ fontWeight: 'bold', color: '#374151' }}
                                            />
                                            <Legend verticalAlign="top" height={36}/>
                                            <Area type="monotone" dataKey="merits" stroke="#10B981" strokeWidth={2} fillOpacity={1} fill="url(#colorMerits)" name="Méritos (Puntos)" />
                                            <Area type="monotone" dataKey="demerits" stroke="#EF4444" strokeWidth={2} fillOpacity={1} fill="url(#colorDemerits)" name="Deméritos (Alertas)" />
                                        </AreaChart>
                                    </ResponsiveContainer>
                                </div>
                            ) : (
                                <div className="h-64 flex items-center justify-center bg-gray-50 rounded-lg border-2 border-dashed border-gray-200">
                                    <p className="text-gray-400 text-sm">Se necesitan registros para mostrar la evolución.</p>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            ) : (
                /* EMPTY STATE / GLOBAL LEADERBOARD */
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                    <div className="bg-white rounded-xl shadow-lg border border-gray-100 overflow-hidden">
                        <div className="p-5 border-b border-gray-100 bg-gray-50 flex justify-between items-center">
                            <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2">
                                <TrophyIcon className="h-5 w-5 text-yellow-500" /> Top Estudiantes (Puntos)
                            </h3>
                        </div>
                        <div className="overflow-x-auto">
                            <table className="min-w-full">
                                <thead className="bg-white text-gray-500 text-xs uppercase font-semibold border-b">
                                    <tr>
                                        <th className="px-6 py-3 text-left">#</th>
                                        <th className="px-6 py-3 text-left">Estudiante</th>
                                        <th className="px-6 py-3 text-right">Puntos</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-50">
                                    {studentLeaderboard.map((student, index) => (
                                        <tr key={index} onClick={() => setSelectedStudent(student.name)} className="hover:bg-blue-50 cursor-pointer transition-colors group">
                                            <td className="px-6 py-4 font-bold text-gray-400 group-hover:text-blue-500">{index + 1}</td>
                                            <td className="px-6 py-4 font-medium text-gray-800">
                                                {student.name}
                                                <span className="block text-xs text-gray-400 font-normal">{student.grade} - {student.classroom}</span>
                                            </td>
                                            <td className="px-6 py-4 text-right">
                                                <span className="inline-block bg-yellow-100 text-yellow-700 px-2 py-1 rounded font-bold text-xs">{student.count}</span>
                                            </td>
                                        </tr>
                                    ))}
                                     {studentLeaderboard.length === 0 && (
                                        <tr><td colSpan={3} className="px-6 py-8 text-center text-gray-400 italic">No hay datos suficientes aún.</td></tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    <div className="flex flex-col justify-center items-center text-center p-8 bg-gray-50 border-2 border-dashed border-gray-200 rounded-xl text-gray-400">
                        <SearchIcon className="h-12 w-12 mb-4 text-gray-300" />
                        <h3 className="text-lg font-bold text-gray-500">Seleccione un Estudiante</h3>
                        <p className="max-w-xs mt-2 text-sm">
                            Utilice el buscador superior para ver el perfil detallado, insignias desbloqueadas, tienda de recompensas y progreso.
                        </p>
                    </div>
                </div>
            )}

            {/* EDIT PROFILE MODAL */}
            {isEditing && (
                <div className="fixed inset-0 bg-gray-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-in fade-in duration-200">
                    <div className="bg-white rounded-xl shadow-2xl w-full max-w-md overflow-hidden">
                        <div className="p-4 border-b border-gray-100 flex justify-between items-center bg-gray-50">
                            <h3 className="font-bold text-gray-800">Editar Perfil del Estudiante</h3>
                            <button onClick={() => setIsEditing(false)} className="text-gray-400 hover:text-gray-600">
                                <CloseIcon className="w-5 h-5" />
                            </button>
                        </div>
                        <form onSubmit={handleSaveProfile} className="p-6 space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Nombre Completo</label>
                                <input 
                                    type="text" 
                                    value={editForm.name}
                                    onChange={e => setEditForm({...editForm, name: e.target.value})}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                                    required
                                />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Grado</label>
                                    <input 
                                        type="text" 
                                        value={editForm.grade}
                                        onChange={e => setEditForm({...editForm, grade: e.target.value})}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                                        required
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Salón</label>
                                    <input 
                                        type="text" 
                                        value={editForm.classroom}
                                        onChange={e => setEditForm({...editForm, classroom: e.target.value})}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                                        required
                                    />
                                </div>
                            </div>
                            <div className="pt-4 flex justify-end gap-3">
                                <button 
                                    type="button" 
                                    onClick={() => setIsEditing(false)}
                                    className="px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg font-medium transition-colors"
                                >
                                    Cancelar
                                </button>
                                <button 
                                    type="submit"
                                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium shadow-sm transition-colors"
                                >
                                    Guardar Cambios
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default RewardsSystem;
