import { create } from "zustand";

export type ToastVariant = "success" | "error" | "info" | "warning";

export interface ToastItem {
  id: string;
  variant: ToastVariant;
  title: string;
  message: string;
  duration: number;
}

interface ToastState {
  toasts: ToastItem[];
  addToast: (item: Omit<ToastItem, "id">) => string;
  removeToast: (id: string) => void;
  clearAll: () => void;
}

const DEFAULT_TITLES: Record<ToastVariant, string> = {
  success: "Success!",
  error: "Error!",
  info: "Info!",
  warning: "Warning!",
};

const MAX_TOASTS = 3;

export const useToastStore = create<ToastState>((set) => ({
  toasts: [],
  addToast: (item) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    set((state) => ({
      toasts: [...state.toasts.slice(-(MAX_TOASTS - 1)), { ...item, id }],
    }));
    return id;
  },
  removeToast: (id) =>
    set((state) => ({
      toasts: state.toasts.filter((t) => t.id !== id),
    })),
  clearAll: () => set({ toasts: [] }),
}));

function pushToast(
  variant: ToastVariant,
  message: string,
  title?: string,
  duration = 4200
) {
  return useToastStore.getState().addToast({
    variant,
    title: title || DEFAULT_TITLES[variant],
    message,
    duration,
  });
}

export const toast = {
  success: (message: string, title?: string, duration?: number) =>
    pushToast("success", message, title, duration),
  error: (message: string, title?: string, duration?: number) =>
    pushToast("error", message, title, duration),
  info: (message: string, title?: string, duration?: number) =>
    pushToast("info", message, title, duration),
  warning: (message: string, title?: string, duration?: number) =>
    pushToast("warning", message, title, duration),
  dismiss: (id: string) => useToastStore.getState().removeToast(id),
};
