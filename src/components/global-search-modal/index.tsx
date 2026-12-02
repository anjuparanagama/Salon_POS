import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router";
import {
  ArrowRight,
  Calendar,
  CreditCard,
  LayoutDashboard,
  Package,
  Scissors,
  Search,
  Settings,
  ShoppingBag,
  Users,
  Wallet,
  X,
} from "lucide-react";
import { ROUTES } from "../../routes/sidebar.routes";
import { appointmentsService } from "../../services/appointments.service";
import { customersService } from "../../services/customers.service";
import { ordersService } from "../../services/orders.service";
import { productsService } from "../../services/products.service";
import { servicesService } from "../../services/services.service";
import { formatPrice } from "../../helpers/price.helper";
import { formatAppointmentId } from "../../helpers/format-id.helper";
import { normalizePhoneKey } from "../../helpers/phone.helper";

export type GlobalSearchModalProps = {
  isOpen: boolean;
  onClose: () => void;
};

type SearchResultItem = {
  id: string;
  category: "Pages" | "Appointments" | "Customers" | "Web Orders" | "Products" | "Services";
  title: string;
  subtitle: string;
  badge?: string;
  to: string;
  state?: Record<string, unknown>;
  icon: typeof Search;
};

const QUICK_PAGES: SearchResultItem[] = [
  {
    id: "page-pos",
    category: "Pages",
    title: "POS Terminal Checkout",
    subtitle: "Open walk-in billing & quick checkout",
    badge: "Action",
    to: ROUTES.CHECKOUT,
    state: { fresh: true },
    icon: CreditCard,
  },
  {
    id: "page-dashboard",
    category: "Pages",
    title: "Dashboard",
    subtitle: "Overview, daily revenue & charts",
    to: ROUTES.DASHBOARD,
    icon: LayoutDashboard,
  },
  {
    id: "page-appointments",
    category: "Pages",
    title: "Appointments",
    subtitle: "Bookings table & calendar view",
    to: ROUTES.APPOINTMENTS,
    icon: Calendar,
  },
  {
    id: "page-orders",
    category: "Pages",
    title: "Web Orders",
    subtitle: "Online retail product orders from Share Web",
    to: ROUTES.ORDERS,
    icon: ShoppingBag,
  },
  {
    id: "page-customers",
    category: "Pages",
    title: "Customers",
    subtitle: "Client directory, visits & spend history",
    to: ROUTES.CUSTOMERS,
    icon: Users,
  },
  {
    id: "page-products",
    category: "Pages",
    title: "Products & Inventory",
    subtitle: "Retail stock, pricing & SKU catalog",
    to: ROUTES.PRODUCTS,
    icon: Package,
  },
  {
    id: "page-services",
    category: "Pages",
    title: "Services",
    subtitle: "Salon treatments & service pricing",
    to: ROUTES.SERVICES,
    icon: Scissors,
  },
  {
    id: "page-income",
    category: "Pages",
    title: "Ledger · Income",
    subtitle: "Sales ledger & payment records",
    to: ROUTES.LEDGER_INCOME,
    icon: Wallet,
  },
  {
    id: "page-settings",
    category: "Pages",
    title: "Settings",
    subtitle: "Salon profile, invoice templates & Share Web",
    to: ROUTES.SETTINGS,
    icon: Settings,
  },
];

