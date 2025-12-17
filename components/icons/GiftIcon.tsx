
import React from 'react';

const GiftIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
  <svg {...props} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" d="M21 11.25v8.25a1.5 1.5 0 01-1.5 1.5H4.5a1.5 1.5 0 01-1.5-1.5v-8.25M3 11.25h18M3 11.25a2.25 2.25 0 012.25-2.25h3.75l2.25-4.5 2.25 4.5h3.75A2.25 2.25 0 0121 11.25m-9 0v9m0 0l-5.25-4.5M12 20.25l5.25-4.5" />
  </svg>
);

export default GiftIcon;
