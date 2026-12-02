import { useState, useMemo, useEffect } from "react";
import { useSearchParams } from "react-router";
import { useTranslation } from "react-i18next";
import { UserPlus, RefreshCw, AlertCircle } from "lucide-react";
import Pagination from "../../components/pagination";
import type {
  Customer,
  CustomerFilterState,
  CustomerFormData,
  CustomerStats as CustomerStatsType,
} from "../../interface/customer.types";
import { formatCleanPhone, normalizePhoneKey } from "../../helpers/phone.helper";

import CustomerStats from "./components/customer-stats";
import CustomerFilters from "./components/customer-filters";
import CustomerList from "./components/customer-list";
import CustomerPanel from "./components/customer-panel";
import CustomerViewPanel from "./components/customer-view-panel";
import Header from "../../components/header";
import { useCustomers } from "../../hooks/customers";
import { Button } from "../../components/button";
import { useConfirmationModal } from "../../components/confirmation-modal";

export function Customers() {
  const { t } = useTranslation(["common"]);
  const [searchParams] = useSearchParams();
  const urlQuery = searchParams.get("q") || "";

  const [filters, setFilters] = useState<CustomerFilterState>({
    search: urlQuery,
    searchField: urlQuery ? "all" : "name",
    gender: "all",
    sortBy: "recent",
  });

  useEffect(() => {
    if (urlQuery) {
      setFilters((prev) => ({ ...prev, search: urlQuery, searchField: "all" }));
      setCurrentPage(1);
    }
  }, [urlQuery]);

  const [pageSize, setPageSize] = useState<number>(10);
  const [currentPage, setCurrentPage] = useState<number>(1);

  const [visibleColumns, setVisibleColumns] = useState<Record<string, boolean>>({
    name: true,
    contact: true,
    lastVisit: true,
    visitsSpend: true,
    history: true,
    actions: true,
  });

  const {
    customers,
    stats,
    isLoading,
    error,
    createCustomer,
    updateCustomer,
    deleteCustomer,
    fetchAll,
  } = useCustomers({
    pageSize: 100,
  });

  const { confirm, ConfirmationDialog } = useConfirmationModal();

  const [isPanelOpen, setIsPanelOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  const [historyCustomer, setHistoryCustomer] = useState<Customer | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const handleFilterChange = (updated: Partial<CustomerFilterState>) => {
    setFilters((prev) => ({ ...prev, ...updated }));
    setCurrentPage(1);
  };

  const handleToggleColumn = (columnKey: string) => {
    setVisibleColumns((prev) => ({
      ...prev,
      [columnKey]: prev[columnKey] === false ? true : false,
    }));
  };

  const handleOpenAdd = () => {
    setActionError(null);
    setEditingCustomer(null);
    setIsPanelOpen(true);
  };

  const handleOpenEdit = (customer: Customer) => {
    setActionError(null);
    setEditingCustomer(customer);
    setIsPanelOpen(true);
  };

  const handleOpenHistory = (customer: Customer) => {
    setHistoryCustomer(customer);
  };

  const handleDelete = async (customerId: string) => {
    const confirmed = await confirm({
      title: "Delete Customer",
      message: "Are you sure you want to delete this customer record? Their appointment history, preferences, and notes will be permanently removed.",
      confirmText: "Delete Customer",
      cancelText: "Cancel",
      variant: "danger",
    });
    if (!confirmed) return;

    setActionError(null);
    try {
      await deleteCustomer(customerId);
    } catch (err: any) {
      setActionError(err.message || "Failed to delete customer");
    }
  };

  const handleSaveCustomer = async (data: CustomerFormData) => {
    const cleanData: CustomerFormData = {
      ...data,
      name: data.name.trim(),
      phone: formatCleanPhone(data.phone),
      email: data.email.trim(),
    };
    setActionError(null);
    setIsSubmitting(true);
    try {
      if (editingCustomer) {
        await updateCustomer(editingCustomer.id, cleanData);
      } else {
        await createCustomer(cleanData);
      }
      setIsPanelOpen(false);
    } catch (err: any) {
      setActionError(err.message || "Failed to save customer");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Group/categorize customers by normalized mobile number so duplicate records merge cleanly
  const groupedCustomers = useMemo(() => {
    const groups = new Map<string, Customer[]>();
    for (const c of customers) {
      const key = normalizePhoneKey(c.phone) || `id:${c.id}`;
      const list = groups.get(key) || [];
      list.push(c);
      groups.set(key, list);
    }

    const merged: Customer[] = [];
    for (const group of groups.values()) {
      if (group.length === 1) {
        merged.push(group[0]);
        continue;
      }

      // Pick primary record: highest totalVisits, then latest lastVisit, then earliest createdAt
      const sorted = [...group].sort((a, b) => {
        if (b.totalVisits !== a.totalVisits) return b.totalVisits - a.totalVisits;
        const tA = a.lastVisit ? new Date(a.lastVisit).getTime() : 0;
        const tB = b.lastVisit ? new Date(b.lastVisit).getTime() : 0;
        return tB - tA;
      });
      const primary = sorted[0];

      const totalVisits = group.reduce((sum, r) => sum + (r.totalVisits || 0), 0);
      const totalSpent = group.reduce((sum, r) => sum + (r.totalSpent || 0), 0);
      const latestVisit = group
        .map((r) => r.lastVisit)
        .filter((d): d is string => Boolean(d))
        .sort((a, b) => new Date(b).getTime() - new Date(a).getTime())[0] ?? null;

      const primaryNameNorm = primary.name.trim().toLowerCase();
      const altNamesMap = new Map<string, string>();
      for (const r of group) {
        const trimmed = r.name.trim();
        const norm = trimmed.toLowerCase();
        if (trimmed && norm !== primaryNameNorm && !altNamesMap.has(norm)) {
          altNamesMap.set(norm, trimmed);
        }
      }

      const bestEmail = primary.email || group.find((r) => r.email)?.email || "";
      const mergedHistory = group.flatMap((r) => r.serviceHistory || []);

      merged.push({
        ...primary,
        phone: formatCleanPhone(primary.phone) || primary.phone,
        email: bestEmail,
        totalVisits,
        totalSpent,
        lastVisit: latestVisit,
        serviceHistory: mergedHistory.length > 0 ? mergedHistory : primary.serviceHistory,
        alternateNames: Array.from(altNamesMap.values()),
        mergedCount: group.length,
      });
    }
    return merged;
  }, [customers]);

  const groupedStats: CustomerStatsType = useMemo(() => {
    const totalCustomers = groupedCustomers.length;
    const totalVisits = groupedCustomers.reduce((sum, c) => sum + (c.totalVisits || 0), 0);
    const totalRevenue = groupedCustomers.reduce((sum, c) => sum + (c.totalSpent || 0), 0);
    return {
      totalCustomers,
      totalVisits: totalVisits || stats.totalVisits,
      totalRevenue: totalRevenue || stats.totalRevenue,
      avgSpendPerCustomer: totalCustomers > 0 ? totalRevenue / totalCustomers : 0,
    };
  }, [groupedCustomers, stats.totalVisits, stats.totalRevenue]);

  // Filter and sort grouped customers
  const filteredCustomers = useMemo(() => {
    return groupedCustomers
      .filter((c) => {
        if (filters.search.trim()) {
          const query = filters.search.toLowerCase().trim();
          const normQueryPhone = normalizePhoneKey(query);
          const normCustPhone = normalizePhoneKey(c.phone);
          const searchField = filters.searchField || "name";
          const altMatch = (c.alternateNames || []).some((n) =>
            n.toLowerCase().includes(query)
          );

          if (searchField === "name") {
            if (!c.name.toLowerCase().includes(query) && !altMatch) return false;
          } else if (searchField === "phone") {
            const phoneMatches =
              c.phone.toLowerCase().includes(query) ||
              (normQueryPhone.length >= 3 && normCustPhone.includes(normQueryPhone));
            if (!phoneMatches) return false;
          } else if (searchField === "email") {
            if (!c.email.toLowerCase().includes(query)) return false;
          } else {
            // "all"
            const matchesName = c.name.toLowerCase().includes(query) || altMatch;
            const matchesPhone =
              c.phone.toLowerCase().includes(query) ||
              (normQueryPhone.length >= 3 && normCustPhone.includes(normQueryPhone));
            const matchesEmail = c.email.toLowerCase().includes(query);
            if (!matchesName && !matchesPhone && !matchesEmail) return false;
          }
        }

        if (filters.gender !== "all" && c.gender !== filters.gender) {
          return false;
        }

        return true;
      })
      .sort((a, b) => {
        if (filters.sortBy === "visits") return b.totalVisits - a.totalVisits;
        if (filters.sortBy === "spent") return b.totalSpent - a.totalSpent;
        if (filters.sortBy === "name") return a.name.localeCompare(b.name);
        // Default: most recent visit
        const timeA = a.lastVisit ? new Date(a.lastVisit).getTime() : 0;
        const timeB = b.lastVisit ? new Date(b.lastVisit).getTime() : 0;
        return timeB - timeA;
      });
  }, [groupedCustomers, filters]);

  // Paginated customers slice
  const paginatedCustomers = useMemo(() => {
    const startIndex = (currentPage - 1) * pageSize;
    return filteredCustomers.slice(startIndex, startIndex + pageSize);
  }, [filteredCustomers, currentPage, pageSize]);

  const totalPages = Math.ceil(filteredCustomers.length / pageSize);

  // Export CSV handler
  const handleExportCsv = () => {
    if (filteredCustomers.length === 0) return;

    const headers = ["Customer Name", "Phone Number", "Email", "Gender", "Total Visits", "Total Spent", "Last Visit"];
    const rows = filteredCustomers.map((c) => [
      `"${c.name.replace(/"/g, '""')}"`,
      `"${c.phone}"`,
      `"${c.email || ""}"`,
      `"${c.gender}"`,
      c.totalVisits,
      c.totalSpent,
      `"${c.lastVisit || ""}"`,
    ]);

    const csvContent = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `customers_export_${new Date().toISOString().split("T")[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="flex flex-col gap-5 text-slate-900">
      {/* Top Header */}
      <Header
        title={t("customers.title", "Customer Directory")}
        description={t(
          "customers.subtitle",
          "Track salon clients, visits, spends, and complete service histories."
        )}
        actions={
          <div className="flex items-center gap-2">
            <Button
              type="button"
              onClick={() => fetchAll()}
              className="inline-flex items-center justify-center p-2 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 transition cursor-pointer"
              title="Refresh"
            >
              <RefreshCw className={`size-4 ${isLoading ? "animate-spin text-primary" : ""}`} />
            </Button>
            <Button
              type="button"
              onClick={handleOpenAdd}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-primary-dark cursor-pointer"
            >
              <UserPlus className="size-4" />
              <span>{t("customers.addCustomer", "New Customer")}</span>
            </Button>
          </div>
        }
      />

      {/* Action / Error Banner */}
      {(error || actionError) && (
        <div className="flex items-center justify-between gap-3 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
          <div className="flex items-center gap-2">
            <AlertCircle className="size-4 shrink-0 text-rose-600" />
            <span>{actionError || error}</span>
          </div>
          <Button
            type="button"
            onClick={() => setActionError(null)}
            className="font-semibold text-rose-700 hover:underline cursor-pointer"
          >
            Dismiss
          </Button>
        </div>
      )}

      {/* KPI Stats */}
      <CustomerStats stats={groupedStats} isLoading={isLoading} />

      {/* Filters Bar (Exact Appointment Page Pattern) */}
      <CustomerFilters
        filters={filters}
        onFilterChange={handleFilterChange}
        pageSize={pageSize}
        onPageSizeChange={(newSize) => {
          setPageSize(newSize);
          setCurrentPage(1);
        }}
        visibleColumns={visibleColumns}
        onToggleColumn={handleToggleColumn}
        onExportCsv={handleExportCsv}
      />

      {/* Customers List Table */}
      <CustomerList
        customers={paginatedCustomers}
        isLoading={isLoading}
        visibleColumns={visibleColumns}
        onEdit={handleOpenEdit}
        onDelete={handleDelete}
        onViewHistory={handleOpenHistory}
      />

      {/* Pagination Footer */}
      {filteredCustomers.length > 0 && (
        <Pagination
          currentPage={currentPage}
          totalPages={Math.max(1, totalPages)}
          totalItems={filteredCustomers.length}
          pageSize={pageSize}
          onPageChange={setCurrentPage}
          itemLabel="customers"
          className="mt-1"
        />
      )}

      {/* Customer Create/Edit Drawer Side Panel */}
      <CustomerPanel
        isOpen={isPanelOpen}
        onClose={() => setIsPanelOpen(false)}
        onSubmit={handleSaveCustomer}
        editingCustomer={editingCustomer}
        isLoading={isSubmitting}
      />

      {/* Service History / Customer View Drawer Side Panel */}
      <CustomerViewPanel
        isOpen={!!historyCustomer}
        onClose={() => setHistoryCustomer(null)}
        customer={historyCustomer}
        onEdit={handleOpenEdit}
      />

      {/* Confirmation Modal Dialog */}
      <ConfirmationDialog />
    </div>
  );
}

export default Customers;
