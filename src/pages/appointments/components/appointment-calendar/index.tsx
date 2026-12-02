import { useMemo, useState } from "react";
import {
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  CreditCard,
  Eye,
  Pencil,
  Printer,
  User,
} from "lucide-react";
import type { Appointment, AppointmentStatus } from "../../../../interface/appointment.types";
import { formatPrice } from "../../../../helpers/price.helper";
import { formatAppointmentId } from "../../../../helpers/format-id.helper";
import { isFutureAppointmentDate } from "../../../../helpers/date.helper";
import { Button } from "../../../../components/button";

export type AppointmentCalendarProps = {
  appointments: Appointment[];
  onView: (apt: Appointment) => void;
  onEdit: (apt: Appointment) => void;
  onApprove: (id: string) => void;
  onStatusChange: (id: string, status: AppointmentStatus) => void;
  onCheckout: (apt: Appointment) => void;
  onPrintInvoice: (apt: Appointment) => void;
};

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const STATUS_PILL_STYLES: Record<string, { chip: string; dot: string; label: string }> = {
  pending: {
    chip: "bg-amber-50 text-amber-800 border-amber-200/80",
    dot: "bg-amber-500",
    label: "Pending",
  },
  confirmed: {
    chip: "bg-emerald-50 text-emerald-800 border-emerald-200/80",
    dot: "bg-emerald-500",
    label: "Confirmed",
  },
  in_progress: {
    chip: "bg-sky-50 text-sky-800 border-sky-200/80",
    dot: "bg-sky-500",
    label: "In Progress",
  },
  completed: {
    chip: "bg-indigo-50 text-indigo-800 border-indigo-200/80",
    dot: "bg-indigo-500",
    label: "Completed",
  },
  cancelled: {
    chip: "bg-rose-50 text-rose-700 border-rose-200/80",
    dot: "bg-rose-500",
    label: "Cancelled",
  },
};

function toDateStr(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function parseMinutes(time?: string): number {
  if (!time) return 0;
  const match = time.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i);
  if (!match) return 0;
  let hours = Number(match[1]);
  const minutes = Number(match[2]);
  const meridiem = match[3]?.toUpperCase();
  if (meridiem === "PM" && hours < 12) hours += 12;
  if (meridiem === "AM" && hours === 12) hours = 0;
  return hours * 60 + minutes;
}

