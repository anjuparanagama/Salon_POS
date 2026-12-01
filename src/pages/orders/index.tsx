import { useCallback, useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  Clock,
  Eye,
  PackageCheck,
  Phone,
  RefreshCw,
  ShoppingBag,
  XCircle,
} from "lucide-react";
import Header from "../../components/header";
import { StatCard } from "../../components/stat-card";
import TableToolbar from "../../components/table-toolbar";
import { TableSkeleton } from "../../components/skeleton";
import { EmptyState } from "../../components/empty-state";
import Pagination from "../../components/pagination";
import SidePanel from "../../components/side-panel";
import { Button } from "../../components/button";
import { toast } from "../../components/toast";
import { formatPrice } from "../../helpers/price.helper";
import { ordersService, type WebProductOrder } from "../../services/orders.service";

type OrderStatusFilter = "all" | "Pending" | "Ready" | "Completed" | "Cancelled";

const STATUS_BADGE_MAP: Record<string, string> = {
  pending: "bg-amber-50 text-amber-700 border-amber-200",
  ready: "bg-blue-50 text-blue-700 border-blue-200",
  completed: "bg-emerald-50 text-emerald-700 border-emerald-200",
  cancelled: "bg-rose-50 text-rose-700 border-rose-200",
};

const STATUS_FILTER_OPTIONS = [
  { label: "All Orders", value: "all" },
  { label: "Pending", value: "Pending" },
  { label: "Ready for Pickup", value: "Ready" },
  { label: "Completed", value: "Completed" },
  { label: "Cancelled", value: "Cancelled" },
];

export function Orders() {
  const [orders, setOrders] = useState<WebProductOrder[]>([]);
  const [total, setTotal] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<OrderStatusFilter>("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [selectedOrder, setSelectedOrder] = useState<WebProductOrder | null>(null);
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

      {/* Toolbar */}
      <TableToolbar
        search={search}
        onSearchChange={(val) => {
          setSearch(val);
          setPage(1);
        }}
        searchPlaceholder="Search order # (ORD-...), customer, or phone..."
        pageSize={pageSize}
        onPageSizeChange={(size) => {
          setPageSize(size);
          setPage(1);
        }}
        extraLeft={
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as OrderStatusFilter);
              setPage(1);
            }}
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 outline-none focus:border-primary"
          >
            {STATUS_FILTER_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        }
      />

      {/* Orders List */}
      {isLoading && orders.length === 0 ? (
        <TableSkeleton rows={6} columns={6} />
      ) : orders.length === 0 ? (
        <EmptyState
          title="No web orders found"
          description="Product orders placed by customers on your Share Web store will appear here."
        />
      ) : (
        <div className="flex flex-col gap-4">
          {/* Desktop Table */}
          <div className="hidden md:block overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase text-[11px] font-semibold">
                <tr>
                  <th className="py-3 px-4">Order #</th>
                  <th className="py-3 px-4">Customer</th>
                  <th className="py-3 px-4">Items</th>
                  <th className="py-3 px-4">Total</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {orders.map((order) => {
                  const badgeStyle =
                    STATUS_BADGE_MAP[order.status.toLowerCase()] ||
                    "bg-slate-100 text-slate-700 border-slate-200";
                  const isBusy = updatingId === order.id;

                  return (
                    <tr key={order.id} className="hover:bg-slate-50/70 transition">
                      <td className="py-3.5 px-4 font-mono font-bold text-slate-900">
                        #{order.order_number}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-slate-900">{order.customer_name}</div>
                        <div className="flex items-center gap-1 text-[11px] text-slate-500 mt-0.5">
                          <Phone className="size-3" />
                          <span>{order.customer_phone}</span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-slate-600">
                        {order.items_count} {order.items_count === 1 ? "item" : "items"}
                      </td>
                      <td className="py-3.5 px-4 font-semibold text-slate-900">
                        {formatPrice(order.total_amount)}
                      </td>
                      <td className="py-3.5 px-4 text-slate-500 whitespace-nowrap">
                        {order.created_at || "—"}
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${badgeStyle}`}
                        >
                          {order.status}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          {order.status.toLowerCase() === "pending" && (
                            <Button
                              type="button"
                              disabled={isBusy}
                              onClick={() => void handleStatusChange(order, "Ready")}
                              className="rounded-lg bg-blue-600 hover:bg-blue-700 px-2.5 py-1 text-[11px] font-semibold text-white cursor-pointer disabled:opacity-50"
                            >
                              Mark Ready
                            </Button>
                          )}
                          {order.status.toLowerCase() === "ready" && (
                            <Button
                              type="button"
                              disabled={isBusy}
                              onClick={() => void handleStatusChange(order, "Completed")}
                              className="rounded-lg bg-emerald-600 hover:bg-emerald-700 px-2.5 py-1 text-[11px] font-semibold text-white cursor-pointer disabled:opacity-50"
                            >
                              Complete
                            </Button>
                          )}
                          <Button
                            type="button"
                            onClick={() => setSelectedOrder(order)}
                            className="rounded-lg border border-slate-200 bg-white hover:bg-slate-50 p-1.5 text-slate-600 cursor-pointer"
                            aria-label="View order details"
                          >
                            <Eye className="size-3.5" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Cards */}
          <div className="flex flex-col gap-3 md:hidden">
            {orders.map((order) => {
              const badgeStyle =
                STATUS_BADGE_MAP[order.status.toLowerCase()] ||
                "bg-slate-100 text-slate-700 border-slate-200";
              return (
                <div
                  key={order.id}
                  className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs space-y-2.5"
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
                      className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold ${badgeStyle}`}
                    >
                      {order.status}
                    </span>
                  </div>
                  <div className="flex items-center justify-between border-t border-slate-100 pt-2 text-xs">
                    <span className="font-bold text-primary">{formatPrice(order.total_amount)}</span>
                    <Button
                      type="button"
                      onClick={() => setSelectedOrder(order)}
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
        description={selectedOrder?.created_at || undefined}
      >
        {selectedOrder && (
          <div className="space-y-5 text-xs">
            <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-4 space-y-1.5">
              <div className="font-semibold text-slate-900">{selectedOrder.customer_name}</div>
              <div className="text-slate-600">{selectedOrder.customer_phone}</div>
              <div className="pt-1">
                <span
                  className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                    STATUS_BADGE_MAP[selectedOrder.status.toLowerCase()] ||
                    "bg-slate-100 text-slate-700 border-slate-200"
                  }`}
                >
                  {selectedOrder.status}
                </span>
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
                    onClick={() => void handleStatusChange(selectedOrder, "Completed")}
                    className="flex-1 rounded-xl bg-emerald-600 hover:bg-emerald-700 py-2 text-xs font-semibold text-white cursor-pointer"
                  >
                    Mark Completed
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
          </div>
        )}
      </SidePanel>
    </div>
  );
}

export default Orders;
