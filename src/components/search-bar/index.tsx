import { useState, useRef, useEffect, useMemo } from "react";
import { useNavigate } from "react-router";
import { useTranslation } from "react-i18next";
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
import { Button } from "../button";
import { Input } from "../input";
import { ROUTES } from "../../routes/sidebar.routes";
import { appointmentsService } from "../../services/appointments.service";
import { customersService } from "../../services/customers.service";
import { ordersService } from "../../services/orders.service";
import { productsService } from "../../services/products.service";
import { servicesService } from "../../services/services.service";
import { formatPrice } from "../../helpers/price.helper";
import { formatAppointmentId } from "../../helpers/format-id.helper";
import { normalizePhoneKey } from "../../helpers/phone.helper";

export type SearchBarProps = {
  placeholder?: string;
  value?: string;
  onChange?: (query: string) => void;
  onSubmit?: (query: string) => void;
  onClick?: () => void;
  className?: string;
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
    subtitle: "Walk-in billing & quick checkout",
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
    subtitle: "Online retail orders from Share Web",
    to: ROUTES.ORDERS,
    icon: ShoppingBag,
  },
  {
    id: "page-customers",
    category: "Pages",
    title: "Customers",
    subtitle: "Client directory, visits & spends",
    to: ROUTES.CUSTOMERS,
    icon: Users,
  },
  {
    id: "page-products",
    category: "Pages",
    title: "Products & Inventory",
    subtitle: "Retail stock, pricing & SKUs",
    to: ROUTES.PRODUCTS,
    icon: Package,
  },
  {
    id: "page-services",
    category: "Pages",
    title: "Services",
    subtitle: "Salon treatments & pricing",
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
    subtitle: "Salon profile, invoices & Share Web",
    to: ROUTES.SETTINGS,
    icon: Settings,
  },
];

