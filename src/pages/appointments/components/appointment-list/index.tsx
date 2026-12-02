import { Clock, Phone, User, Check, Eye, Pencil, Printer, ChevronDown, CreditCard } from "lucide-react";
import { TableSkeleton } from "../../../../components/skeleton";
import { EmptyState } from "../../../../components/empty-state";
import type { Appointment, AppointmentStatus } from "../../../../interface/appointment.types";
import { formatPrice } from "../../../../helpers/price.helper";
import { formatAppointmentId } from "../../../../helpers/format-id.helper";
import { isFutureAppointmentDate } from "../../../../helpers/date.helper";
import { Button } from "../../../../components/button";

export type AppointmentListProps = {
  appointments: Appointment[];
  onStatusChange: (id: string, newStatus: AppointmentStatus) => void;
  onApprove?: (id: string) => void;
  onView?: (appointment: Appointment) => void;
  onEdit?: (appointment: Appointment) => void;
  onPrintInvoice?: (appointment: Appointment) => void;
  onCheckout?: (appointment: Appointment) => void;
  isLoading?: boolean;
  visibleColumns?: Record<string, boolean>;
};

const defaultBadge = {
  text: "text-purple-700",
  bg: "bg-purple-50",
  border: "border-purple-200",
  label: "Pending",
};

const statusBadgeStyles: Record<string, { text: string; bg: string; border: string; label: string }> = {
  confirmed: {
    text: "text-emerald-700",
    bg: "bg-emerald-50",
    border: "border-emerald-200",
    label: "Confirmed",
  },
  approved: {
    text: "text-emerald-700",
    bg: "bg-emerald-50",
    border: "border-emerald-200",
    label: "Confirmed",
  },
  in_progress: {
    text: "text-amber-700",
    bg: "bg-amber-50",
    border: "border-amber-200",
    label: "In Progress",
  },
  completed: {
    text: "text-blue-700",
    bg: "bg-blue-50",
    border: "border-blue-200",
    label: "Completed",
  },
  done: {
    text: "text-blue-700",
    bg: "bg-blue-50",
    border: "border-blue-200",
    label: "Completed",
  },
  pending: {
    text: "text-purple-700",
    bg: "bg-purple-50",
    border: "border-purple-200",
    label: "Pending",
  },
  open: {
    text: "text-purple-700",
    bg: "bg-purple-50",
    border: "border-purple-200",
    label: "Pending",
  },
  cancelled: {
    text: "text-rose-700",
    bg: "bg-rose-50",
    border: "border-rose-200",
    label: "Cancelled",
  },
};

