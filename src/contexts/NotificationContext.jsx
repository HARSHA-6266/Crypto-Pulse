import React, { createContext, useContext, useState, useCallback } from 'react';
import { Bell, CheckCircle, X } from 'lucide-react';

const NotificationContext = createContext();

export const useNotifications = () => {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error('useNotifications must be used within a NotificationProvider');
  }
  return context;
};

export const NotificationProvider = ({ children }) => {
  const [notifications, setNotifications] = useState([]);

  const removeNotification = useCallback((id) => {
    setNotifications(prev => prev.filter(notif => notif.id !== id));
  }, []);

  const addNotification = useCallback((notification) => {
    const id = Date.now();
    const newNotification = {
      id,
      ...notification,
      timestamp: new Date()
    };
    
    setNotifications(prev => [newNotification, ...prev]);
    
    // Auto-remove after 5 seconds
    setTimeout(() => {
      removeNotification(id);
    }, 5000);
  }, [removeNotification]);

  const clearAll = useCallback(() => {
    setNotifications([]);
  }, []);

  // Emergency clear function to stop infinite loops
  const emergencyClear = useCallback(() => {
    console.log('Emergency clearing all notifications');
    setNotifications([]);
  }, []);

  const showAlertTriggered = useCallback((alert) => {
    addNotification({
      type: 'success',
      title: 'Alert Triggered! 🎯',
      message: `${alert.coin_name} has reached your target price of $${parseFloat(alert.target_price).toLocaleString()}`,
      icon: CheckCircle,
      action: 'View Alerts'
    });
  }, [addNotification]);

  const showPriceUpdate = useCallback((coinName, currentPrice, targetPrice) => {
    addNotification({
      type: 'info',
      title: 'Price Update 📈',
      message: `${coinName} is currently at $${currentPrice.toLocaleString()}. Target: $${targetPrice.toLocaleString()}`,
      icon: Bell
    });
  }, [addNotification]);

  const value = {
    notifications,
    addNotification,
    removeNotification,
    clearAll,
    showAlertTriggered,
    showPriceUpdate
  };

  console.log('NotificationProvider value:', value);

  return (
    <NotificationContext.Provider value={value}>
      {children}
      
      {/* Notification Container */}
      <div className="fixed top-4 right-4 z-[9999] space-y-2 max-w-sm pointer-events-auto notification-container">
        {/* Emergency clear button - always visible */}
        <div className="flex justify-end mb-2">
          <button
            onClick={emergencyClear}
            className="px-3 py-1 text-xs bg-red-600 border border-red-500 text-white rounded hover:bg-red-700 transition-colors cursor-pointer"
            title="Emergency clear all notifications"
          >
            🚨 Emergency Clear
          </button>
        </div>
        
        {notifications.length > 0 && (
          <div className="flex justify-end mb-2">
            <button
              onClick={clearAll}
              className="px-3 py-1 text-xs bg-red-500/30 border border-red-500/50 text-red-200 rounded hover:bg-red-500/50 transition-colors cursor-pointer"
              title="Clear all notifications"
            >
              Clear All ({notifications.length})
            </button>
          </div>
        )}
        {notifications.map((notification) => (
          <div
            key={notification.id}
            className={`notification-item p-4 rounded-lg border shadow-lg backdrop-blur-sm transition-all duration-300 transform pointer-events-auto ${
              notification.type === 'success'
                ? 'bg-green-500/20 border-green-500/30 text-green-100'
                : notification.type === 'error'
                ? 'bg-red-500/20 border-red-500/30 text-red-100'
                : 'bg-blue-500/20 border-blue-500/30 text-blue-100'
            }`}
          >
            <div className="flex items-start space-x-3">
              <div className="flex-shrink-0">
                {notification.icon && <notification.icon className="h-5 w-5" />}
              </div>
              <div className="flex-1 min-w-0">
                <h4 className="font-semibold text-sm">{notification.title}</h4>
                <p className="text-sm opacity-90 mt-1">{notification.message}</p>
                {notification.action && (
                  <button className="text-xs underline mt-2 hover:opacity-80">
                    {notification.action}
                  </button>
                )}
              </div>
              <button
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  removeNotification(notification.id);
                }}
                onMouseDown={(e) => {
                  // Mouse down event for debugging
                }}
                className="flex-shrink-0 p-2 hover:bg-white/30 rounded-full transition-all duration-200 cursor-pointer z-10 relative border border-white/20 hover:border-white/40 bg-white/10 hover:bg-white/20"
                title="Close notification"
                type="button"
                style={{ minWidth: '32px', minHeight: '32px' }}
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </NotificationContext.Provider>
  );
};
