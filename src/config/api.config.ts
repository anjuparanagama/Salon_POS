const rawBaseUrl =
  import.meta.env.VITE_API_BASE_URL || import.meta.env.VITE_API_URL || "";

// In local development (port 5173), use relative path "" so Vite's proxy forwards
// requests to the backend target configured in .env. This avoids CORS blocking, especially when backend
// errors (500 / 502) happen, allowing the UI to receive and handle status codes properly.
export const API_BASE_URL =
  import.meta.env.DEV && import.meta.env.VITE_DIRECT_API !== "true"
    ? ""
    : rawBaseUrl.replace(/\/+$/, "");

// Share_web URL (customer-facing salon catalog & online booking site)
export const SHARE_WEB_URL = (
  import.meta.env.VITE_SHARE_WEB_URL ||
  import.meta.env.VITE_PUBLIC_WEB_URL ||
  "https://salorashare.netlify.app"
).replace(/\/+$/, "");

// Salora Web URL (Salora landing & marketing website)
export const SALORA_WEB_URL = (
  import.meta.env.VITE_SALORA_WEB_URL ||
  "https://salora.lk"
).replace(/\/+$/, "");

// Backward-compatible alias for Share_web consumers
export const PUBLIC_WEB_URL = SHARE_WEB_URL;

