
import React from 'react';

const LaurelWreathIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
  <svg {...props} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
    {/* Left Branch */}
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 17.25c-3-2.25-4.5-5.25-4.5-8.25 0-1.8.75-3.3 2.25-4.5" />
    <path strokeLinecap="round" strokeLinejoin="round" d="M9 13.5c-1.5-1.5-2.25-3-2.25-4.5" />
    <path strokeLinecap="round" strokeLinejoin="round" d="M9.75 10.5c-1.2-.9-1.8-1.95-1.8-3" />
    <path strokeLinecap="round" strokeLinejoin="round" d="M11.25 7.5c-.9-.6-1.35-1.35-1.35-2.25" />
    
    {/* Right Branch */}
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 17.25c3-2.25 4.5-5.25 4.5-8.25 0-1.8-.75-3.3-2.25-4.5" />
    <path strokeLinecap="round" strokeLinejoin="round" d="M15 13.5c1.5-1.5 2.25-3 2.25-4.5" />
    <path strokeLinecap="round" strokeLinejoin="round" d="M14.25 10.5c1.2-.9 1.8-1.95 1.8-3" />
    <path strokeLinecap="round" strokeLinejoin="round" d="M12.75 7.5c.9-.6 1.35-1.35 1.35-2.25" />
    
    {/* Center Star/Badge */}
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 21l-1.5-3h3L12 21z" />
    <circle cx="12" cy="14.5" r="1.5" />
  </svg>
);

export default LaurelWreathIcon;
