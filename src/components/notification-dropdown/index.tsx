import { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router";
import {
  Bell,
  Calendar,
  AlertTriangle,
  Coins,
  Sparkles,
  CheckCheck,
  X,
  Settings,
  ArrowRight,
} from "lucide-react";
import { useNotifications } from "../../context/use-notification";
import type { AppNotification, NotificationType } from "../../interface/notification.types";
import { Button } from "../button";

function getRelativeTime(timestamp: string): string {
  try {
    const diffMs = Date.now() - new Date(timestamp).getTime();
    const diffSec = Math.floor(diffMs / 1000);
    const diffMin = Math.floor(diffSec / 60);
    const diffHour = Math.floor(diffMin / 60);
    const diffDay = Math.floor(diffHour / 24);

    if (diffSec < 60) return "Just now";
    if (diffMin < 60) return `${diffMin}m ago`;
    if (diffHour < 24) return `${diffHour}h ago`;
    if (diffDay < 7) return `${diffDay}d ago`;
    return new Date(timestamp).toLocaleDateString(undefined, { month: "short", day: "numeric" });
  } catch {
    return "";
  }
}

function getNotificationMeta(type: NotificationType) {
  switch (type) {
    case "booking":
      return {
        icon: Calendar,
        bg: "bg-pink-50 text-primary border-pink-100",
        badge: "Booking",
      };
    case "stock":
      return {
        icon: AlertTriangle,
        bg: "bg-amber-50 text-amber-600 border-amber-100",
        badge: "Inventory",
      };
    case "payment":
      return {
        icon: Coins,
        bg: "bg-emerald-50 text-emerald-600 border-emerald-100",
        badge: "Billing",
      };
    case "system":
    default:
      return {
        icon: Sparkles,
        bg: "bg-purple-50 text-purple-600 border-purple-100",
        badge: "System",
      };
  }
}

export type NotificationDropdownProps = {
  onClose: () => void;
  className?: string;
};

export function NotificationDropdown({ onClose, className = "" }: NotificationDropdownProps) {
  const navigate = useNavigate();
  const dropdownRef = useRef<HTMLDivElement>(null);
  const [filterTab, setFilterTab] = useState<"all" | "unread">("all");

  const {
    notifications,
    unreadCount,
    markAsRead,
    markAllAsRead,
    removeNotification,
    clearAll,
  } = useNotifications();

  // Close on outside click
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        onClose();
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [onClose]);

  // Close on Escape key
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  const displayedNotifications =
    filterTab === "unread"
      ? notifications.filter((n) => !n.read)
      : notifications;

  const handleNotificationClick = (item: AppNotification) => {
    if (!item.read) {
      markAsRead(item.id);
    }
    if (item.link) {
      navigate(item.link);
      onClose();
    }
  };

  return (
    <>
      {/* Mobile Backdrop */}
      <div
        aria-hidden="true"
        onClick={onClose}
        className="fixed inset-0 bg-black/40 backdrop-blur-[2px] z-40 sm:hidden animate-in fade-in duration-150"
      />

      <div
        ref={dropdownRef}
        className={[
          "fixed top-14 left-3 right-3 sm:left-auto sm:right-0 sm:absolute sm:top-full sm:mt-2 z-50 sm:w-96 rounded-2xl border border-slate-200/90 bg-white shadow-2xl animate-in fade-in zoom-in-95 duration-150 overflow-hidden",
          className,
        ].join(" ")}
      >
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3 bg-gradient-to-r from-pink-50/50 to-white">
        <div className="flex items-center gap-2">
          <div className="flex size-7 items-center justify-center rounded-lg bg-primary-lighter text-primary">
            <Bell className="size-4" />
          </div>
          <span className="font-bold text-slate-800 text-sm">Notifications</span>
          {unreadCount > 0 && (
            <span className="rounded-full bg-primary px-2 py-0.5 text-[10px] font-bold text-white shadow-2xs">
              {unreadCount} New
            </span>
          )}
        </div>

        <div className="flex items-center gap-1">
          {unreadCount > 0 && (
            <Button
              type="button"
              onClick={markAllAsRead}
              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium text-slate-500 hover:text-primary hover:bg-slate-100 transition"
              title="Mark all as read"
            >
              <CheckCheck className="size-3.5" />
              <span className="hidden sm:inline">Read all</span>
            </Button>
          )}
          <Button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition"
            title="Close"
          >
            <X className="size-4" />
          </Button>
        </div>
      </div>

      {/* Tabs Row */}
      <div className="flex items-center gap-1 px-4 py-2 border-b border-slate-100 bg-slate-50/50 text-xs">
        <button
          type="button"
          onClick={() => setFilterTab("all")}
          className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition cursor-pointer ${
            filterTab === "all"
              ? "bg-white text-primary shadow-xs border border-slate-200"
              : "text-slate-500 hover:text-slate-800"
          }`}
        >
          All ({notifications.length})
        </button>
        <button
          type="button"
          onClick={() => setFilterTab("unread")}
          className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition cursor-pointer ${
            filterTab === "unread"
              ? "bg-white text-primary shadow-xs border border-slate-200"
              : "text-slate-500 hover:text-slate-800"
          }`}
        >
          Unread ({unreadCount})
        </button>
      </div>

      {/* Notifications List */}
      <div className="max-h-[55vh] sm:max-h-[340px] overflow-y-auto divide-y divide-slate-100">
        {displayedNotifications.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-8 text-center">
            <div className="flex size-10 items-center justify-center rounded-full bg-slate-50 text-slate-300">
              <Bell className="size-5" />
            </div>
            <p className="mt-2 text-xs font-semibold text-slate-700">No notifications</p>
            <p className="text-[11px] text-slate-400 mt-0.5">
              {filterTab === "unread"
                ? "You have no unread notifications."
                : "All salon activity alerts will appear here."}
            </p>
          </div>
        ) : (
          displayedNotifications.map((item) => {
            const meta = getNotificationMeta(item.type);
            const Icon = meta.icon;

            return (
              <div
                key={item.id}
                onClick={() => handleNotificationClick(item)}
                className={`group relative flex items-start gap-3 p-3.5 transition cursor-pointer ${
                  item.read ? "bg-white hover:bg-slate-50/70" : "bg-primary-lighter/10 hover:bg-primary-lighter/20"
                }`}
              >
                {/* Icon */}
                <div
                  className={`flex size-8 shrink-0 items-center justify-center rounded-xl border ${meta.bg}`}
                >
                  <Icon className="size-4" />
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0 pr-4">
                  <div className="flex items-center gap-1.5">
                    <span className="font-semibold text-xs text-slate-900 truncate">
                      {item.title}
                    </span>
                    {!item.read && (
                      <span className="size-1.5 rounded-full bg-primary shrink-0 ring-2 ring-primary/20" />
                    )}
                  </div>
                  <p className="text-[11px] text-slate-600 mt-0.5 leading-snug line-clamp-2">
                    {item.message}
                  </p>
                  <div className="flex items-center gap-2 mt-1.5 text-[10px] text-slate-400">
                    <span className="font-medium text-slate-500">
                      {getRelativeTime(item.timestamp)}
                    </span>
                    {item.link && (
                      <span className="inline-flex items-center gap-0.5 text-primary font-medium hover:underline">
                        <span>View</span>
                        <ArrowRight className="size-2.5" />
                      </span>
                    )}
                  </div>
                </div>

                {/* Dismiss single button */}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    removeNotification(item.id);
                  }}
                  className="opacity-0 group-hover:opacity-100 transition-opacity rounded-md p-1 text-slate-400 hover:text-slate-600 hover:bg-slate-100 absolute top-2 right-2 cursor-pointer"
                  title="Dismiss notification"
                >
                  <X className="size-3" />
                </button>
              </div>
            );
          })
        )}
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between border-t border-slate-100 px-4 py-2.5 bg-slate-50 text-[11px]">
        {notifications.length > 0 ? (
          <button
            type="button"
            onClick={clearAll}
            className="text-slate-500 hover:text-rose-600 font-medium transition cursor-pointer"
          >
            Clear all
          </button>
        ) : (
          <div />
        )}

        <button
          type="button"
          onClick={() => {
            navigate("/settings?section=notifications");
            onClose();
          }}
          className="inline-flex items-center gap-1 text-slate-600 hover:text-primary font-medium transition cursor-pointer"
        >
          <Settings className="size-3" />
          <span>Notification Settings</span>
        </button>
      </div>
    </div>
  </>
  );
}

export default NotificationDropdown;
