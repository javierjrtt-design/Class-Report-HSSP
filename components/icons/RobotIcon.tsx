
import React from 'react';

const RobotIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
  <svg {...props} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
    <rect x="4" y="8" width="16" height="12" rx="2" />
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v4m-4-2h8M9 13h.01M15 13h.01M10 17h4" />
  </svg>
);

export default RobotIcon;
