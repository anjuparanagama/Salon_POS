import { useState, useEffect, useCallback, type ReactNode } from "react";
import { NotificationContext } from "./notification.context";
import { notificationService } from "../services/notification.service";
import type { AppNotification } from "../interface/notification.types";
import { useAuth } from "./use-auth";

export function NotificationProvider({ children }: { children: ReactNode }) {
  const { isAuthenticated, user } = useAuth();
  const tenantKey = user?.salonId || user?.userId || "";
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const fetchNotifications = useCallback(async () => {
    // Only query notifications if user is authenticated and has an active session token
    const token =
      localStorage.getItem("salon_pos_token") ||
      sessionStorage.getItem("salon_pos_token");
    if (!token) {
      setNotifications([]);
      setUnreadCount(0);
      setIsLoading(false);
      return;
    }

    try {
      const data = await notificationService.getNotifications();
      setNotifications(data.items);
      setUnreadCount(data.unreadCount);
    } catch {
      // ignore
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isAuthenticated) {
      setNotifications([]);
      setUnreadCount(0);
      setIsLoading(false);
      return;
    }

    setNotifications([]);
    setUnreadCount(0);
    fetchNotifications();

    // Auto-refresh notifications every 45 seconds when authenticated
    const interval = setInterval(fetchNotifications, 45_000);
    return () => clearInterval(interval);
  }, [fetchNotifications, isAuthenticated, tenantKey]);

  const markAsRead = useCallback(async (id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n))
    );
    setUnreadCount((prev) => Math.max(0, prev - 1));
    await notificationService.markAsRead(id);
  }, []);

  const markAllAsRead = useCallback(async () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    setUnreadCount(0);
    const ids = notifications.map((n) => n.id);
    await notificationService.markAllAsRead(ids);
  }, [notifications]);

  const removeNotification = useCallback(async (id: string) => {
    setNotifications((prev) => {
      const target = prev.find((n) => n.id === id);
      if (target && !target.read) {
        setUnreadCount((c) => Math.max(0, c - 1));
      }
      return prev.filter((n) => n.id !== id);
    });
    await notificationService.deleteNotification(id);
  }, []);

  const clearAll = useCallback(async () => {
    setNotifications([]);
    setUnreadCount(0);
    await notificationService.clearAll();
  }, []);

  return (
    <NotificationContext.Provider
      value={{
        notifications,
        unreadCount,
        isLoading,
        markAsRead,
        markAllAsRead,
        removeNotification,
        clearAll,
        refetch: fetchNotifications,
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
}
