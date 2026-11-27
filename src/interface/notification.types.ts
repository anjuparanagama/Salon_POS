export type NotificationType = "booking" | "stock" | "payment" | "system";
export type NotificationPriority = "low" | "medium" | "high";

export interface AppNotification {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  timestamp: string; // ISO string
  read: boolean;
  link?: string;
  priority?: NotificationPriority;
}

export interface NotificationResponseDto {
  items: AppNotification[];
  unread_count: number;
}

export interface NotificationContextType {
  notifications: AppNotification[];
  unreadCount: number;
  isLoading: boolean;
  markAsRead: (id: string) => void;
  markAllAsRead: () => void;
  removeNotification: (id: string) => void;
  clearAll: () => void;
  refetch: () => Promise<void>;
}
