import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api } from '../../infrastructure/api.js';
import { useAuth } from './AuthContext.jsx';

const NotificationsContext = createContext(null);

export function NotificationsProvider({ children }) {
  const { user } = useAuth();
  const [unreadCount, setUnreadCount] = useState(0);

  const refreshUnread = useCallback(async () => {
    if (!user) {
      setUnreadCount(0);
      return 0;
    }
    try {
      const data = await api.get('/notifications/unread-count');
      setUnreadCount(data.count || 0);
      return data.count || 0;
    } catch {
      return 0;
    }
  }, [user]);

  useEffect(() => {
    if (!user) {
      setUnreadCount(0);
      return undefined;
    }

    refreshUnread();
    const timer = setInterval(refreshUnread, 30000);
    return () => clearInterval(timer);
  }, [user, refreshUnread]);

  const value = useMemo(
    () => ({ unreadCount, setUnreadCount, refreshUnread }),
    [unreadCount, refreshUnread]
  );

  return (
    <NotificationsContext.Provider value={value}>{children}</NotificationsContext.Provider>
  );
}

export function useNotifications() {
  const ctx = useContext(NotificationsContext);
  if (!ctx) throw new Error('useNotifications must be used inside NotificationsProvider');
  return ctx;
}
