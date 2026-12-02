import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router";
import {
  Activity,
  CheckCircle2,
  Clock,
  CreditCard,
  Eye,
  PackageCheck,
  Phone,
  Printer,
  RefreshCw,
  ShoppingBag,
  XCircle,
} from "lucide-react";
import Header from "../../components/header";
import { ROUTES } from "../../routes/sidebar.routes";
import type { Appointment } from "../../interface/appointment.types";
import AppointmentInvoiceModal from "../appointments/components/appointment-invoice-modal";
import { StatCard } from "../../components/stat-card";
import TableToolbar, {
  type AvailableColumn,
  type SearchFieldOption,
} from "../../components/table-toolbar";
import { TableSkeleton } from "../../components/skeleton";
import { EmptyState } from "../../components/empty-state";
import Pagination from "../../components/pagination";
import SidePanel from "../../components/side-panel";
import { Button } from "../../components/button";
import { toast } from "../../components/toast";
import { formatPrice } from "../../helpers/price.helper";
import { ordersService, type WebProductOrder } from "../../services/orders.service";

type OrderStatusFilter = "all" | "Pending" | "Ready" | "Completed" | "Cancelled";
type OrderSearchField = "all" | "order_number" | "customer_name" | "customer_phone";

const STATUS_BADGE_MAP: Record<string, { pill: string; dot: string }> = {
  pending: {
    pill: "bg-amber-50 text-amber-700",
    dot: "bg-amber-500",
  },
  ready: {
    pill: "bg-blue-50 text-blue-700",
    dot: "bg-blue-500",
  },
  completed: {
    pill: "bg-emerald-50 text-emerald-700",
    dot: "bg-emerald-500",
  },
  cancelled: {
    pill: "bg-rose-50 text-rose-700",
    dot: "bg-rose-500",
  },
};

const STATUS_FILTER_OPTIONS = [
  { label: "All Orders", value: "all" },
  { label: "Pending", value: "Pending" },
  { label: "Ready for Pickup", value: "Ready" },
  { label: "Completed", value: "Completed" },
  { label: "Cancelled", value: "Cancelled" },
];

const AVAILABLE_ORDER_COLUMNS: AvailableColumn[] = [
  { key: "order", label: "Order #" },
  { key: "customer", label: "Customer" },
  { key: "items", label: "Items" },
  { key: "total", label: "Total" },
  { key: "date", label: "Date" },
  { key: "status", label: "Status" },
  { key: "actions", label: "Actions" },
];

const SEARCH_FIELD_OPTIONS: SearchFieldOption[] = [
  { label: "All Fields", value: "all" },
  { label: "Order #", value: "order_number" },
  { label: "Customer", value: "customer_name" },
  { label: "Phone", value: "customer_phone" },
];

function formatOrderDateTime(value?: string | null): string {
  if (!value) return "-";
  const normalized = value.includes("T") ? value : value.replace(" ", "T");
  const parsed = new Date(normalized);
  if (Number.isNaN(parsed.getTime())) return value;

  const year = parsed.getFullYear();
  const month = String(parsed.getMonth() + 1).padStart(2, "0");
  const day = String(parsed.getDate()).padStart(2, "0");
  const hours24 = parsed.getHours();
  const period = hours24 >= 12 ? "PM" : "AM";
  const hours12 = hours24 % 12 || 12;
  const minutes = String(parsed.getMinutes()).padStart(2, "0");

  return `${year}-${month}-${day} ${String(hours12).padStart(2, "0")}:${minutes} ${period}`;
}