export function SearchBar({
  placeholder,
  value,
  onChange,
  onSubmit,
  onClick,
  className = "",
}: SearchBarProps) {
  const { t } = useTranslation("common");
  const navigate = useNavigate();
  const resolvedPlaceholder =
    placeholder ?? t("header.searchPlaceholder", "Search appointments, services, customers...");

  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [internalQuery, setInternalQuery] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const [remoteResults, setRemoteResults] = useState<SearchResultItem[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const searchContainerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const isControlled = value !== undefined;
  const query = isControlled ? value : internalQuery;

  // Global Ctrl+K shortcut focuses the inline header search bar
  useEffect(() => {
    const handleShortcut = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setIsSearchOpen(true);
        setTimeout(() => searchInputRef.current?.focus(), 60);
      }
    };
    window.addEventListener("keydown", handleShortcut);
    return () => window.removeEventListener("keydown", handleShortcut);
  }, []);

  useEffect(() => {
    if (!isSearchOpen) return;

    const focusTimer = setTimeout(() => {
      searchInputRef.current?.focus();
    }, 120);

    const handleClickOutside = (event: MouseEvent) => {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(event.target as Node)
      ) {
        setIsSearchOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      clearTimeout(focusTimer);
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isSearchOpen]);

  // Debounced search across appointments, orders, customers, products, services
  useEffect(() => {
    if (!isSearchOpen) return;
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
          .slice(0, 4);

        for (const a of matchedApts) {
          const aptCode = formatAppointmentId(a);
          items.push({
            id: `apt-${a.id}`,
            category: "Appointments",
            title: `${aptCode} · ${a.clientName || "Client"}`,
            subtitle: `${a.serviceName || "Service"} • ${a.date || ""} ${a.time || ""}`,
            badge: a.status,
            to: `${ROUTES.APPOINTMENTS}?q=${encodeURIComponent(aptCode.replace(/^#/, ""))}&viewId=${encodeURIComponent(a.id)}`,
            icon: Calendar,
          });
        }
      }

      if (ordersRes.status === "fulfilled") {
        for (const o of (ordersRes.value.items || []).slice(0, 4)) {
          items.push({
            id: `ord-${o.id}`,
            category: "Web Orders",
            title: `#${o.order_number} · ${o.customer_name}`,
            subtitle: `${o.items_count} item${o.items_count !== 1 ? "s" : ""} • ${formatPrice(o.total_amount)}`,
            badge: o.status,
            to: `${ROUTES.ORDERS}?q=${encodeURIComponent(o.order_number)}&viewId=${encodeURIComponent(o.id)}`,
            icon: ShoppingBag,
          });
        }
      }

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
          .slice(0, 4);

        for (const c of matchedCusts) {
          items.push({
            id: `cust-${c.id}`,
            category: "Customers",
            title: c.name,
            subtitle: `${c.phone} • ${c.totalVisits} visit${c.totalVisits !== 1 ? "s" : ""}`,
            badge: formatPrice(c.totalSpent),
            to: `${ROUTES.CUSTOMERS}?q=${encodeURIComponent(c.phone || c.name)}`,
            icon: Users,
          });
        }
      }

      if (prodsRes.status === "fulfilled") {
        const matchedProds = (prodsRes.value.items || [])
          .filter(
            (p) =>
              p.name.toLowerCase().includes(qLower) ||
              p.sku.toLowerCase().includes(qLower) ||
              (p.brand || "").toLowerCase().includes(qLower)
          )
          .slice(0, 4);

        for (const p of matchedProds) {
          items.push({
            id: `prod-${p.id}`,
            category: "Products",
            title: p.name,
            subtitle: `SKU: ${p.sku} • ${p.stock} in stock`,
            badge: formatPrice(p.sellingPrice),
            to: `${ROUTES.PRODUCTS}?q=${encodeURIComponent(p.sku || p.name)}`,
            icon: Package,
          });
        }
      }

      if (svcsRes.status === "fulfilled") {
        const matchedSvcs = (svcsRes.value || [])
          .filter((s) => s.name.toLowerCase().includes(qLower))
          .slice(0, 4);

        for (const s of matchedSvcs) {
          items.push({
            id: `svc-${s.id}`,
            category: "Services",
            title: s.name,
            subtitle: `${s.duration} mins`,
            badge: formatPrice(s.price),
            to: `${ROUTES.SERVICES}?q=${encodeURIComponent(s.name)}`,
            icon: Scissors,
          });
        }
      }

      setRemoteResults(items);
      setActiveIndex(0);
      setIsSearching(false);
    }, 220);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query, isSearchOpen]);

  const pageResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return QUICK_PAGES.filter(
      (p) => p.title.toLowerCase().includes(q) || p.subtitle.toLowerCase().includes(q)
    );
  }, [query]);

  const allResults = useMemo(
    () => [...remoteResults, ...pageResults],
    [remoteResults, pageResults]
  );

  const handleOpenSearch = () => {
    setIsSearchOpen(true);
    onClick?.();
  };

  const handleCloseSearch = () => {
    if (!isControlled) {
      setInternalQuery("");
    }
    setRemoteResults([]);
    setIsSearchOpen(false);
    onChange?.("");
  };

  const handleSelectResult = (item: SearchResultItem) => {
    handleCloseSearch();
    navigate(item.to, item.state ? { state: item.state } : undefined);
  };

  const showDropdown = isSearchOpen && query.trim().length > 0;

  return (
    <div ref={searchContainerRef} className="relative">
      <div
        role={isSearchOpen ? "search" : "button"}
        tabIndex={isSearchOpen ? undefined : 0}
        title={isSearchOpen ? undefined : "Search (Ctrl+K)"}
        aria-label={isSearchOpen ? "Search" : "Open search"}
        onClick={() => {
          if (!isSearchOpen) {
            handleOpenSearch();
          }
        }}
        onKeyDown={(e) => {
          if (!isSearchOpen && (e.key === "Enter" || e.key === " ")) {
            e.preventDefault();
            handleOpenSearch();
          }
        }}
        className={[
          "relative flex h-8 sm:h-8.5 items-center overflow-hidden rounded-full bg-[#FCE8F0] transition-all duration-300 ease-in-out",
          isSearchOpen
            ? "w-48 sm:w-64 md:w-80 border border-pink-200/80 shadow-xs ring-2 ring-[#D9145A]/20"
            : "w-8 sm:w-8.5 cursor-pointer border border-transparent hover:bg-[#FAD9E5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9145A]",
          className,
        ].join(" ")}
      >
        {/* Search Icon */}
        <div
          className={[
            "flex size-8 sm:size-8.5 shrink-0 items-center justify-center text-[#D9145A] transition-colors duration-200",
            isSearchOpen ? "" : "pointer-events-none",
          ].join(" ")}
        >
          <Search aria-hidden="true" className="size-3.5 sm:size-4" strokeWidth={2.25} />
        </div>

        {/* Search Input Field */}
        <Input
          ref={searchInputRef}
          type="text"
          tabIndex={isSearchOpen ? 0 : -1}
          value={query}
          onChange={(e) => {
            if (!isControlled) {
              setInternalQuery(e.target.value);
            }
            setActiveIndex(0);
            onChange?.(e.target.value);
          }}
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              handleCloseSearch();
            } else if (e.key === "ArrowDown" && allResults.length > 0) {
              e.preventDefault();
              setActiveIndex((prev) => (prev + 1) % allResults.length);
            } else if (e.key === "ArrowUp" && allResults.length > 0) {
              e.preventDefault();
              setActiveIndex((prev) => (prev - 1 + allResults.length) % allResults.length);
            } else if (e.key === "Enter") {
              e.preventDefault();
              onSubmit?.(query);
              if (allResults[activeIndex]) {
                handleSelectResult(allResults[activeIndex]);
              }
            }
          }}
          placeholder={resolvedPlaceholder}
          className={[
            "min-w-0 flex-1 h-auto border-0 bg-transparent px-0 py-0 pr-1 text-xs text-slate-800 placeholder:text-slate-400 shadow-none ring-0 focus-visible:ring-0 focus:outline-none transition-opacity duration-200",
            isSearchOpen
              ? "opacity-100 delay-100 pointer-events-auto"
              : "opacity-0 pointer-events-none",
          ].join(" ")}
        />

        {/* Close Button */}
        <Button
          type="button"
          title="Close search"
          aria-label="Close search"
          tabIndex={isSearchOpen ? 0 : -1}
          onClick={(e) => {
            e.stopPropagation();
            handleCloseSearch();
          }}
          className={[
            "mr-1 flex size-5 shrink-0 items-center justify-center rounded-full text-slate-400 hover:bg-slate-200/60 hover:text-slate-600 transition-all duration-200 cursor-pointer",
            isSearchOpen
              ? "opacity-100 scale-100 pointer-events-auto delay-75"
              : "opacity-0 scale-75 pointer-events-none",
          ].join(" ")}
        >
          <X aria-hidden="true" className="size-3" />
        </Button>
      </div>

      {/* Inline Dropdown Results */}
      {showDropdown && (
        <div className="absolute right-0 top-full mt-2 w-80 sm:w-96 z-50 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
          <div className="max-h-80 overflow-y-auto p-1.5">
            {isSearching && allResults.length === 0 ? (
              <div className="py-6 text-center text-xs text-slate-400">Searching...</div>
            ) : allResults.length === 0 ? (
              <div className="py-6 text-center text-xs text-slate-400">
                No results for &ldquo;{query}&rdquo;
              </div>
            ) : (
              <div className="space-y-0.5">
                {allResults.map((item, idx) => {
                  const Icon = item.icon;
                  const isActive = idx === activeIndex;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => handleSelectResult(item)}
                      className={`w-full flex items-center justify-between gap-2.5 rounded-xl px-2.5 py-2 text-left transition cursor-pointer ${
                        isActive ? "bg-rose-50/90 text-slate-900" : "hover:bg-slate-50 text-slate-700"
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div
                          className={`size-7 rounded-lg flex items-center justify-center shrink-0 ${
                            isActive ? "bg-primary text-white" : "bg-slate-100 text-slate-500"
                          }`}
                        >
                          <Icon className="size-3.5" />
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-slate-900 truncate">
                            {item.title}
                          </div>
                          <div className="text-[10px] text-slate-500 truncate">{item.subtitle}</div>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="text-[9px] font-semibold uppercase tracking-wider text-slate-400">
                          {item.category}
                        </span>
                        <ArrowRight
                          className={`size-3 ${isActive ? "text-primary" : "text-slate-300"}`}
                        />
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
          <div className="border-t border-slate-100 bg-slate-50/70 px-3 py-1.5 text-[10px] text-slate-400 flex items-center justify-between">
            <span>Enter to open · ↑↓ to select</span>
            <span>{isSearching ? "Updating..." : `${allResults.length} found`}</span>
          </div>
        </div>
      )}
    </div>
  );
}

export default SearchBar;
