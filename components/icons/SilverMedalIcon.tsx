
import React from 'react';

const SilverMedalIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
  <svg {...props} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
    {/* Strap */}
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 11V3m0 0H8.5m3.5 0h3.5" />
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 11l-3.5-8m3.5 8l3.5-8" />
    
    {/* Medal Body */}
    <circle cx="12" cy="16" r="5" />
    
    {/* Center Design (Diamond/Gem shape for silver) */}
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 13.5l2 2.5-2 2.5-2-2.5 2-2.5z" />
  </svg>
);

export default SilverMedalIcon;
