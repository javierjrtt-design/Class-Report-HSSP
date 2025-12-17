import React from 'react';
import { useNotification } from '../hooks/useNotification';
import CloseIcon from './icons/CloseIcon';
import CheckCircleIcon from './icons/CheckCircleIcon';
import WarningIcon from './icons/WarningIcon';

const NotificationToast: React.FC = () => {
    const { notifications, removeNotification } = useNotification();

    if (notifications.length === 0) return null;

    const getIcon = (type: string) => {
        switch (type) {
            case 'success': return <CheckCircleIcon className="h-6 w-6 text-green-500" />;
            case 'error': return <WarningIcon className="h-6 w-6 text-red-500" />;
            case 'warning': return <WarningIcon className="h-6 w-6 text-yellow-500" />;
            default: return (
                <svg className="h-6 w-6 text-blue-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
            );
        }
    };

    const getBorderColor = (type: string) => {
         switch (type) {
            case 'success': return 'border-green-500';
            case 'error': return 'border-red-500';
            case 'warning': return 'border-yellow-500';
            default: return 'border-blue-500';
        }
    };

    return (
        <div className="fixed top-5 right-5 z-50 flex flex-col gap-3 pointer-events-none">
            {notifications.map(notification => (
                <div
                    key={notification.id}
                    className={`pointer-events-auto flex items-center p-4 w-full max-w-sm bg-white rounded-lg shadow-xl border-l-4 ${getBorderColor(notification.type)} transform transition-all duration-300 ease-in-out`}
                    role="alert"
                >
                    <div className="flex-shrink-0">
                        {getIcon(notification.type)}
                    </div>
                    <div className="ml-3 text-sm font-medium text-gray-800 break-words flex-1">
                        {notification.message}
                    </div>
                    <button
                        onClick={() => removeNotification(notification.id)}
                        className="ml-auto -mx-1.5 -my-1.5 bg-white text-gray-400 hover:text-gray-900 rounded-lg p-1.5 hover:bg-gray-100 inline-flex h-8 w-8 focus:outline-none"
                        aria-label="Close"
                    >
                        <CloseIcon className="w-4 h-4" />
                    </button>
                </div>
            ))}
        </div>
    );
};

export default NotificationToast;
