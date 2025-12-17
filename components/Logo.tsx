
import React from 'react';

const Logo: React.FC = () => {
  return (
    <div className="flex flex-col items-center justify-center py-8 border-b border-white/10 mb-4 w-full">
      <svg width="70" height="80" viewBox="0 0 100 120" fill="none" xmlns="http://www.w3.org/2000/svg" className="drop-shadow-xl">
        {/* Shield Border - Silver/Grey */}
        <path d="M50 5 L90 25 V65 C90 90 50 115 50 115 C50 115 10 90 10 65 V25 L50 5 Z" fill="#1F4E79" stroke="#9CA3AF" strokeWidth="3"/>
        
        {/* Book - White */}
        <path d="M30 40 H48 V75 H30 C25 75 25 80 30 80 H50 V45" fill="white"/>
        <path d="M70 40 H52 V75 H70 C75 75 75 80 70 80 H50 V45" fill="white"/>
        
        {/* Checkmark on Book - Blue */}
        <path d="M42 55 L46 60 L58 48" stroke="#1F4E79" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"/>
        
        {/* Arrow Circle - White/Blue */}
        <circle cx="50" cy="95" r="11" stroke="white" strokeWidth="2" fill="#1F4E79"/>
        {/* Up Arrow */}
        <path d="M50 100 V90 M46 94 L50 90 L54 94" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
      </svg>
      <div className="text-center mt-3">
        <h1 className="text-2xl font-black text-white tracking-widest font-sans leading-none">CLASS REPORT</h1>
        <p className="text-[10px] text-blue-200 uppercase tracking-[0.2em] font-medium mt-1">Registro Conductual Ágil</p>
      </div>
    </div>
  );
};

export default Logo;
