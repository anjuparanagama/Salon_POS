import { apiClient } from "../lib/axios";
import { API_ENDPOINTS } from "../config/api.config";
import type { AppNotification, NotificationResponseDto } from "../interface/notification.types";
import type { NotificationSettingsState } from "../pages/settings/types";

const LOCAL_STORAGE_KEY = "sribees_notifications_cache_v2";
const LOCAL_READ_IDS_KEY = "sribees_notifications_read_ids_v2";
const LOCAL_PREFS_KEY = "sribees_notification_settings";

export const DEFAULT_NOTIFICATION_PREFERENCES: NotificationSettingsState = {
  inAppAppointments: true,
  inAppLowStock: true,
  inAppPayments: true,
  enableSmsReminders: true,
  smsAdvanceHours: 2,
  enableBookingConfirmationSms: true,
  enableWhatsAppNotifications: true,
  enableLowStockEmail: true,
  managerNotificationEmail: "",
};

interface NotificationPreferencesApiDto {
  in_app_appointments: boolean;
  in_app_low_stock: boolean;
  in_app_payments: boolean;
  enable_booking_confirmation_sms: boolean;
  enable_sms_reminders: boolean;
  sms_advance_hours: number;
  enable_whatsapp_notifications: boolean;
  enable_low_stock_email: boolean;
  manager_notification_email: string;
}

function mapPrefsFromApi(dto: NotificationPreferencesApiDto): NotificationSettingsState {
  return {
    inAppAppointments: dto.in_app_appointments ?? true,
    inAppLowStock: dto.in_app_low_stock ?? true,
    inAppPayments: dto.in_app_payments ?? true,
    enableBookingConfirmationSms: dto.enable_booking_confirmation_sms ?? true,
    enableSmsReminders: dto.enable_sms_reminders ?? true,
    smsAdvanceHours: dto.sms_advance_hours ?? 2,
    enableWhatsAppNotifications: dto.enable_whatsapp_notifications ?? true,
    enableLowStockEmail: dto.enable_low_stock_email ?? true,
    managerNotificationEmail: dto.manager_notification_email ?? "",
  };
}

function mapPrefsToApi(state: NotificationSettingsState): NotificationPreferencesApiDto {
  return {
    in_app_appointments: state.inAppAppointments,
    in_app_low_stock: state.inAppLowStock,
    in_app_payments: state.inAppPayments,
    enable_booking_confirmation_sms: state.enableBookingConfirmationSms,
    enable_sms_reminders: state.enableSmsReminders,
    sms_advance_hours: state.smsAdvanceHours,
    enable_whatsapp_notifications: state.enableWhatsAppNotifications,
    enable_low_stock_email: state.enableLowStockEmail,
    manager_notification_email: state.managerNotificationEmail,
  };
}

// Clean up any legacy mock caches on script load
try {
  localStorage.removeItem("sribees_notifications_cache");
  localStorage.removeItem("sribees_notifications_read_ids");
} catch {
  // ignore
}