export function GlobalSearchModal({ isOpen, onClose }: GlobalSearchModalProps) {
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const [remoteResults, setRemoteResults] = useState<SearchResultItem[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);

  // Focus input when modal opens & reset query on close
  useEffect(() => {
    if (isOpen) {
      setActiveIndex(0);
      const timer = setTimeout(() => inputRef.current?.focus(), 40);
      return () => clearTimeout(timer);
    } else {
      setQuery("");
      setRemoteResults([]);
    }
  }, [isOpen]);

  // Debounced multi-entity search when query has >= 2 characters
  useEffect(() => {
    if (!isOpen) return;
    const q = query.trim();
    if (q.length < 2) {
      setRemoteResults([]);
      setIsSearching(false);
      return;
    }

    let cancelled = false;
    setIsSearching(true);

    const timer = setTimeout(async () => {
      const qLower = q.toLowerCase();
      const normPhone = normalizePhoneKey(q);

      const [aptsRes, custsRes, ordersRes, prodsRes, svcsRes] = await Promise.allSettled([
        appointmentsService.getAppointments({ pageSize: 100 }),
        customersService.getCustomers({ pageSize: 100 }),
        ordersService.getOrders({ search: q, page_size: 5 }),
        productsService.getProducts({ pageSize: 100 }),
        servicesService.getServicesList(),
      ]);

      if (cancelled) return;

      const items: SearchResultItem[] = [];

      // 1. Appointments
      if (aptsRes.status === "fulfilled") {
        const matchedApts = (aptsRes.value.items || [])
          .filter((a) => {
            const aptId = formatAppointmentId(a).toLowerCase();
            const cName = (a.clientName || "").toLowerCase();
            const cPhone = (a.clientPhone || "").toLowerCase();
            const svc = (a.serviceName || "").toLowerCase();
            return (
              aptId.includes(qLower) ||
              cName.includes(qLower) ||
              cPhone.includes(qLower) ||
              (normPhone.length >= 3 && normalizePhoneKey(a.clientPhone).includes(normPhone)) ||
              svc.includes(qLower)
            );
          })
          .slice(0, 5);

        for (const a of matchedApts) {
          items.push({
            id: `apt-${a.id}`,
            category: "Appointments",
            title: `${formatAppointmentId(a)} · ${a.clientName || "Client"}`,
            subtitle: `${a.serviceName || "Service"} • ${a.date || ""} ${a.time || ""}`,
            badge: a.status,
            to: ROUTES.APPOINTMENTS,
            icon: Calendar,
          });
        }
      }

      // 2. Web Orders
      if (ordersRes.status === "fulfilled") {
        for (const o of (ordersRes.value.items || []).slice(0, 5)) {
          items.push({
            id: `ord-${o.id}`,
            category: "Web Orders",
            title: `#${o.order_number} · ${o.customer_name}`,
            subtitle: `${o.items_count} item${o.items_count !== 1 ? "s" : ""} • ${formatPrice(o.total_amount)}`,
            badge: o.status,
            to: ROUTES.ORDERS,
            icon: ShoppingBag,
          });
        }
      }

      // 3. Customers
      if (custsRes.status === "fulfilled") {
        const matchedCusts = (custsRes.value.items || [])
          .filter((c) => {
            const nameMatch = c.name.toLowerCase().includes(qLower);
            const phoneMatch =
              c.phone.toLowerCase().includes(qLower) ||
              (normPhone.length >= 3 && normalizePhoneKey(c.phone).includes(normPhone));
            const emailMatch = (c.email || "").toLowerCase().includes(qLower);
            return nameMatch || phoneMatch || emailMatch;
          })
          .slice(0, 5);

        for (const c of matchedCusts) {
          items.push({
            id: `cust-${c.id}`,
            category: "Customers",
            title: c.name,
            subtitle: `${c.phone} • ${c.totalVisits} visit${c.totalVisits !== 1 ? "s" : ""}`,
            badge: formatPrice(c.totalSpent),
            to: ROUTES.CUSTOMERS,
            icon: Users,
          });
        }
      }

      // 4. Products
      if (prodsRes.status === "fulfilled") {
        const matchedProds = (prodsRes.value.items || [])
          .filter(
            (p) =>
              p.name.toLowerCase().includes(qLower) ||
              p.sku.toLowerCase().includes(qLower) ||
              (p.brand || "").toLowerCase().includes(qLower)
          )
          .slice(0, 5);

        for (const p of matchedProds) {
          items.push({
            id: `prod-${p.id}`,
            category: "Products",
            title: p.name,
            subtitle: `SKU: ${p.sku} • ${p.stock} in stock`,
            badge: formatPrice(p.sellingPrice),
            to: ROUTES.PRODUCTS,
            icon: Package,
          });
        }
      }

      // 5. Services
      if (svcsRes.status === "fulfilled") {
        const matchedSvcs = (svcsRes.value || [])
          .filter((s) => s.name.toLowerCase().includes(qLower))
          .slice(0, 5);

        for (const s of matchedSvcs) {
          items.push({
            id: `svc-${s.id}`,
            category: "Services",
            title: s.name,
            subtitle: `${s.duration} mins`,
            badge: formatPrice(s.price),
            to: ROUTES.SERVICES,
            icon: Scissors,
          });
        }
      }

      setRemoteResults(items);
      setActiveIndex(0);
      setIsSearching(false);
    }, 250);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query, isOpen]);

  const pageResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return QUICK_PAGES;
    return QUICK_PAGES.filter(
      (p) => p.title.toLowerCase().includes(q) || p.subtitle.toLowerCase().includes(q)
    );
  }, [query]);

  const allResults = useMemo(
    () => [...remoteResults, ...pageResults],
    [remoteResults, pageResults]
  );

  const handleSelect = (item: SearchResultItem) => {
    onClose();
    navigate(item.to, item.state ? { state: item.state } : undefined);
  };

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        setActiveIndex((prev) => (allResults.length > 0 ? (prev + 1) % allResults.length : 0));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setActiveIndex((prev) =>
          allResults.length > 0 ? (prev - 1 + allResults.length) % allResults.length : 0
        );
      } else if (e.key === "Enter" && allResults[activeIndex]) {
        e.preventDefault();
        handleSelect(allResults[activeIndex]);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, allResults, activeIndex]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-slate-950/50 backdrop-blur-xs pt-16 sm:pt-24 px-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search Input */}
        <div className="flex items-center gap-3 border-b border-slate-100 px-4 py-3.5">
          <Search className="size-4 text-primary shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search appointments (#APT-), web orders (#ORD-), customers, products, or pages..."
            className="w-full bg-transparent text-sm text-slate-900 placeholder:text-slate-400 outline-none"
          />
          {isSearching && (
            <span className="text-[11px] font-medium text-primary shrink-0">Searching...</span>
          )}
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer"
            aria-label="Close search"
          >
            <X className="size-4" />
          </button>
        </div>

        {/* Results */}
        <div className="max-h-[420px] overflow-y-auto p-2">
          {allResults.length === 0 ? (
            <div className="py-12 text-center text-xs text-slate-400">
              No matching records or pages found for &ldquo;{query}&rdquo;.
            </div>
          ) : (
            <div className="space-y-1">
              {allResults.map((item, idx) => {
                const Icon = item.icon;
                const isActive = idx === activeIndex;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={() => handleSelect(item)}
                    className={`w-full flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition cursor-pointer ${
                      isActive ? "bg-rose-50/90 text-slate-900" : "hover:bg-slate-50 text-slate-700"
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`size-8 rounded-lg flex items-center justify-center shrink-0 ${
                          isActive ? "bg-primary text-white" : "bg-slate-100 text-slate-500"
                        }`}
                      >
                        <Icon className="size-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-slate-900 truncate">
                          {item.title}
                        </div>
                        <div className="text-[11px] text-slate-500 truncate">{item.subtitle}</div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {item.badge && (
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-700 capitalize">
                          {item.badge}
                        </span>
                      )}
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                        {item.category}
                      </span>
                      <ArrowRight
                        className={`size-3.5 ${isActive ? "text-primary" : "text-slate-300"}`}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer Hints */}
        <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/70 px-4 py-2 text-[10px] text-slate-400">
          <div className="flex items-center gap-3">
            <span>
              <kbd className="rounded border border-slate-200 bg-white px-1.5 py-0.5 font-mono text-slate-600">
                ↑↓
              </kbd>{" "}
              Navigate
            </span>
            <span>
              <kbd className="rounded border border-slate-200 bg-white px-1.5 py-0.5 font-mono text-slate-600">
                Enter
              </kbd>{" "}
              Open
            </span>
            <span>
              <kbd className="rounded border border-slate-200 bg-white px-1.5 py-0.5 font-mono text-slate-600">
                Esc
              </kbd>{" "}
              Close
            </span>
          </div>
          <span>
            Shortcut:{" "}
            <kbd className="rounded border border-slate-200 bg-white px-1.5 py-0.5 font-mono text-slate-600">
              Ctrl + K
            </kbd>
          </span>
        </div>
      </div>
    </div>
  );
}

export default GlobalSearchModal;
