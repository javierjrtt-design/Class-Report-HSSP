
import React from 'react';

const TrophyIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
  <svg {...props} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 18.75h-9m9 0a3 3 0 013 3h-15a3 3 0 013-3m9 0v-3.375c0-.621-.503-1.125-1.125-1.125h-.871M7.5 18.75v-3.375c0-.621.504-1.125 1.125-1.125h.872m5.007 0H9.497m5.007 0a7.454 7.454 0 01-.982-3.172V9.406c.041-2.059-1.488-3.908-3.515-3.908s-3.556 1.85-3.515 3.908v3.047c0 1.122-.37 2.164-.982 3.172M16.5 4.5c.321.051.637.135.94.25l2.052.766a2.25 2.25 0 011.378 2.106v1.126a2.25 2.25 0 01-2.25 2.25h-2.112m-13.016-6.505a8.97 8.97 0 00.94-.25l-2.053-.766a2.25 2.25 0 00-1.377 2.106v1.126a2.25 2.25 0 002.25 2.25h2.112" />
  </svg>
);

export default TrophyIcon;
