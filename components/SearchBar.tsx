
import React, { useState } from 'react';
import { useIncidents } from '../hooks/useIncidents';
import { Page } from '../types';
import SearchIcon from './icons/SearchIcon';

interface SearchBarProps {
    setActivePage: (page: Page) => void;
}

const SearchBar: React.FC<SearchBarProps> = ({ setActivePage }) => {
    const { setSearchTerm } = useIncidents();
    const [localSearch, setLocalSearch] = useState('');

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        setSearchTerm(localSearch);
        setActivePage('incident-log');
    };

    return (
        <form onSubmit={handleSearch} className="relative w-full max-w-xs">
            <input
                type="text"
                value={localSearch}
                onChange={(e) => setLocalSearch(e.target.value)}
                placeholder="Buscar por estudiante, categoría..."
                className="w-full pl-10 pr-4 py-2 text-sm text-gray-700 bg-gray-100 border border-transparent rounded-full focus:outline-none focus:ring-2 focus:ring-accent focus:bg-white"
                aria-label="Buscar incidentes"
            />
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <SearchIcon className="h-5 w-5 text-gray-400" />
            </div>
        </form>
    );
};

export default SearchBar;