export const notificationService = {
  async getNotifications(): Promise<{ items: AppNotification[]; unreadCount: number }> {
    let readIds = new Set<string>();
    try {
      readIds = new Set<string>(
        JSON.parse(localStorage.getItem(LOCAL_READ_IDS_KEY) || "[]")
      );
    } catch {
      readIds = new Set<string>();
    }

    try {
      const response = await apiClient.get<NotificationResponseDto>(
        API_ENDPOINTS.NOTIFICATIONS.BASE
      );
      if (response.data && Array.isArray(response.data.items)) {
        // Filter out any legacy dummy/demo records that might come from older migration seeds
        const realItems = response.data.items.filter((item) => {
          const id = (item.id || "").toLowerCase();
          const message = (item.message || "").toLowerCase();
          const isDummy =
            id.includes("demo") ||
            id.includes("welcome") ||
            message.includes("nimal perera") ||
            message.includes("chloe martin") ||
            message.includes("mia johnson") ||
            message.includes("demo appointment");
          return !isDummy;
        });

        const syncedItems = realItems.map((item) => ({
          ...item,
          read: item.read || readIds.has(item.id),
        }));
        try {
          localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(syncedItems));
        } catch {
          // ignore
        }
        const unreadCount = syncedItems.filter((n) => !n.read).length;
        return { items: syncedItems, unreadCount };
      }
    } catch {
      // Backend offline or error -> fallback to cached actual notifications
    }

    // Only fallback to previously received real cached notifications, never dummy data
    try {
      const cached = localStorage.getItem(LOCAL_STORAGE_KEY);
      if (cached) {
        const items: AppNotification[] = JSON.parse(cached);
        if (Array.isArray(items)) {
          const realItems = items.filter((item) => {
            const id = (item.id || "").toLowerCase();
            const message = (item.message || "").toLowerCase();
            return (
              !id.includes("demo") &&
              !id.includes("welcome") &&
              !message.includes("nimal perera") &&
              !message.includes("chloe martin") &&
              !message.includes("mia johnson")
            );
          });
          const finalItems = realItems.map((item) => ({
            ...item,
            read: item.read || readIds.has(item.id),
          }));
          const unreadCount = finalItems.filter((n) => !n.read).length;
          return { items: finalItems, unreadCount };
        }
      }
    } catch {
      // ignore
    }

    return { items: [], unreadCount: 0 };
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

  async deleteNotification(id: string): Promise<void> {
    try {
      const cached = localStorage.getItem(LOCAL_STORAGE_KEY);
      if (cached) {
        const items: AppNotification[] = JSON.parse(cached);
        const updated = items.filter((item) => item.id !== id);
        localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(updated));
      }

      await apiClient.delete(API_ENDPOINTS.NOTIFICATIONS.DELETE_BY_ID(id)).catch(() => {});
    } catch {
      // ignore
    }
  },

  async clearAll(): Promise<void> {
    try {
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify([]));
      localStorage.removeItem(LOCAL_READ_IDS_KEY);
      await apiClient.delete(API_ENDPOINTS.NOTIFICATIONS.CLEAR_ALL).catch(() => {});
    } catch {
      // ignore
    }
  },

  async registerDeviceToken(
    token: string,
    platform: "android" | "ios" | "web" = "web",
    deviceName?: string
  ): Promise<void> {
    try {
      await apiClient.post(API_ENDPOINTS.NOTIFICATIONS.DEVICE_TOKEN, {
        token,
        platform,
        device_name: deviceName,
      });
    } catch {
      // ignore
    }
  },

  async unregisterDeviceToken(token: string): Promise<void> {
    try {
      await apiClient.delete(API_ENDPOINTS.NOTIFICATIONS.DEVICE_TOKEN, {
        data: { token },
      });
    } catch {
      // ignore
    }
  },

  async getPreferences(): Promise<NotificationSettingsState> {
    try {
      const res = await apiClient.get<NotificationPreferencesApiDto>(
        API_ENDPOINTS.NOTIFICATIONS.PREFERENCES
      );
      const mapped = mapPrefsFromApi(res.data);
      try {
        localStorage.setItem(LOCAL_PREFS_KEY, JSON.stringify(mapped));
      } catch {
        // ignore
      }
      return mapped;
    } catch {
      try {
        const cached = localStorage.getItem(LOCAL_PREFS_KEY);
        if (cached) {
          return { ...DEFAULT_NOTIFICATION_PREFERENCES, ...JSON.parse(cached) };
        }
      } catch {
        // ignore
      }
      return DEFAULT_NOTIFICATION_PREFERENCES;
    }
  },

  async updatePreferences(
    payload: NotificationSettingsState
  ): Promise<NotificationSettingsState> {
    const res = await apiClient.put<NotificationPreferencesApiDto>(
      API_ENDPOINTS.NOTIFICATIONS.PREFERENCES,
      mapPrefsToApi(payload)
    );
    const mapped = mapPrefsFromApi(res.data);
    try {
      localStorage.setItem(LOCAL_PREFS_KEY, JSON.stringify(mapped));
    } catch {
      // ignore
    }
    return mapped;
  },

  async resetPreferences(): Promise<NotificationSettingsState> {
    const res = await apiClient.post<NotificationPreferencesApiDto>(
      API_ENDPOINTS.NOTIFICATIONS.RESET_PREFERENCES
    );
    const mapped = mapPrefsFromApi(res.data);
    try {
      localStorage.setItem(LOCAL_PREFS_KEY, JSON.stringify(mapped));
    } catch {
      // ignore
    }
    return mapped;
  },
};
