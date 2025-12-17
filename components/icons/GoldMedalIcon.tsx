
import React from 'react';

const GoldMedalIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
  <svg {...props} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
    {/* Ribbon folds */}
    <path strokeLinecap="round" strokeLinejoin="round" d="M9 13.5L7 20l5-2 5 2-2-6.5" />
    {/* Medal Body */}
    <circle cx="12" cy="9" r="6" />
    {/* Inner detail (rim) */}
    <circle cx="12" cy="9" r="4.5" strokeDasharray="1 2" />
    {/* Star */}
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.5l1.1 2.8 3 .2-2.3 2 1 3-2.8-1.8-2.8 1.8 1-3-2.3-2 3-.2L12 6.5z" />
    {/* Sparkles */}
    <path strokeLinecap="round" strokeLinejoin="round" d="M20 4l.5 1.5L22 6l-1.5.5L20 8l-.5-1.5L18 6l1.5-.5L20 4z" />
  </svg>
);

export default GoldMedalIcon;
