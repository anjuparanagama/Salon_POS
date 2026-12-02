import { Edit3, Trash2, Phone, Mail, Calendar, History } from "lucide-react";
import { TableSkeleton } from "@/components/skeleton";
import { EmptyState } from "@/components/empty-state";
import type { Customer, CustomerGender } from "../../../../interface/customer.types";
import { formatPrice } from "../../../../helpers/price.helper";
import { Button } from "../../../../components/button";

export type CustomerListProps = {
  customers: Customer[];
  onEdit: (customer: Customer) => void;
  onDelete: (customerId: string) => void;
  onViewHistory: (customer: Customer) => void;
  isLoading?: boolean;
  visibleColumns?: Record<string, boolean>;
};

const genderLabels: Record<CustomerGender, { label: string; bg: string }> = {
  female: { label: "Female", bg: "bg-pink-50 text-pink-700 border-pink-200" },
  male: { label: "Male", bg: "bg-blue-50 text-blue-700 border-blue-200" },
  other: { label: "Other", bg: "bg-purple-50 text-purple-700 border-purple-200" },
  prefer_not_to_say: { label: "Not specified", bg: "bg-slate-50 text-slate-600 border-slate-200" },
};

function getInitials(name: string): string {
  return name
    .split(" ")
    .map((n) => n[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

export function CustomerList({
  customers,
  onEdit,
  onDelete,
  onViewHistory,
  isLoading = false,
  visibleColumns = {},
}: CustomerListProps) {
  const isColVisible = (key: string) => visibleColumns[key] !== false;

  if (isLoading) {
    return <TableSkeleton rows={6} columns={5} />;
  }

  if (customers.length === 0) {
    return (
      <EmptyState
        title="No customers found"
        description="Try clearing search filters or add a new customer to get started."
      />
    );
  }

  return (
    <>
      {/* Mobile Card View (< md) */}
      <div className="flex flex-col gap-3 md:hidden">
        {customers.map((customer) => {
          const genderTag = genderLabels[customer.gender] || genderLabels.prefer_not_to_say;

          return (
            <div
              key={customer.id}
              className="rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-xs space-y-2.5"
            >
              {/* Header: Name, Gender & Total Spent */}
              <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary-lighter text-primary font-bold text-xs">
                    {getInitials(customer.name)}
                  </div>
                  <div className="min-w-0">
                    <div className="font-semibold text-slate-900 text-xs truncate">
                      {customer.name}
                    </div>
                    {customer.alternateNames && customer.alternateNames.length > 0 && (
                      <div className="text-[10px] text-slate-400 truncate">
                        Also: {customer.alternateNames.join(", ")}
                      </div>
                    )}
                    <span
                      className={`inline-flex items-center rounded-full border px-2 py-0.2 text-[9px] font-medium ${genderTag.bg}`}
                    >
                      {genderTag.label}
                    </span>
                  </div>
                </div>

                {isColVisible("visitsSpend") && (
                  <div className="text-right shrink-0">
                    <div className="font-bold text-slate-900 text-xs">
                      {formatPrice(customer.totalSpent)}
                    </div>
                    <div className="text-[10px] text-slate-500">
                      <span className="font-semibold text-primary">{customer.totalVisits}</span>{" "}
                      {customer.totalVisits === 1 ? "visit" : "visits"}
                    </div>
                  </div>
                )}
              </div>

              {/* Details: Contact & Last Visit */}
              <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-600">
                {isColVisible("contact") && (
                  <div className="flex flex-col gap-0.5 truncate">
                    <a
                      href={`tel:${customer.phone}`}
                      className="flex items-center gap-1.5 font-medium text-slate-800 hover:text-primary transition"
                    >
                      <Phone className="size-3 text-slate-400 shrink-0" />
                      <span className="truncate">{customer.phone}</span>
                    </a>
                    {customer.email && (
                      <span className="flex items-center gap-1.5 text-slate-500 truncate text-[10px]">
                        <Mail className="size-3 text-slate-400 shrink-0" />
                        <span className="truncate">{customer.email}</span>
                      </span>
                    )}
                  </div>
                )}

                {isColVisible("lastVisit") && (
                  <div className="flex items-center justify-end gap-1.5 text-[11px] text-slate-600">
                    <Calendar className="size-3 text-slate-400 shrink-0" />
                    <span className="text-slate-400 text-[10px]">Last:</span>
                    <span className={customer.lastVisit ? "font-medium text-slate-800 text-[11px]" : "text-slate-400 italic text-[10px]"}>
                      {customer.lastVisit || "Never"}
                    </span>
                  </div>
                )}
              </div>

              {/* Footer Actions */}
              <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                {isColVisible("history") ? (
                  <Button
                    type="button"
                    onClick={() => onViewHistory(customer)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 shadow-2xs hover:border-primary hover:bg-primary-lighter hover:text-primary"
                  >
                    <History className="size-3 text-slate-500" />
                    <span>View Services</span>
                  </Button>
                ) : <div />}

                {isColVisible("actions") && (
                  <div className="flex items-center gap-1">
                    <Button
                      type="button"
                      onClick={() => onEdit(customer)}
                      className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                      title="Edit Customer"
                    >
                      <Edit3 className="size-4" />
                    </Button>
                    <Button
                      type="button"
                      onClick={() => onDelete(customer.id)}
                      className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50 hover:text-rose-700"
                      title="Delete Customer"
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Desktop Table View (>= md) */}
      <div className="hidden md:block overflow-hidden rounded-xl border border-slate-100 bg-white shadow-xs">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-slate-100 bg-slate-50 font-semibold uppercase tracking-wider text-slate-600">
            <tr>
              {isColVisible("name") && (
                <th scope="col" className="px-5 py-3.5">Customer Name & Gender</th>
              )}
              {isColVisible("contact") && (
                <th scope="col" className="px-5 py-3.5">Contact Number & Email</th>
              )}
              {isColVisible("lastVisit") && (
                <th scope="col" className="px-5 py-3.5">Last Visit</th>
              )}
              {isColVisible("visitsSpend") && (
                <th scope="col" className="px-5 py-3.5">Visits & Spends</th>
              )}
              {isColVisible("history") && (
                <th scope="col" className="px-5 py-3.5 text-center">Service History</th>
              )}
              {isColVisible("actions") && (
                <th scope="col" className="px-5 py-3.5 text-right">Actions</th>
              )}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {customers.map((customer) => {
              const genderTag = genderLabels[customer.gender] || genderLabels.prefer_not_to_say;

              return (
                <tr key={customer.id} className="transition-colors hover:bg-slate-50/70">
                  {/* Customer Info */}
                  {isColVisible("name") && (
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary-lighter text-primary font-bold text-xs">
                          {getInitials(customer.name)}
                        </div>
                        <div>
                          <div className="font-semibold text-slate-900 flex items-center gap-1.5 flex-wrap">
                            <span>{customer.name}</span>
                            {customer.alternateNames && customer.alternateNames.length > 0 && (
                              <span
                                className="inline-flex items-center rounded-full bg-amber-50 border border-amber-200/80 px-1.5 py-0.2 text-[10px] font-medium text-amber-700"
                                title={`Also recorded as: ${customer.alternateNames.join(", ")}`}
                              >
                                Also: {customer.alternateNames.join(", ")}
                              </span>
                            )}
                          </div>
                          <div className="mt-0.5">
                            <span
                              className={`inline-flex items-center rounded-full border px-2 py-0.2 text-[10px] font-medium ${genderTag.bg}`}
                            >
                              {genderTag.label}
                            </span>
                          </div>
                        </div>
                      </div>
                    </td>
                  )}

                  {/* Contact Info */}
                  {isColVisible("contact") && (
                    <td className="whitespace-nowrap px-5 py-4">
                      <div className="flex flex-col gap-1 text-[11px] text-slate-600">
                        <span className="flex items-center gap-1.5 font-medium text-slate-800">
                          <Phone className="size-3 text-slate-400" />
                          {customer.phone}
                        </span>
                        {customer.email ? (
                          <span className="flex items-center gap-1.5 text-slate-500">
                            <Mail className="size-3 text-slate-400" />
                            {customer.email}
                          </span>
                        ) : (
                          <span className="text-slate-400 italic text-[10px]">No email</span>
                        )}
                      </div>
                    </td>
                  )}

                  {/* Last Visit */}
                  {isColVisible("lastVisit") && (
                    <td className="whitespace-nowrap px-5 py-4 text-slate-600">
                      <div className="flex items-center gap-1.5">
                        <Calendar className="size-3.5 text-slate-400" />
                        <span className={customer.lastVisit ? "font-medium text-slate-800" : "text-slate-400 italic"}>
                          {customer.lastVisit || "Never"}
                        </span>
                      </div>
                    </td>
                  )}

                  {/* Visits & Spends */}
                  {isColVisible("visitsSpend") && (
                    <td className="whitespace-nowrap px-5 py-4">
                      <div className="font-bold text-slate-900 text-sm">
                        {formatPrice(customer.totalSpent)}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        <span className="font-semibold text-primary">{customer.totalVisits}</span>{" "}
                        {customer.totalVisits === 1 ? "visit" : "visits"}
                      </div>
                    </td>
                  )}

                  {/* Service History */}
                  {isColVisible("history") && (
                    <td className="whitespace-nowrap px-5 py-4 text-center">
                      <Button
                        type="button"
                        onClick={() => onViewHistory(customer)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-medium text-slate-700 shadow-2xs transition hover:border-primary hover:bg-primary-lighter hover:text-primary cursor-pointer"
                      >
                        <History className="size-3.5 text-slate-500 group-hover:text-primary" />
                        <span>View Services</span>
                      </Button>
                    </td>
                  )}

                  {/* Actions */}
                  {isColVisible("actions") && (
                    <td className="whitespace-nowrap px-5 py-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <Button
                          type="button"
                          onClick={() => onEdit(customer)}
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800 transition cursor-pointer"
                          title="Edit Customer"
                        >
                          <Edit3 className="size-4" />
                        </Button>
                        <Button
                          type="button"
                          onClick={() => onDelete(customer.id)}
                          className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50 hover:text-rose-700 transition cursor-pointer"
                          title="Delete Customer"
                        >
                          <Trash2 className="size-4" />
                        </Button>
                      </div>
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
    </>
  );
}

export default CustomerList;
