
import React from 'react';
import MenuIcon from './icons/MenuIcon';
import SearchBar from './SearchBar';
import { Page } from '../types';

interface HeaderProps {
  title: string;
  onMenuClick: () => void;
  setActivePage: (page: Page) => void;
}

const Header: React.FC<HeaderProps> = ({ title, onMenuClick, setActivePage }) => {
  return (
    <header className="bg-white shadow-md p-4 flex items-center justify-between z-10 gap-4">
      <div className="flex items-center">
        <button onClick={onMenuClick} className="text-gray-600 focus:outline-none lg:hidden mr-4">
          <MenuIcon className="h-6 w-6" />
        </button>
        <h1 className="text-xl md:text-2xl font-semibold text-gray-800 whitespace-nowrap">{title}</h1>
      </div>
      <div className="flex-1 flex justify-end">
        <SearchBar setActivePage={setActivePage} />
      </div>
    </header>
  );
};

export default Header;