export const API_ENDPOINTS = {
  AUTH: {
    LOGIN: "/api/v1/auth/login",
    REGISTER_INITIATE: "/api/v1/auth/register/initiate",
    REGISTER_VERIFY_OTP: "/api/v1/auth/register/verify-otp",
    REGISTER_RESEND_OTP: "/api/v1/auth/register/resend-otp",
    REGISTER_CHECK_SLUG: "/api/v1/auth/register/check-slug",
    REGISTER_VALIDATE_REFERRAL: "/api/v1/auth/referral/validate",
    REGISTER_COMPLETE: "/api/v1/auth/register/complete",
    PASSWORD_RESET_INITIATE: "/api/v1/auth/password-reset/initiate",
    PASSWORD_RESET_VERIFY_OTP: "/api/v1/auth/password-reset/verify-otp",
    PASSWORD_RESET_RESEND_OTP: "/api/v1/auth/password-reset/resend-otp",
    PASSWORD_RESET_CONFIRM: "/api/v1/auth/password-reset/confirm",
  },
  DASHBOARD: {
    SUMMARY: "/api/v1/salon/dashboard/summary",
    SERVICE_ORDERS: "/api/v1/salon/dashboard/charts/service-orders",
    PRODUCT_ORDERS: "/api/v1/salon/dashboard/charts/product-orders",
    TOP_PRODUCTS: "/api/v1/salon/dashboard/charts/top-products",
    TOP_SERVICES: "/api/v1/salon/dashboard/charts/top-services",
    PAYMENT_TYPES: "/api/v1/salon/dashboard/charts/payment-types",
  },
  SERVICES: {
    BASE: "/api/v1/salon/services",
    LIST: "/api/v1/salon/services",
    STATS: "/api/v1/salon/services/stats",
    SUMMARY: "/api/v1/salon/services/summary",
    CATEGORIES: "/api/v1/salon/services/categories",
    CATEGORY_BY_ID: (id: string) => `/api/v1/salon/services/categories/${id}`,
    BY_ID: (id: string) => `/api/v1/salon/services/${id}`,
    TOGGLE_STATUS: (id: string) => `/api/v1/salon/services/${id}/toggle-status`,
  },
  PRODUCTS: {
    BASE: "/api/v1/salon/products",
    STATS: "/api/v1/salon/products/stats",
    SUMMARY: "/api/v1/salon/products/summary",
    CATEGORIES: "/api/v1/salon/products/categories",
    CATEGORY_BY_ID: (id: string) => `/api/v1/salon/products/categories/${id}`,
    BRANDS: "/api/v1/salon/products/brands",
    BY_ID: (id: string) => `/api/v1/salon/products/${id}`,
    TOGGLE_STATUS: (id: string) => `/api/v1/salon/products/${id}/toggle-status`,
    STOCK_IN: (id: string) => `/api/v1/salon/products/${id}/stock-in`,
    ADJUSTMENT: (id: string) => `/api/v1/salon/products/${id}/adjustment`,
    RECORD_SALE: (id: string) => `/api/v1/salon/products/${id}/record-sale`,
    MOVEMENTS: (id: string) => `/api/v1/salon/products/${id}/movements`,
  },
  APPOINTMENTS: {
    BASE: "/api/v1/salon/appointments",
    SUMMARY: "/api/v1/salon/appointments/summary",
    BY_ID: (id: string) => `/api/v1/salon/appointments/${id}`,
    STATUS: (id: string) => `/api/v1/salon/appointments/${id}/status`,
    CANCEL: (id: string) => `/api/v1/salon/appointments/${id}/cancel`,
    HISTORY: (id: string) => `/api/v1/salon/appointments/${id}/history`,
    INVOICE: (id: string) => `/api/v1/salon/appointments/${id}/invoice`,
    CHECKOUT: (id: string) => `/api/v1/salon/appointments/${id}/checkout`,
    PAYMENTS: (invoiceId: string) =>
      `/api/v1/salon/appointments/invoices/${invoiceId}/payments`,
  },
  INVOICES: {
    CHECKOUT: "/api/v1/salon/invoices/checkout",
    BY_ID: (id: string) => `/api/v1/salon/invoices/${id}`,
    PDF: (id: string, download = false, template?: string) => {
      const params = new URLSearchParams();
      if (download) params.set("download", "true");
      if (template) params.set("template", template);
      const q = params.toString();
      return `/api/v1/salon/invoices/${id}/pdf${q ? `?${q}` : ""}`;
    },
    WHATSAPP: (id: string) => `/api/v1/salon/invoices/${id}/whatsapp`,
    WHATSAPP_HISTORY: (id: string) =>
      `/api/v1/salon/invoices/${id}/whatsapp/history`,
  },
  STAFF: {
    BASE: "/api/v1/salon/staff",
    LIST: "/api/v1/salon/staff",
    STATS: "/api/v1/salon/staff/stats",
    SUMMARY: "/api/v1/salon/staff/summary",
    ROLES: "/api/v1/salon/staff/roles",
    ROLE_BY_ID: (id: string) => `/api/v1/salon/staff/roles/${id}`,
    BY_ID: (id: string) => `/api/v1/salon/staff/${id}`,
    TOGGLE_STATUS: (id: string) => `/api/v1/salon/staff/${id}/toggle-status`,
  },
  CUSTOMERS: {
    BASE: "/api/v1/salon/customers",
    STATS: "/api/v1/salon/customers/stats",
    SUMMARY: "/api/v1/salon/customers/summary",
    BY_ID: (id: string) => `/api/v1/salon/customers/${id}`,
    HISTORY: (id: string) => `/api/v1/salon/customers/${id}/history`,
  },
  LEDGER: {
    SUMMARY: "/api/v1/salon/ledger/summary",
    INCOME: {
      BASE: "/api/v1/salon/ledger/income",
      STATS: "/api/v1/salon/ledger/income/stats",
      SUMMARY: "/api/v1/salon/ledger/income/summary",
    },
    EXPENSES: {
      BASE: "/api/v1/salon/ledger/expenses",
      STATS: "/api/v1/salon/ledger/expenses/stats",
      SUMMARY: "/api/v1/salon/ledger/expenses/summary",
      CATEGORIES: "/api/v1/salon/ledger/expenses/categories",
      CATEGORY_BY_ID: (id: string) =>
        `/api/v1/salon/ledger/expenses/categories/${id}`,
      BY_ID: (id: string) => `/api/v1/salon/ledger/expenses/${id}`,
    },
    TRANSACTIONS: {
      BASE: "/api/v1/salon/ledger/transactions",
      STATS: "/api/v1/salon/ledger/transactions/stats",
      SUMMARY: "/api/v1/salon/ledger/transactions/summary",
      BY_ID: (id: string) => `/api/v1/salon/ledger/transactions/${id}`,
    },
  },
  REFERRALS: {
    BASE: "/api/v1/salon/referrals",
    SUMMARY: "/api/v1/salon/referrals/summary",
  },
  SETTINGS: {
    GENERAL: "/api/v1/salon/settings/general",
    LAYOUT: "/api/v1/salon/settings/layout",
    RESET_GENERAL: "/api/v1/salon/settings/general/reset",
    LOGO: "/api/v1/salon/settings/logo",
    SHARED_WEB: "/api/v1/salon/settings/shared-web",
    SHARED_WEB_PUBLISH: "/api/v1/salon/settings/shared-web/publish",
    SHARED_WEB_UNPUBLISH: "/api/v1/salon/settings/shared-web/unpublish",
  },
  PACKAGES: {
    BASE: "/api/v1/salon/packages",
    REQUEST_UPGRADE: "/api/v1/salon/packages/request-upgrade",
  },
  ORDERS: {
    LIST: "/api/v1/salon/invoices/orders",
    BY_REF: (orderRef: string) => `/api/v1/salon/invoices/orders/${encodeURIComponent(orderRef)}`,
    UPDATE_STATUS: (orderId: string) => `/api/v1/salon/invoices/orders/${orderId}/status`,
  },
  NOTIFICATIONS: {
    BASE: "/api/v1/salon/notifications",
    PREFERENCES: "/api/v1/salon/notifications/preferences",
    RESET_PREFERENCES: "/api/v1/salon/notifications/preferences/reset",
    READ_ALL: "/api/v1/salon/notifications/read-all",
    READ_BY_ID: (id: string) => `/api/v1/salon/notifications/${id}/read`,
    DELETE_BY_ID: (id: string) => `/api/v1/salon/notifications/${id}`,
    CLEAR_ALL: "/api/v1/salon/notifications/clear",
    DEVICE_TOKEN: "/api/v1/salon/notifications/device-token",
  },
} as const;