export function Orders() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const urlQuery = searchParams.get("q") || "";
  const urlViewId = searchParams.get("viewId") || "";
  const [orders, setOrders] = useState<WebProductOrder[]>([]);
  const [total, setTotal] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState(urlQuery);
  const [searchField, setSearchField] = useState<OrderSearchField>("all");
  const [statusFilter, setStatusFilter] = useState<OrderStatusFilter>("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [visibleColumns, setVisibleColumns] = useState<Record<string, boolean>>({
    order: true,
    customer: true,
    items: true,
    total: true,
    date: true,
    status: true,
    actions: true,
  });
  const [selectedOrder, setSelectedOrder] = useState<WebProductOrder | null>(null);
  const [printingOrder, setPrintingOrder] = useState<WebProductOrder | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const fetchOrders = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await ordersService.getOrders({
        status: statusFilter,
        search,
        page,
        page_size: pageSize,
      });
      setOrders(res.items || []);
      setTotal(res.total || 0);
    } catch {
      toast.error("Failed to load web product orders.");
    } finally {
      setIsLoading(false);
    }
  }, [statusFilter, search, page, pageSize]);

  useEffect(() => {
    void fetchOrders();
  }, [fetchOrders]);

  useEffect(() => {
    if (urlQuery) {
      setSearch(urlQuery);
      setPage(1);
    }
  }, [urlQuery]);

  useEffect(() => {
    if (!urlViewId || orders.length === 0) return;
    const found = orders.find((o) => o.id === urlViewId);
    if (found) setSelectedOrder(found);
  }, [urlViewId, orders]);

  const handleStatusChange = async (
    order: WebProductOrder,
    nextStatus: "Pending" | "Ready" | "Completed" | "Cancelled"
  ) => {
    setUpdatingId(order.id);
    try {
      const res = await ordersService.updateOrderStatus(order.id, nextStatus);
      toast.success(res.message || `Order ${order.order_number} marked as ${nextStatus}.`);
      setOrders((prev) =>
        prev.map((o) => (o.id === order.id ? { ...o, status: nextStatus } : o))
      );
      setSelectedOrder((prev) =>
        prev && prev.id === order.id ? { ...prev, status: nextStatus } : prev
      );
    } catch {
      toast.error("Failed to update order status.");
    } finally {
      setUpdatingId(null);
    }
  };

  const handleCheckoutOrder = (order: WebProductOrder) => {
    navigate(`${ROUTES.CHECKOUT}?orderRef=${encodeURIComponent(order.order_number)}`, {
      state: { order },
    });
  };

  const mapOrderToPrintableAppointment = (order: WebProductOrder | null): Appointment | null => {
    if (!order) return null;
    const formattedDt = formatOrderDateTime(order.created_at);
    const [datePart = "", ...timeParts] = formattedDt.split(" ");
    return {
      id: order.id,
      appointmentNumber: order.order_number,
      clientName: order.customer_name,
      clientPhone: order.customer_phone,
      serviceId: "",
      serviceName: order.items.map((i) => `${i.product_name} ×${i.quantity}`).join(", ") || "Web Order",
      staffId: "",
      staffName: "Web Store",
      durationMinutes: 0,
      date: datePart === "-" ? "" : datePart,
      time: timeParts.join(" ") || "12:00 PM",
      price: Number(order.total_amount || 0),
      status: "completed",
      hasInvoice: Boolean(order.invoice_id),
      invoiceId: order.invoice_id || undefined,
      invoiceNumber: order.order_number,
      notes: order.notes || undefined,
    };
  };

  const handleToggleColumn = (columnKey: string) => {
    setVisibleColumns((prev) => ({
      ...prev,
      [columnKey]: prev[columnKey] === false ? true : false,
    }));
  };

  const handleResetFilters = () => {
    setSearch("");
    setSearchField("all");
    setStatusFilter("all");
    setPage(1);
  };

  const displayedOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q || searchField === "all") return orders;
    return orders.filter((o) => {
      if (searchField === "order_number") {
        return o.order_number.toLowerCase().includes(q);
      }
      if (searchField === "customer_name") {
        return o.customer_name.toLowerCase().includes(q);
      }
      if (searchField === "customer_phone") {
        return o.customer_phone.toLowerCase().includes(q);
      }
      return true;
    });
  }, [orders, search, searchField]);

  const handleExportCsv = () => {
    if (displayedOrders.length === 0) {
      toast.error("No orders to export.");
      return;
    }
    const headers = ["Order #", "Customer", "Phone", "Items", "Total", "Date", "Status"];
    const rows = displayedOrders.map((o) => [
      `#${o.order_number}`,
      `"${(o.customer_name || "").replaceAll('"', '""')}"`,
      `"${(o.customer_phone || "").replaceAll('"', '""')}"`,
      String(o.items_count),
      String(o.total_amount),
      `"${o.created_at || ""}"`,
      o.status,
    ]);
    const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `web-orders-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const stats = useMemo(() => {
    const counts = { pending: 0, ready: 0, completed: 0 };
    for (const o of orders) {
      const st = o.status.toLowerCase();
      if (st === "pending") counts.pending += 1;
      else if (st === "ready") counts.ready += 1;
      else if (st === "completed") counts.completed += 1;
    }
    return counts;
  }, [orders]);

  const isFilterActive = statusFilter !== "all";

  return (
    <div className="flex flex-col gap-5 text-slate-900">
      <Header
        title="Web Orders"
        description="Online retail product orders placed from your Salora Share Web storefront."
        isLoading={isLoading}
        actions={
          <Button
            type="button"
            onClick={() => void fetchOrders()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-2xs hover:bg-slate-50 transition cursor-pointer"
          >
            <RefreshCw className={`size-3.5 ${isLoading ? "animate-spin" : ""}`} />
            <span>Refresh</span>
          </Button>
        }
      />

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Total Orders"
          value={total}
          icon={ShoppingBag}
          color="primary"
        />
        <StatCard
          label="Pending"
          value={stats.pending}
          icon={Clock}
          color="amber"
        />
        <StatCard
          label="Ready for Pickup"
          value={stats.ready}
          icon={PackageCheck}
          color="blue"
        />
        <StatCard
          label="Completed"
          value={stats.completed}
          icon={CheckCircle2}
          color="emerald"
        />
      </div>

      {/* Toolbar matching Product Table */}
      <TableToolbar
        search={search}
        onSearchChange={(val) => {
          setSearch(val);
          setPage(1);
        }}
        searchField={searchField}
        onSearchFieldChange={(field) => setSearchField(field as OrderSearchField)}
        searchFieldOptions={SEARCH_FIELD_OPTIONS}
        searchPlaceholder="Search web orders..."
        filterTitle="Filter Web Orders"
        isFilterActive={isFilterActive}
        activeFilterCount={isFilterActive ? 1 : 0}
        onResetFilters={handleResetFilters}
        filterPopoverContent={
          <div>
            <label className="flex items-center gap-1 font-medium text-slate-600 mb-1.5">
              <Activity className="size-3 text-slate-400" />
              <span>Order Status</span>
            </label>
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as OrderStatusFilter);
                setPage(1);
              }}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-700 outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 cursor-pointer shadow-2xs"
            >
              {STATUS_FILTER_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        }
        pageSize={pageSize}
        onPageSizeChange={(size) => {
          setPageSize(size);
          setPage(1);
        }}
        pageSizeOptions={[10, 50, 100]}
        availableColumns={AVAILABLE_ORDER_COLUMNS}
        visibleColumns={visibleColumns}
        onToggleColumn={handleToggleColumn}
        onExportCsv={handleExportCsv}
      />

      {/* Orders List */}
      {isLoading && orders.length === 0 ? (
        <TableSkeleton rows={6} columns={7} />
      ) : displayedOrders.length === 0 ? (
        <EmptyState
          size="sm"
          className="shadow-xs"
          title="No web orders found"
          description="Product orders placed by customers on your Share Web store will appear here."
        />
      ) : (
        <div className="flex flex-col gap-4">
          {/* Desktop Table matching ProductList */}
          <div className="hidden md:block overflow-x-auto rounded-2xl border border-slate-200/80 bg-white shadow-xs">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                  {visibleColumns.order !== false && (
                    <th scope="col" className="px-3.5 py-2.5 min-w-[160px]">
                      Order #
                    </th>
                  )}
                  {visibleColumns.customer !== false && (
                    <th scope="col" className="px-3 py-2.5 min-w-[180px]">
                      Customer
                    </th>
                  )}
                  {visibleColumns.items !== false && (
                    <th scope="col" className="px-3 py-2.5 min-w-[100px]">
                      Items
                    </th>
                  )}
                  {visibleColumns.total !== false && (
                    <th scope="col" className="px-3 py-2.5 text-right min-w-[120px]">
                      Total
                    </th>
                  )}
                  {visibleColumns.date !== false && (
                    <th scope="col" className="px-3 py-2.5 min-w-[140px]">
                      Date
                    </th>
                  )}
                  {visibleColumns.status !== false && (
                    <th scope="col" className="px-3 py-2.5 text-center min-w-[110px]">
                      Status
                    </th>
                  )}
                  {visibleColumns.actions !== false && (
                    <th
                      scope="col"
                      className="sticky right-0 z-20 bg-slate-50/95 backdrop-blur-xs px-3.5 py-2.5 text-center min-w-[120px]"
                    >
                      Actions
                    </th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-[11px]">
                {displayedOrders.map((order) => {
                  const badge = STATUS_BADGE_MAP[order.status.toLowerCase()] || {
                    pill: "bg-slate-100 text-slate-700",
                    dot: "bg-slate-400",
                  };
                  const isBusy = updatingId === order.id;

                  return (
                    <tr
                      key={order.id}
                      onClick={() => setSelectedOrder(order)}
                      className="hover:bg-slate-50/70 transition group cursor-pointer"
                    >
                      {visibleColumns.order !== false && (
                        <td className="px-3.5 py-2">
                          <div className="flex items-center gap-2.5">
                            <div className="size-8 shrink-0 rounded-md border border-slate-200 bg-slate-100 flex items-center justify-center">
                              <ShoppingBag className="size-4 text-slate-400" />
                            </div>
                            <span className="font-mono text-[10px] rounded bg-slate-100 px-1.5 py-0.5 font-semibold text-slate-700 group-hover:text-primary transition-colors">
                              #{order.order_number}
                            </span>
                          </div>
                        </td>
                      )}

                      {visibleColumns.customer !== false && (
                        <td className="px-3 py-2">
                          <div className="font-semibold text-slate-900">{order.customer_name}</div>
                          <div className="flex items-center gap-1 text-[10px] text-slate-500 mt-0.5">
                            <Phone className="size-2.5" />
                            <span>{order.customer_phone}</span>
                          </div>
                        </td>
                      )}

                      {visibleColumns.items !== false && (
                        <td className="px-3 py-2">
                          <span className="inline-flex items-center rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-700">
                            {order.items_count} {order.items_count === 1 ? "item" : "items"}
                          </span>
                        </td>
                      )}

                      {visibleColumns.total !== false && (
                        <td className="px-3 py-2 text-right font-medium text-slate-900">
                          {formatPrice(order.total_amount)}
                        </td>
                      )}

                      {visibleColumns.date !== false && (
                        <td className="px-3 py-2 text-slate-600 whitespace-nowrap">
                          {formatOrderDateTime(order.created_at)}
                        </td>
                      )}

                      {visibleColumns.status !== false && (
                        <td className="px-3 py-2 text-center">
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${badge.pill}`}
                          >
                            <span className={`size-1.5 rounded-full ${badge.dot}`} />
                            {order.status}
                          </span>
                        </td>
                      )}

                      {visibleColumns.actions !== false && (
                        <td
                          className="sticky right-0 z-10 bg-white group-hover:bg-slate-50/95 backdrop-blur-xs px-3.5 py-2 text-center"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div className="inline-flex items-center justify-center gap-1.5">
                            {order.status.toLowerCase() === "pending" && (
                              <Button
                                type="button"
                                disabled={isBusy}
                                onClick={() => void handleStatusChange(order, "Ready")}
                                className="rounded-lg bg-blue-600 hover:bg-blue-700 px-2 py-1 text-[10px] font-semibold text-white cursor-pointer disabled:opacity-50"
                              >
                                Mark Ready
                              </Button>
                            )}
                            {(order.status.toLowerCase() === "pending" ||
                              order.status.toLowerCase() === "ready") && (
                              <Button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleCheckoutOrder(order)}
                                className="inline-flex items-center gap-1 rounded-lg bg-primary hover:bg-primary/90 px-2.5 py-1 text-[10px] font-semibold text-white cursor-pointer disabled:opacity-50"
                              >
                                <CreditCard className="size-3" />
                                <span>Checkout</span>
                              </Button>
                            )}
                            {(order.status.toLowerCase() === "completed" ||
                              Boolean(order.invoice_id)) && (
                              <button
                                type="button"
                                onClick={() => setPrintingOrder(order)}
                                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[10px] font-semibold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
                                aria-label="Print bill"
                                title="Print / Re-print Bill"
                              >
                                <Printer className="size-3" />
                                <span>Print Bill</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => setSelectedOrder(order)}
                              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-primary transition cursor-pointer"
                              aria-label="View order details"
                              title="View Order Details"
                            >
                              <Eye className="size-3.5" />
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Cards */}
          <div className="flex flex-col gap-3 md:hidden">
            {displayedOrders.map((order) => {
              const badge = STATUS_BADGE_MAP[order.status.toLowerCase()] || {
                pill: "bg-slate-100 text-slate-700",
                dot: "bg-slate-400",
              };
              return (
                <div
                  key={order.id}
                  onClick={() => setSelectedOrder(order)}
                  className="rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-xs space-y-2.5 cursor-pointer hover:border-slate-300 transition"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-mono text-xs font-bold text-slate-900">
                        #{order.order_number}
                      </div>
                      <div className="text-xs font-semibold text-slate-800">
                        {order.customer_name}
                      </div>
                      <div className="text-[11px] text-slate-500">{order.customer_phone}</div>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${badge.pill}`}
                    >
                      <span className={`size-1.5 rounded-full ${badge.dot}`} />
                      {order.status}
                    </span>
                  </div>
                  <div className="flex items-center justify-between border-t border-slate-100 pt-2 text-xs">
                    <span className="font-bold text-primary">{formatPrice(order.total_amount)}</span>
                    <Button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedOrder(order);
                      }}
                      className="rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-700"
                    >
                      View Items
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>

          <Pagination
            currentPage={page}
            totalPages={Math.max(1, Math.ceil(total / pageSize))}
            totalItems={total}
            pageSize={pageSize}
            onPageChange={setPage}
          />
        </div>
      )}

      {/* Order Details Side Panel */}
      <SidePanel
        isOpen={Boolean(selectedOrder)}
        onClose={() => setSelectedOrder(null)}
        title={selectedOrder ? `Order #${selectedOrder.order_number}` : "Order Details"}
        description={selectedOrder?.created_at ? formatOrderDateTime(selectedOrder.created_at) : undefined}
      >
        {selectedOrder && (
          <div className="space-y-5 text-xs">
            <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-4 space-y-1.5">
              <div className="font-semibold text-slate-900">{selectedOrder.customer_name}</div>
              <div className="text-slate-600">{selectedOrder.customer_phone}</div>
              <div className="pt-1">
                {(() => {
                  const badge = STATUS_BADGE_MAP[selectedOrder.status.toLowerCase()] || {
                    pill: "bg-slate-100 text-slate-700",
                    dot: "bg-slate-400",
                  };
                  return (
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${badge.pill}`}
                    >
                      <span className={`size-1.5 rounded-full ${badge.dot}`} />
                      {selectedOrder.status}
                    </span>
                  );
                })()}
              </div>
            </div>

            <div className="space-y-2">
              <h4 className="font-bold text-slate-800 uppercase text-[11px] tracking-wider">
                Ordered Products
              </h4>
              <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
                {selectedOrder.items.map((item, idx) => (
                  <div key={`${item.product_id}-${idx}`} className="flex items-center justify-between p-3">
                    <div>
                      <div className="font-semibold text-slate-900">{item.product_name}</div>
                      <div className="text-[11px] text-slate-500">
                        {item.quantity} × {formatPrice(item.unit_price)}
                      </div>
                    </div>
                    <div className="font-bold text-slate-900">{formatPrice(item.line_total)}</div>
                  </div>
                ))}
              </div>
              <div className="flex items-center justify-between pt-2 text-sm font-bold text-slate-900">
                <span>Total Amount</span>
                <span className="text-primary">{formatPrice(selectedOrder.total_amount)}</span>
              </div>
            </div>

            {selectedOrder.status.toLowerCase() !== "completed" &&
              selectedOrder.status.toLowerCase() !== "cancelled" && (
                <div className="flex flex-wrap gap-2 pt-3 border-t border-slate-100">
                  {selectedOrder.status.toLowerCase() === "pending" && (
                    <Button
                      type="button"
                      disabled={updatingId === selectedOrder.id}
                      onClick={() => void handleStatusChange(selectedOrder, "Ready")}
                      className="flex-1 rounded-xl bg-blue-600 hover:bg-blue-700 py-2 text-xs font-semibold text-white cursor-pointer"
                    >
                      Mark Ready for Pickup
                    </Button>
                  )}
                  <Button
                    type="button"
                    disabled={updatingId === selectedOrder.id}
                    onClick={() => handleCheckoutOrder(selectedOrder)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-primary hover:bg-primary/90 py-2 text-xs font-semibold text-white cursor-pointer"
                  >
                    <CreditCard className="size-3.5" />
                    <span>Proceed to Checkout</span>
                  </Button>
                  <Button
                    type="button"
                    disabled={updatingId === selectedOrder.id}
                    onClick={() => void handleStatusChange(selectedOrder, "Cancelled")}
                    className="inline-flex items-center justify-center gap-1 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 px-3 py-2 text-xs font-semibold text-rose-700 cursor-pointer"
                  >
                    <XCircle className="size-3.5" />
                    <span>Cancel</span>
                  </Button>
                </div>
              )}

            {(selectedOrder.status.toLowerCase() === "completed" ||
              Boolean(selectedOrder.invoice_id)) && (
              <div className="pt-3 border-t border-slate-100">
                <Button
                  type="button"
                  onClick={() => setPrintingOrder(selectedOrder)}
                  className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 py-2 text-xs font-semibold text-slate-700 cursor-pointer"
                >
                  <Printer className="size-3.5" />
                  <span>Print / Share Bill</span>
                </Button>
              </div>
            )}
          </div>
        )}
      </SidePanel>

      {/* Print / Re-print Bill Modal */}
      <AppointmentInvoiceModal
        isOpen={Boolean(printingOrder)}
        onClose={() => setPrintingOrder(null)}
        appointment={mapOrderToPrintableAppointment(printingOrder)}
      />
    </div>
  );
}

export default Orders;
