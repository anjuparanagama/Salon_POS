import { useEffect, useState, type FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Bell, Calendar, Check, CreditCard, Loader2, Package, RotateCcw, Save } from "lucide-react";
import { Button } from "../../../../components/button";
import { Input } from "../../../../components/input";
import {
  DEFAULT_NOTIFICATION_PREFERENCES,
  notificationService,
} from "../../../../services/notification.service";
import type { NotificationSettingsState } from "../../types";

export function NotificationSettingsView() {
  const queryClient = useQueryClient();
  const [formData, setFormData] = useState<NotificationSettingsState>(
    DEFAULT_NOTIFICATION_PREFERENCES
  );
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    notificationService
      .getPreferences()
      .then((prefs) => {
        if (mounted) setFormData(prefs);
      })
      .finally(() => {
        if (mounted) setIsLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setErrorMsg(null);
    try {
      const updated = await notificationService.updatePreferences(formData);
      setFormData(updated);
      await queryClient.invalidateQueries({ queryKey: ["notifications"] });
      setIsSaved(true);
      setTimeout(() => setIsSaved(false), 2500);
    } catch {
      setErrorMsg("Failed to save notification settings to server. Please try again.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleReset = async () => {
    setIsSaving(true);
    setErrorMsg(null);
    try {
      const reset = await notificationService.resetPreferences();
      setFormData(reset);
      await queryClient.invalidateQueries({ queryKey: ["notifications"] });
      setIsSaved(true);
      setTimeout(() => setIsSaved(false), 2000);
    } catch {
      setFormData(DEFAULT_NOTIFICATION_PREFERENCES);
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center rounded-2xl border border-slate-200/80 bg-white p-12 text-slate-500">
        <Loader2 className="mr-2 size-5 animate-spin text-primary" />
        <span className="text-xs font-medium">Loading notification preferences...</span>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-6 text-slate-900">
      {errorMsg && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
          {errorMsg}
        </div>
      )}

      {/* In-App Bell Feed Customization Card */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-xs">
        <div className="flex items-start gap-3">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary-subtle text-primary">
            <Bell className="size-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-800">
              In-App Notification Alerts (Bell Feed)
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Choose which real-time alerts appear in your POS notification bell. Disabled categories are hidden from your feed.
            </p>
          </div>
        </div>

        <div className="mt-5 flex flex-col gap-3.5 text-xs">
          <label className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-slate-100 bg-slate-50/50 px-4 py-3 transition hover:border-pink-200">
            <div className="flex items-start gap-3">
              <Calendar className="mt-0.5 size-4 shrink-0 text-primary" />
              <div>
                <span className="font-semibold text-xs text-slate-800">
                  Appointment &amp; Online Booking Notifications
                </span>
                <p className="text-[11px] text-slate-500">
                  Alerts for new walk-in appointments, online bookings, and pending approvals.
                </p>
              </div>
            </div>
            <Input
              type="checkbox"
              checked={formData.inAppAppointments}
              onChange={(e) =>
                setFormData({ ...formData, inAppAppointments: e.target.checked })
              }
              className="size-4 accent-primary rounded cursor-pointer"
            />
          </label>

          <label className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-slate-100 bg-slate-50/50 px-4 py-3 transition hover:border-pink-200">
            <div className="flex items-start gap-3">
              <Package className="mt-0.5 size-4 shrink-0 text-amber-600" />
              <div>
                <span className="font-semibold text-xs text-slate-800">
                  Low Stock &amp; Out-of-Stock Notifications
                </span>
                <p className="text-[11px] text-slate-500">
                  Alerts when any salon or retail product reaches or drops below its low-stock level.
                </p>
              </div>
            </div>
            <Input
              type="checkbox"
              checked={formData.inAppLowStock}
              onChange={(e) =>
                setFormData({ ...formData, inAppLowStock: e.target.checked })
              }
              className="size-4 accent-primary rounded cursor-pointer"
            />
          </label>

          <label className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-slate-100 bg-slate-50/50 px-4 py-3 transition hover:border-pink-200">
            <div className="flex items-start gap-3">
              <CreditCard className="mt-0.5 size-4 shrink-0 text-emerald-600" />
              <div>
                <span className="font-semibold text-xs text-slate-800">
                  Payment &amp; Invoice Notifications
                </span>
                <p className="text-[11px] text-slate-500">
                  Alerts when customer checkout invoices and payments are finalized.
                </p>
              </div>
            </div>
            <Input
              type="checkbox"
              checked={formData.inAppPayments}
              onChange={(e) =>
                setFormData({ ...formData, inAppPayments: e.target.checked })
              }
              className="size-4 accent-primary rounded cursor-pointer"
            />
          </label>
        </div>
      </div>

      {/* Customer SMS & WhatsApp Notifications Card (hidden until SMS/WhatsApp integration is enabled) */}
      {false && (
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-xs">
        <h3 className="text-sm font-bold text-slate-800">Customer WhatsApp Notifications</h3>
        <p className="text-xs text-slate-500 mt-0.5">
          Direct sharing options for client catalogs, bookings, and invoices via WhatsApp.
        </p>

        <div className="mt-4 flex flex-col gap-3.5 text-xs">
          {/* SMS options temporarily hidden until SMS provider is connected
          <div className="flex items-center justify-between">
            <div>
              <span className="font-semibold text-xs text-slate-800">Send Booking Confirmation SMS</span>
              <p className="text-[11px] text-slate-500">Dispatches an instant booking receipt via SMS once an appointment is scheduled.</p>
            </div>
            <Input
              type="checkbox"
              checked={formData.enableBookingConfirmationSms}
              onChange={(e) => setFormData({ ...formData, enableBookingConfirmationSms: e.target.checked })}
              className="size-4 accent-primary rounded cursor-pointer"
            />
          </div>

          <div className="flex items-center justify-between">
            <div>
              <span className="font-semibold text-xs text-slate-800">Send Appointment Reminder SMS</span>
              <p className="text-[11px] text-slate-500">Sends reminder with appointment time, specialist, and salon directions.</p>
            </div>
            <Input
              type="checkbox"
              checked={formData.enableSmsReminders}
              onChange={(e) => setFormData({ ...formData, enableSmsReminders: e.target.checked })}
              className="size-4 accent-primary rounded cursor-pointer"
            />
          </div>

          {formData.enableSmsReminders && (
            <div className="pl-4 pt-1 flex items-center gap-3">
              <label className="text-xs font-medium text-slate-700">Reminder Timing:</label>
              <select
                value={formData.smsAdvanceHours}
                onChange={(e) => setFormData({ ...formData, smsAdvanceHours: Number(e.target.value) })}
                className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs text-slate-900 outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20 bg-slate-50/50 cursor-pointer"
              >
                <option value={1}>1 Hour before</option>
                <option value={2}>2 Hours before (Recommended)</option>
                <option value={4}>4 Hours before</option>
                <option value={24}>24 Hours before (1 Day)</option>
              </select>
            </div>
          )}
          */}

          <div className="flex items-center justify-between">
            <div>
              <span className="font-semibold text-xs text-slate-800">Enable WhatsApp Direct Share Links</span>
              <p className="text-[11px] text-slate-500">Allows one-click sharing of catalogs and invoices via WhatsApp API.</p>
            </div>
            <Input
              type="checkbox"
              checked={formData.enableWhatsAppNotifications}
              onChange={(e) => setFormData({ ...formData, enableWhatsAppNotifications: e.target.checked })}
              className="size-4 accent-primary rounded cursor-pointer"
            />
          </div>
        </div>
      </div>
      )}

      {/* Internal & Manager Alerts Card */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-xs">
        <h3 className="text-sm font-bold text-slate-800">Salon Operations &amp; Inventory Alerts</h3>
        <p className="text-xs text-slate-500 mt-0.5">
          Automatic email updates sent to salon managers for operational events.
        </p>

        <div className="mt-4 flex flex-col gap-3 text-xs">
          <div className="flex items-center justify-between">
            <div>
              <span className="font-semibold text-xs text-slate-800">Low Stock Product Alert Emails</span>
              <p className="text-[11px] text-slate-500">Notifies management when inventory reaches or drops below warning threshold.</p>
            </div>
            <Input
              type="checkbox"
              checked={formData.enableLowStockEmail}
              onChange={(e) => setFormData({ ...formData, enableLowStockEmail: e.target.checked })}
              className="size-4 accent-primary rounded cursor-pointer"
            />
          </div>

          <div className="pt-2">
            <Input
              type="email"
              label="Manager Notification Email"
              placeholder="manager@yoursalon.com"
              labelClassName="block mb-0 font-medium text-slate-700"
              value={formData.managerNotificationEmail}
              onChange={(e) => setFormData({ ...formData, managerNotificationEmail: e.target.value })}
              wrapperClassName="w-full sm:w-1/2"
              className="rounded-xl border-slate-200 px-3.5 py-2 text-slate-900 focus:border-primary focus:ring-primary/20 bg-slate-50/50"
            />
          </div>
        </div>
      </div>

      {/* Actions bottom bar */}
      <div className="flex items-center justify-between gap-3 pt-2">
        <Button
          type="button"
          onClick={handleReset}
          disabled={isSaving}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition cursor-pointer disabled:opacity-50"
        >
          <RotateCcw className="size-3.5" />
          <span>Reset Defaults</span>
        </Button>

        <Button
          type="submit"
          disabled={isSaving}
          className={`inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-semibold text-white shadow-xs transition-all cursor-pointer disabled:opacity-60 ${
            isSaved
              ? "bg-emerald-600 hover:bg-emerald-700"
              : "bg-primary hover:bg-primary-dark"
          }`}
        >
          {isSaving ? (
            <>
              <Loader2 className="size-4 animate-spin" />
              <span>Saving...</span>
            </>
          ) : isSaved ? (
            <>
              <Check className="size-4" />
              <span>Settings Saved!</span>
            </>
          ) : (
            <>
              <Save className="size-4" />
              <span>Save Notification Settings</span>
            </>
          )}
        </Button>
      </div>
    </form>
  );
}

export default NotificationSettingsView;