export function AppointmentList({
  appointments,
  onStatusChange,
  onApprove,
  onView,
  onEdit,
  onPrintInvoice,
  onCheckout,
  isLoading = false,
  visibleColumns = {},
}: AppointmentListProps) {
  if (isLoading && appointments.length === 0) {
    return <TableSkeleton rows={6} columns={6} />;
  }

  if (appointments.length === 0) {
    return (
      <EmptyState
        title="No appointments found"
        description="Try adjusting your search criteria or status filter."
      />
    );
  }

  const showAptNumber = visibleColumns.aptNumber !== false;
  const showDateTime = visibleColumns.dateTime !== false;
  const showClient = visibleColumns.client !== false;
  const showService = visibleColumns.service !== false;
  const showSpecialist = visibleColumns.specialist !== false;
  const showPrice = visibleColumns.price !== false;
  const showStatus = visibleColumns.status !== false;
  const showActions = visibleColumns.actions !== false;

  return (
    <>
      {/* Mobile Cards View (< md) */}
      <div className="flex flex-col gap-3 md:hidden">
        {appointments.map((apt) => {
          const badge = (apt.status && statusBadgeStyles[apt.status]) || defaultBadge;
          const clientDisplayName = apt.clientName || "Client";
          const clientDisplayPhone = apt.clientPhone || "N/A";
          const serviceDisplayName = apt.serviceName || "Service";
          const staffDisplayName = apt.staffName || "Specialist";

          return (
            <div
              key={apt.id}
              className="rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-xs space-y-2.5"
            >
              {/* Header: Apt #, Date/Time, and Status */}
              <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2">
                <div className="flex items-center gap-2 min-w-0">
                  {showAptNumber && (
                    <span className="font-mono text-xs font-bold text-slate-800 rounded-md bg-slate-100 px-2 py-0.5 border border-slate-200/80 shrink-0">
                      {formatAppointmentId(apt)}
                    </span>
                  )}
                  {showDateTime && (
                    <div className="flex items-center gap-1 text-[11px] text-slate-500 truncate">
                      <Clock className="size-3 text-slate-400 shrink-0" />
                      <span className="truncate">{apt.date || "N/A"}</span>
                      <span className="text-slate-400 font-medium">·</span>
                      <span className="truncate">{apt.time || "09:00 AM"}</span>
                    </div>
                  )}
                </div>

                {/* Status Dropdown / Badge */}
                {showStatus && (
                  <div className="shrink-0">
                    {apt.status === "completed" ? (
                      <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-semibold ${badge.bg} ${badge.text} ${badge.border}`}>
                        Completed
                      </span>
                    ) : apt.status === "pending" ? (
                      <span className="rounded-full border border-purple-200 bg-purple-50 px-2.5 py-0.5 text-[10px] font-semibold text-purple-700">
                        Pending
                      </span>
                    ) : (
                      <div className="relative inline-block">
                        <select
                          value={apt.status}
                          onChange={(e) => {
                            const val = e.target.value as AppointmentStatus;
                            if (val === "completed" && !apt.hasInvoice) return;
                            onStatusChange(apt.id, val);
                          }}
                          className={`appearance-none rounded-full border px-2.5 py-0.5 pr-5 text-[10px] font-semibold outline-none cursor-pointer ${badge.bg} ${badge.text} ${badge.border}`}
                        >
                          <option value="pending">Pending</option>
                          <option value="confirmed">Confirmed</option>
                          <option value="in_progress">In Progress</option>
                          <option value="completed" disabled={!apt.hasInvoice}>
                            Completed {!apt.hasInvoice ? "(Pay First)" : ""}
                          </option>
                          <option value="cancelled">Cancelled</option>
                        </select>
                        <ChevronDown className={`pointer-events-none absolute right-1.5 top-1/2 size-2.5 -translate-y-1/2 ${badge.text} opacity-70`} />
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Row 2: Client & Price */}
              {(showClient || showPrice) && (
                <div className="flex items-center justify-between gap-3">
                  {showClient && (
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                      <div className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary-lighter text-[11px] font-bold text-primary">
                        {clientDisplayName.charAt(0).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-slate-900 truncate">{clientDisplayName}</div>
                        <div className="flex items-center gap-1 text-[11px] text-slate-500 truncate">
                          <Phone className="size-3 text-slate-400 shrink-0" />
                          <span>{clientDisplayPhone}</span>
                        </div>
                      </div>
                    </div>
                  )}

                  {showPrice && (
                    <div className="text-right shrink-0">
                      <span className="text-xs font-bold text-slate-900 font-mono">
                        {formatPrice(apt.price ?? 0)}
                      </span>
                    </div>
                  )}
                </div>
              )}

              {/* Row 3: Service, Specialist & Action Buttons in a Single Row */}
              {(showService || showSpecialist || showActions) && (
                <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
                  <div className="min-w-0 flex-1">
                    {showService && (
                      <div className="text-xs font-semibold text-slate-800 truncate">
                        {serviceDisplayName}
                      </div>
                    )}

                    {showSpecialist && (
                      <div className="flex items-center gap-1 text-[11px] text-slate-500 truncate mt-0.5">
                        <User className="size-3 text-slate-400 shrink-0" />
                        <span className="truncate">{staffDisplayName}</span>
                      </div>
                    )}
                  </div>

                  {showActions && (
                    <div className="flex items-center gap-1.5 shrink-0">
                      {apt.status === "pending" && (
                        <Button
                          type="button"
                          onClick={() => onApprove ? onApprove(apt.id) : onStatusChange(apt.id, "confirmed")}
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white shadow-xs hover:bg-emerald-700 active:scale-95 transition"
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
                            onClick={() => !isFuture && onCheckout?.(apt)}
                            title={
                              isFuture
                                ? `Scheduled for ${apt.date} — Reschedule to today to checkout`
                                : "Unified POS Checkout"
                            }
                            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                              isFuture
                                ? "bg-slate-100 text-slate-400 cursor-not-allowed"
                                : "bg-primary text-white shadow-2xs hover:bg-primary-dark active:scale-95 cursor-pointer"
                            }`}
                          >
                            <CreditCard className="size-3" />
                            <span>Checkout</span>
                          </Button>
                        );
                      })()}

                      {(apt.status === "completed" || apt.hasInvoice) && (
                        <Button
                          type="button"
                          onClick={() => onPrintInvoice?.(apt)}
                          title={apt.invoiceNumber ? `Print / Share Bill (${apt.invoiceNumber})` : "Print / Share Bill"}
                          className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100"
                        >
                          <Printer className="size-3.5" />
                        </Button>
                      )}

                      <Button
                        type="button"
                        onClick={() => onView?.(apt)}
                        title="View Appointment"
                        className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:bg-slate-100"
                      >
                        <Eye className="size-3.5" />
                      </Button>

                      {apt.status !== "completed" && !apt.hasInvoice && (
                        <Button
                          type="button"
                          onClick={() => onEdit?.(apt)}
                          title="Edit Appointment"
                          className="rounded-lg border border-primary/20 bg-primary/5 p-1.5 text-primary hover:bg-primary/10"
                        >
                          <Pencil className="size-3.5" />
                        </Button>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Desktop Table View (>= md) */}
      <div className="hidden md:block overflow-hidden rounded-xl border border-slate-100 bg-white shadow-xs">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[1000px] text-left text-xs border-collapse">
          <thead className="border-b border-slate-100 bg-slate-50 font-semibold text-slate-600 uppercase tracking-wider">
            <tr>
              {showAptNumber && <th scope="col" className="px-5 py-3.5 min-w-[110px]">Apt #</th>}
              {showDateTime && <th scope="col" className="px-5 py-3.5 min-w-[160px]">Date & Time</th>}
              {showClient && <th scope="col" className="px-5 py-3.5 min-w-[210px]">Client</th>}
              {showService && <th scope="col" className="px-5 py-3.5 min-w-[220px]">Service</th>}
              {showSpecialist && <th scope="col" className="px-5 py-3.5 min-w-[160px]">Specialist</th>}
              {showPrice && <th scope="col" className="px-5 py-3.5 min-w-[110px]">Price</th>}
              {showStatus && <th scope="col" className="px-5 py-3.5 min-w-[130px]">Status</th>}
              {showActions && (
                <th
                  scope="col"
                  className="sticky right-0 z-20 bg-slate-50 px-5 py-3.5 text-right w-[130px] min-w-[130px] shadow-[-6px_0_10px_-4px_rgba(0,0,0,0.06)] border-l border-slate-100"
                >
                  Actions
                </th>
              )}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {(() => {
              let lastDate: string | undefined;
              let isAltDate = false;
              return appointments.map((apt) => {
                const currentDate = apt.date || "";
                if (lastDate !== undefined && currentDate !== lastDate) {
                  isAltDate = !isAltDate;
                }
                lastDate = currentDate;
                const badge = (apt.status && statusBadgeStyles[apt.status]) || defaultBadge;
                const clientDisplayName = apt.clientName || "Client";
                const clientDisplayPhone = apt.clientPhone || "N/A";
                const serviceDisplayName = apt.serviceName || "Service";
                const staffDisplayName = apt.staffName || "Specialist";
                const rowBgClass = isAltDate
                  ? "bg-rose-50/45 hover:bg-rose-50/80"
                  : "bg-white hover:bg-slate-100/70";
                const stickyBgClass = isAltDate
                  ? "bg-[#fff8f9] group-hover:bg-rose-50"
                  : "bg-white group-hover:bg-slate-100";
                return (
                  <tr key={apt.id} className={`group transition-colors ${rowBgClass}`}>
                  {/* Appointment Number */}
                  {showAptNumber && (
                    <td className="whitespace-nowrap px-5 py-4 font-mono font-semibold text-slate-800">
                      <span className="inline-flex items-center rounded-md bg-slate-100 px-2 py-1 text-xs border border-slate-200/80">
                        {formatAppointmentId(apt)}
                      </span>
                    </td>
                  )}

                  {/* Date & Time */}
                  {showDateTime && (
                    <td className="whitespace-nowrap px-5 py-4 text-xs">
                      <span className="font-semibold text-slate-900">{apt.date || "N/A"}</span>
                      <span className="text-slate-400 font-normal mx-1.5">at</span>
                      <span className="font-medium text-slate-700">{apt.time || "09:00 AM"}</span>
                    </td>
                  )}

                  {/* Client Info */}
                  {showClient && (
                    <td className="whitespace-nowrap px-5 py-4">
                      <div className="flex items-center gap-2.5">
                        <div className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary-lighter text-[11px] font-bold text-primary">
                          {clientDisplayName.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <div className="font-semibold text-slate-900">{clientDisplayName}</div>
                          <div className="flex items-center gap-1 text-[11px] text-slate-500 whitespace-nowrap">
                            <Phone className="size-3 text-slate-400 shrink-0" />
                            <span className="whitespace-nowrap">{clientDisplayPhone}</span>
                          </div>
                        </div>
                      </div>
                    </td>
                  )}

                  {/* Service */}
                  {showService && (
                    <td className="px-5 py-4">
                      <div className="font-medium text-slate-900">{serviceDisplayName}</div>
                      {apt.notes && (
                        <div className="text-[11px] text-slate-400 truncate max-w-xs">{apt.notes}</div>
                      )}
                    </td>
                  )}

                  {/* Specialist */}
                  {showSpecialist && (
                    <td className="whitespace-nowrap px-5 py-4">
                      <div className="flex items-center gap-1.5 text-slate-700">
                        <User className="size-3.5 text-slate-400" />
                        <span>{staffDisplayName}</span>
                      </div>
                    </td>
                  )}

                  {/* Price */}
                  {showPrice && (
                    <td className="whitespace-nowrap px-5 py-4 font-semibold text-slate-900">
                      {formatPrice(apt.price ?? 0)}
                    </td>
                  )}

                  {/* Status Dropdown / Finalized Badge */}
                  {showStatus && (
                    <td className="whitespace-nowrap px-5 py-4">
                      {apt.status === "completed" ? (
                        <span
                          className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-[11px] font-semibold ${badge.bg} ${badge.text} ${badge.border}`}
                          title="Appointment Completed & Payment Finalized"
                        >
                          Completed
                        </span>
                      ) : apt.status === "pending" ? (
                        <span className="text-slate-400 font-semibold px-2">-</span>
                      ) : (
                        <div className="relative inline-block">
                          <select
                            value={apt.status}
                            onChange={(e) => {
                              const val = e.target.value as AppointmentStatus;
                              if (val === "completed" && !apt.hasInvoice) {
                                return;
                              }
                              onStatusChange(apt.id, val);
                            }}
                            className={`appearance-none rounded-full border px-3 py-1 pr-6 text-[11px] font-semibold outline-none transition cursor-pointer ${badge.bg} ${badge.text} ${badge.border} hover:opacity-90 focus:ring-2 focus:ring-primary/20`}
                            title="Change Appointment Status"
                          >
                            <option value="pending" className="bg-white text-purple-700 font-semibold py-1">
                              Pending
                            </option>
                            <option value="confirmed" className="bg-white text-emerald-700 font-semibold py-1">
                              Confirmed
                            </option>
                            <option value="in_progress" className="bg-white text-amber-700 font-semibold py-1">
                              In Progress
                            </option>
                            <option
                              value="completed"
                              disabled={!apt.hasInvoice}
                              className="bg-white text-blue-700 font-semibold py-1 disabled:text-slate-400"
                            >
                              Completed {!apt.hasInvoice ? "(Payment Required)" : ""}
                            </option>
                            <option value="cancelled" className="bg-white text-rose-700 font-semibold py-1">
                              Cancelled
                            </option>
                          </select>
                          <ChevronDown
                            className={`pointer-events-none absolute right-2 top-1/2 size-3 -translate-y-1/2 ${badge.text} opacity-70`}
                          />
                        </div>
                      )}
                    </td>
                  )}

                  {/* Actions Column - Sticky Right */}
                  {showActions && (
                    <td className={`sticky right-0 z-10 ${stickyBgClass} whitespace-nowrap px-5 py-4 text-right shadow-[-6px_0_10px_-4px_rgba(0,0,0,0.06)] border-l border-slate-100 transition-colors w-[130px] min-w-[130px]`}>
                    <div className="inline-flex items-center justify-end gap-1.5">
                      {/* 1. Pending Appointments -> Approve Button */}
                      {apt.status === "pending" && (
                        <Button
                          type="button"
                          onClick={() =>
                            onApprove ? onApprove(apt.id) : onStatusChange(apt.id, "confirmed")
                          }
                          title="Approve Appointment"
                          aria-label="Approve Appointment"
                          className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white shadow-xs hover:bg-emerald-700 transition cursor-pointer"
                        >
                          <Check className="size-3.5" />
                          <span>Approve</span>
                        </Button>
                      )}

                      {/* 2. Active Unpaid Appointments -> Checkout Button (Locked for future dates) */}
                      {(apt.status === "confirmed" || apt.status === "in_progress") &&
                        !apt.hasInvoice && (() => {
                          const isFuture = isFutureAppointmentDate(apt.date);
                          return (
                            <Button
                              type="button"
                              disabled={isFuture}
                              onClick={() => !isFuture && onCheckout?.(apt)}
                              title={
                                isFuture
                                  ? `Scheduled for ${apt.date} — Reschedule to today to checkout`
                                  : "Unified POS Checkout"
                              }
                              aria-label="Unified POS Checkout"
                              className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold transition ${
                                isFuture
                                  ? "bg-slate-100 text-slate-400 cursor-not-allowed"
                                  : "bg-primary text-white shadow-2xs hover:bg-primary-dark cursor-pointer"
                              }`}
                            >
                              <CreditCard className="size-3" />
                              <span>Checkout</span>
                            </Button>
                          );
                        })()}

                      {/* 3. Completed or Invoiced Appointments -> Show Print / Share Bill */}
                      {(apt.status === "completed" || apt.hasInvoice) && (
                        <Button
                          type="button"
                          onClick={() => onPrintInvoice?.(apt)}
                          title={apt.invoiceNumber ? `Print / Share Bill (${apt.invoiceNumber})` : "Print / Share Bill"}
                          aria-label="Print / Share Bill"
                          className="rounded-md p-1.5 text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition cursor-pointer"
                        >
                          <Printer className="size-4" />
                        </Button>
                      )}

                      {/* 4. View Appointment Details */}
                      <Button
                        type="button"
                        onClick={() => onView?.(apt)}
                        title="View Appointment"
                        aria-label="View Appointment"
                        className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition cursor-pointer"
                      >
                        <Eye className="size-4" />
                      </Button>

                      {/* 5. Edit (only if not completed, cancelled, or invoiced) */}
                      {apt.status !== "completed" && apt.status !== "cancelled" && !apt.hasInvoice && (
                        <Button
                          type="button"
                          onClick={() => onEdit?.(apt)}
                          title="Edit Appointment"
                          aria-label="Edit Appointment"
                          className="rounded-md p-1.5 text-primary hover:bg-primary-lighter/60 hover:text-primary-dark transition cursor-pointer"
                        >
                          <Pencil className="size-4" />
                        </Button>
                      )}
                    </div>
                  </td>
                )}
              </tr>
              );
              });
            })()}
          </tbody>
        </table>
      </div>
    </div>
    </>
  );
}

export default AppointmentList;
