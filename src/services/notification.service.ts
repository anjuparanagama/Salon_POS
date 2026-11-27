import { apiClient } from "../lib/axios";
import { API_ENDPOINTS } from "../config/api.config";
import type { AppNotification, NotificationResponseDto } from "../interface/notification.types";

const LOCAL_STORAGE_KEY = "sribees_notifications_cache";
const LOCAL_READ_IDS_KEY = "sribees_notifications_read_ids";

// Fallback seed notifications if offline or new session
const DEFAULT_NOTIFICATIONS: AppNotification[] = [
  {
    id: "notif-welcome",
    type: "system",
    title: "Welcome to Salora POS",
    message: "Your salon management dashboard is active and ready for business today.",
    timestamp: new Date().toISOString(),
    read: false,
    link: "/dashboard",
    priority: "low",
  },
  {
    id: "notif-online-booking-demo",
    type: "booking",
    title: "Online Booking Received",
    message: "New booking request from customer on Shared Web portal.",
    timestamp: new Date(Date.now() - 15 * 60 * 1000).toISOString(),
    read: false,
    link: "/appointments",
    priority: "high",
  },
  {
    id: "notif-stock-warning-demo",
    type: "stock",
    title: "Low Inventory Alert",
    message: "Several product SKUs have reached minimum re-order levels.",
    timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
    read: false,
    link: "/products",
    priority: "medium",
  },
];

export const notificationService = {
  async getNotifications(): Promise<{ items: AppNotification[]; unreadCount: number }> {
    const readIds = new Set<string>(
      JSON.parse(localStorage.getItem(LOCAL_READ_IDS_KEY) || "[]")
    );

    try {
      const response = await apiClient.get<NotificationResponseDto>(
        API_ENDPOINTS.NOTIFICATIONS.BASE
      );
      if (response.data && Array.isArray(response.data.items) && response.data.items.length > 0) {
        const syncedItems = response.data.items.map((item) => ({
          ...item,
          read: item.read || readIds.has(item.id),
        }));
        localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(syncedItems));
        const unreadCount = syncedItems.filter((n) => !n.read).length;
        return { items: syncedItems, unreadCount };
      }
    } catch {
      // Backend offline or error -> fallback to cached or default
    }

    // Fallback to local storage or defaults
    const cached = localStorage.getItem(LOCAL_STORAGE_KEY);
    const items: AppNotification[] = cached ? JSON.parse(cached) : DEFAULT_NOTIFICATIONS;
    const finalItems = items.map((item) => ({
      ...item,
      read: item.read || readIds.has(item.id),
    }));
    const unreadCount = finalItems.filter((n) => !n.read).length;
    return { items: finalItems, unreadCount };
  },

  async markAsRead(id: string): Promise<void> {
    try {
      const readIds = new Set<string>(
        JSON.parse(localStorage.getItem(LOCAL_READ_IDS_KEY) || "[]")
      );
      readIds.add(id);
      localStorage.setItem(LOCAL_READ_IDS_KEY, JSON.stringify(Array.from(readIds)));

      const cached = localStorage.getItem(LOCAL_STORAGE_KEY);
      if (cached) {
        const items: AppNotification[] = JSON.parse(cached);
        const updated = items.map((item) => (item.id === id ? { ...item, read: true } : item));
        localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(updated));
      }

      await apiClient.post(API_ENDPOINTS.NOTIFICATIONS.READ_BY_ID(id)).catch(() => {});
    } catch {
      // ignore
    }
  },

  async markAllAsRead(itemIds: string[]): Promise<void> {
    try {
      const readIds = new Set<string>(
        JSON.parse(localStorage.getItem(LOCAL_READ_IDS_KEY) || "[]")
      );
      itemIds.forEach((id) => readIds.add(id));
      localStorage.setItem(LOCAL_READ_IDS_KEY, JSON.stringify(Array.from(readIds)));

      const cached = localStorage.getItem(LOCAL_STORAGE_KEY);
      if (cached) {
        const items: AppNotification[] = JSON.parse(cached);
        const updated = items.map((item) => ({ ...item, read: true }));
        localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(updated));
      }

      await apiClient.post(API_ENDPOINTS.NOTIFICATIONS.READ_ALL).catch(() => {});
    } catch {
      // ignore
    }
  },
};
