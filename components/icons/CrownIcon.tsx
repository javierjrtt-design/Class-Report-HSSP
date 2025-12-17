
import React from 'react';

const CrownIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
  <svg {...props} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
    {/* Base of the crown */}
    <path strokeLinecap="round" strokeLinejoin="round" d="M5.25 15.375h13.5v3.75H5.25v-3.75z" />
    
    {/* Points of the crown */}
    <path strokeLinecap="round" strokeLinejoin="round" d="M3.375 7.5l2.625 7.875h12L20.625 7.5 16.5 11.25 12 3.75 7.5 11.25 3.375 7.5z" />
    
    {/* Jewels/Decorations */}
    <circle cx="12" cy="17.25" r="1" fill="currentColor" />
    <circle cx="12" cy="3.75" r="1.5" />
    <circle cx="20.625" cy="7.5" r="1.5" />
    <circle cx="3.375" cy="7.5" r="1.5" />
  </svg>
);

export default CrownIcon;