export function AppointmentCalendar({
  appointments,
  onView,
  onEdit,
  onApprove,
  onStatusChange,
  onCheckout,
  onPrintInvoice,
}: AppointmentCalendarProps) {
  const todayStr = useMemo(() => toDateStr(new Date()), []);
  const [cursorMonth, setCursorMonth] = useState<Date>(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [selectedDate, setSelectedDate] = useState<string>(todayStr);

  // Group filtered appointments by YYYY-MM-DD, sorted chronologically within each day
  const byDate = useMemo(() => {
    const map = new Map<string, Appointment[]>();
    for (const apt of appointments) {
      const key = apt.date || "";
      if (!key) continue;
      const list = map.get(key) || [];
      list.push(apt);
      map.set(key, list);
    }
    for (const [key, list] of map.entries()) {
      list.sort((a, b) => parseMinutes(a.time) - parseMinutes(b.time));
      map.set(key, list);
    }
    return map;
  }, [appointments]);

  // Build 42-day (6 week) calendar grid
  const calendarDays = useMemo(() => {
    const year = cursorMonth.getFullYear();
    const month = cursorMonth.getMonth();
    const firstDay = new Date(year, month, 1);
    const startOffset = firstDay.getDay(); // 0 = Sun
    const gridStart = new Date(year, month, 1 - startOffset);

    const days: Array<{ dateStr: string; dayNum: number; inMonth: boolean }> = [];
    for (let i = 0; i < 42; i++) {
      const d = new Date(gridStart.getFullYear(), gridStart.getMonth(), gridStart.getDate() + i);
      days.push({
        dateStr: toDateStr(d),
        dayNum: d.getDate(),
        inMonth: d.getMonth() === month,
      });
    }
    return days;
  }, [cursorMonth]);

  const monthLabel = cursorMonth.toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });

  const monthPrefix = `${cursorMonth.getFullYear()}-${String(cursorMonth.getMonth() + 1).padStart(2, "0")}`;
  const monthCount = useMemo(
    () => appointments.filter((a) => (a.date || "").startsWith(monthPrefix)).length,
    [appointments, monthPrefix]
  );

  const selectedDayAppointments = byDate.get(selectedDate) || [];

  const goPrevMonth = () => {
    setCursorMonth((prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1));
  };

  const goNextMonth = () => {
    setCursorMonth((prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1));
  };

  const goToday = () => {
    const now = new Date();
    setCursorMonth(new Date(now.getFullYear(), now.getMonth(), 1));
    setSelectedDate(toDateStr(now));
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      {/* Calendar Grid (8 Cols) */}
      <div className="lg:col-span-8 rounded-2xl border border-slate-200/80 bg-white shadow-xs overflow-hidden">
        {/* Calendar Header Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-slate-100 bg-slate-50/60">
          <div className="flex items-center gap-2.5">
            <div className="size-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
              <CalendarDays className="size-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">{monthLabel}</h3>
              <p className="text-[11px] text-slate-500">
                {monthCount} appointment{monthCount !== 1 ? "s" : ""} scheduled this month
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <Button
              type="button"
              onClick={goPrevMonth}
              aria-label="Previous month"
              className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-50 cursor-pointer"
            >
              <ChevronLeft className="size-4" />
            </Button>
            <Button
              type="button"
              onClick={goToday}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Today
            </Button>
            <Button
              type="button"
              onClick={goNextMonth}
              aria-label="Next month"
              className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-50 cursor-pointer"
            >
              <ChevronRight className="size-4" />
            </Button>
          </div>
        </div>

        {/* Weekday Headers */}
        <div className="grid grid-cols-7 border-b border-slate-100 bg-slate-50/40">
          {WEEKDAYS.map((day) => (
            <div
              key={day}
              className="py-2 text-center text-[10px] font-semibold uppercase tracking-wider text-slate-500"
            >
              {day}
            </div>
          ))}
        </div>

        {/* Days Grid */}
        <div className="grid grid-cols-7 divide-x divide-y divide-slate-100">
          {calendarDays.map(({ dateStr, dayNum, inMonth }) => {
            const dayApts = byDate.get(dateStr) || [];
            const isToday = dateStr === todayStr;
            const isSelected = dateStr === selectedDate;

            return (
              <div
                key={dateStr}
                onClick={() => setSelectedDate(dateStr)}
                className={`min-h-[96px] sm:min-h-[110px] p-1.5 transition cursor-pointer flex flex-col gap-1 ${
                  isSelected
                    ? "bg-rose-50/60 ring-1 ring-inset ring-primary/40"
                    : inMonth
                      ? "bg-white hover:bg-slate-50/80"
                      : "bg-slate-50/50 text-slate-400 hover:bg-slate-50"
                }`}
              >
                <div className="flex items-center justify-between px-1">
                  <span
                    className={`inline-flex size-6 items-center justify-center rounded-full text-[11px] font-semibold ${
                      isToday
                        ? "bg-primary text-white shadow-xs"
                        : isSelected
                          ? "text-primary font-bold"
                          : inMonth
                            ? "text-slate-700"
                            : "text-slate-400"
                    }`}
                  >
                    {dayNum}
                  </span>
                  {dayApts.length > 0 && (
                    <span className="text-[10px] font-semibold text-slate-400">
                      {dayApts.length}
                    </span>
                  )}
                </div>

                <div className="flex flex-col gap-1 overflow-hidden">
                  {dayApts.slice(0, 3).map((apt) => {
                    const style = STATUS_PILL_STYLES[apt.status] || STATUS_PILL_STYLES.pending;
                    return (
                      <button
                        key={apt.id}
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedDate(dateStr);
                          onView(apt);
                        }}
                        title={`${apt.time || "09:00 AM"} · ${apt.clientName || "Client"} (${apt.serviceName || "Service"})`}
                        className={`w-full text-left rounded-md border px-1.5 py-0.5 text-[10px] font-medium truncate flex items-center gap-1 hover:brightness-95 transition cursor-pointer ${style.chip}`}
                      >
                        <span className={`size-1.5 rounded-full shrink-0 ${style.dot}`} />
                        <span className="truncate">
                          {apt.time ? `${apt.time.replace(/\s*(AM|PM)/i, "")} ` : ""}
                          {apt.clientName || "Client"}
                        </span>
                      </button>
                    );
                  })}
                  {dayApts.length > 3 && (
                    <span className="px-1 text-[10px] font-semibold text-primary">
                      +{dayApts.length - 3} more
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Selected Day Schedule Panel (4 Cols) */}
      <div className="lg:col-span-4 rounded-2xl border border-slate-200/80 bg-white shadow-xs overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 bg-slate-50/60 flex items-center justify-between">
          <div>
            <div className="text-xs font-bold text-slate-900">
              {selectedDate === todayStr ? "Today's Schedule" : "Selected Date"}
            </div>
            <div className="text-[11px] font-medium text-slate-500 mt-0.5">{selectedDate}</div>
          </div>
          <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-[11px] font-semibold text-primary">
            {selectedDayAppointments.length} booking{selectedDayAppointments.length !== 1 ? "s" : ""}
          </span>
        </div>

        <div className="p-4 space-y-3 max-h-[640px] overflow-y-auto">
          {selectedDayAppointments.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-400">
              No appointments scheduled for {selectedDate}.
            </div>
          ) : (
            selectedDayAppointments.map((apt) => {
              const style = STATUS_PILL_STYLES[apt.status] || STATUS_PILL_STYLES.pending;
              return (
                <div
                  key={apt.id}
                  onClick={() => onView(apt)}
                  className="rounded-xl border border-slate-200/80 bg-white p-3.5 hover:border-primary/30 hover:shadow-xs transition cursor-pointer space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-1.5 text-[11px] font-semibold text-primary">
                        <Clock className="size-3" />
                        <span>{apt.time || "09:00 AM"}</span>
                        <span className="text-slate-300">•</span>
                        <span className="font-mono text-slate-500">{formatAppointmentId(apt)}</span>
                      </div>
                      <div className="text-xs font-bold text-slate-900 mt-1">
                        {apt.clientName || "Client"}
                      </div>
                      <div className="text-[11px] text-slate-600">
                        {apt.serviceName || "Service"}
                      </div>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold shrink-0 ${style.chip}`}
                    >
                      <span className={`size-1.5 rounded-full ${style.dot}`} />
                      {style.label}
                    </span>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-[11px]">
                    <div className="flex items-center gap-1 text-slate-500 truncate">
                      <User className="size-3 text-slate-400 shrink-0" />
                      <span className="truncate">{apt.staffName || "Specialist"}</span>
                    </div>
                    <span className="font-bold text-slate-900">{formatPrice(apt.price ?? 0)}</span>
                  </div>

                  <div
                    className="flex items-center justify-end gap-1.5 pt-1"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {apt.status === "pending" && (
                      <Button
                        type="button"
                        onClick={() =>
                          onApprove ? onApprove(apt.id) : onStatusChange(apt.id, "confirmed")
                        }
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 px-2.5 py-1 text-[10px] font-semibold text-white cursor-pointer"
                      >
                        <Check className="size-3" />
                        <span>Approve</span>
                      </Button>
                    )}
                    {(apt.status === "confirmed" || apt.status === "in_progress") && !apt.hasInvoice && (() => {
                      const isFuture = isFutureAppointmentDate(apt.date);
                      return (
                        <Button
                          type="button"
                          disabled={isFuture}
                          onClick={() => !isFuture && onCheckout(apt)}
                          title={
                            isFuture
                              ? `Scheduled for ${apt.date} — Reschedule to today to checkout`
                              : "Unified POS Checkout"
                          }
                          className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[10px] font-semibold ${
                            isFuture
                              ? "bg-slate-100 text-slate-400 cursor-not-allowed"
                              : "bg-primary hover:bg-primary-dark text-white cursor-pointer"
                          }`}
                        >
                          <CreditCard className="size-3" />
                          <span>Checkout</span>
                        </Button>
                      );
                    })()}
                    {(apt.status === "completed" || apt.hasInvoice) && (
                      <button
                        type="button"
                        onClick={() => onPrintInvoice(apt)}
                        title="Print / Share Bill"
                        className="rounded-lg border border-slate-200 p-1 text-slate-600 hover:bg-slate-100 cursor-pointer"
                      >
                        <Printer className="size-3.5" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onView(apt)}
                      title="View Appointment"
                      className="rounded-lg border border-slate-200 p-1 text-slate-500 hover:bg-slate-100 cursor-pointer"
                    >
                      <Eye className="size-3.5" />
                    </button>
                    {apt.status !== "completed" && apt.status !== "cancelled" && !apt.hasInvoice && (
                      <button
                        type="button"
                        onClick={() => onEdit(apt)}
                        title="Edit Appointment"
                        className="rounded-lg border border-primary/20 bg-primary/5 p-1 text-primary hover:bg-primary/10 cursor-pointer"
                      >
                        <Pencil className="size-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}

export default AppointmentCalendar;
