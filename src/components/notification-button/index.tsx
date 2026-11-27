import { Bell } from "lucide-react";
import { Button } from "../button";

export type NotificationButtonProps = {
  hasNotification?: boolean;
  notificationCount?: number;
  onClick?: () => void;
  className?: string;
  title?: string;
};

export function NotificationButton({
  hasNotification = false,
  notificationCount,
  onClick,
  className = "",
  title = "Notifications",
}: NotificationButtonProps) {
  const showDot = hasNotification || (notificationCount !== undefined && notificationCount > 0);

  return (
    <Button
      type="button"
      title={title}
      aria-label={title}
      onClick={onClick}
      className={[
        "relative flex size-8 sm:size-8.5 items-center justify-center rounded-full bg-[#FCE8F0] text-[#D9145A] hover:bg-[#FAD9E5] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9145A] cursor-pointer",
        className,
      ].join(" ")}
    >
      <Bell aria-hidden="true" className="size-3.5 sm:size-4" strokeWidth={2.25} />
      {notificationCount !== undefined && notificationCount > 0 ? (
        <span
          className="absolute -top-0.5 -right-0.5 flex min-w-4 h-4 items-center justify-center rounded-full bg-[#D9145A] px-1 text-[9px] font-bold text-white shadow-xs ring-2 ring-white"
          aria-label={`${notificationCount} unread notifications`}
        >
          {notificationCount > 99 ? "99+" : notificationCount}
        </span>
      ) : showDot ? (
        <span
          className="absolute top-1.5 right-2 size-2 rounded-full bg-[#D9145A] ring-2 ring-white"
          aria-label="New notifications"
        />
      ) : null}
    </Button>
  );
}

export default NotificationButton;

