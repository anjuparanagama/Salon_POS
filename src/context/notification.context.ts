import { createContext } from "react";
import type { NotificationContextType } from "../interface/notification.types";

export const NotificationContext = createContext<NotificationContextType | undefined>(undefined);
