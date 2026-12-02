import { useState, useEffect, useCallback, type ReactNode } from "react";
import { SubscriptionContext, type SubscriptionContextValue } from "./subscription-context";
import {
  packagesService,
  type CurrentSubscription,
  type PricingPlan,
} from "../services/packages.service";
import { useAuth } from "./use-auth";

const CACHE_KEY = "salora_active_subscription";

export function SubscriptionProvider({ children }: { children: ReactNode }) {
  const { isAuthenticated, user } = useAuth();
  const tenantKey = user?.salonId || user?.userId || "";
  const [loading, setLoading] = useState(true);
  const [subscription, setSubscription] = useState<CurrentSubscription | null>(() => {
    try {
      const cached = localStorage.getItem(CACHE_KEY);
      return cached ? JSON.parse(cached) : null;
    } catch {
      return null;
    }
  });
  const [activePlan, setActivePlan] = useState<PricingPlan | null>(null);
  const [plans, setPlans] = useState<PricingPlan[]>([]);

  const fetchSubscription = useCallback(async () => {
    const token =
      localStorage.getItem("salon_pos_token") ||
      sessionStorage.getItem("salon_pos_token");
    if (!token) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const res = await packagesService.getPackages();
      setPlans(res.plans || []);

      if (res.current_subscription) {
        setSubscription(res.current_subscription);
        localStorage.setItem(CACHE_KEY, JSON.stringify(res.current_subscription));

        // Match with full plan details
        const matched = (res.plans || []).find(
          (p) =>
            p.id === res.current_subscription?.plan_id ||
            p.code.toLowerCase() === res.current_subscription?.plan_code?.toLowerCase()
        );
        if (matched) {
          setActivePlan(matched);
        }
      } else if (res.plans && res.plans.length > 0) {
        // Fallback default: first plan (e.g. starter)
        setActivePlan(res.plans[0]);
      }
    } catch {
      // Quiet fallback if offline or backend unavailable
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isAuthenticated) {
      setSubscription(null);
      setActivePlan(null);
      setPlans([]);
      setLoading(false);
      return;
    }
    setSubscription(null);
    setActivePlan(null);
    fetchSubscription();
  }, [fetchSubscription, isAuthenticated, tenantKey]);

  const hasFeature = useCallback(
    (keyword: string): boolean => {
      if (!activePlan || !activePlan.features || activePlan.features.length === 0) {
        return false;
      }
      const needle = keyword.trim().toLowerCase();
      return activePlan.features.some((f) => f.toLowerCase().includes(needle));
    },
    [activePlan]
  );

  const hasPageAccess = useCallback(
    (pageRouteOrId: string): boolean => {
      const target = pageRouteOrId.toLowerCase().trim();
      if (target.includes("dashboard")) return true;
      if (target.includes("appointment")) return hasFeature("appointment");
      if (target.includes("checkout") || target.includes("pos")) {
        return hasFeature("pos") || hasFeature("terminal") || hasFeature("checkout");
      }
      if (target.includes("service")) return hasFeature("service");
      if (target.includes("order")) {
        return hasFeature("web order");
      }
      if (target.includes("product")) {
        return hasFeature("product") || hasFeature("inventory");
      }
      if (target.includes("customer")) return hasFeature("customer") || hasFeature("client");
      if (
        target.includes("staff-settings") ||
        target.includes("staff_settings") ||
        target.includes("staff_roles")
      ) {
        return (
          hasFeature("role-based security") ||
          hasFeature("permissions matrix") ||
          hasFeature("staff role")
        );
      }
      if (target.includes("staff")) {
        return (
          hasFeature("staff & stylist") ||
          hasFeature("staff management") ||
          hasFeature("stylist management")
        );
      }
      if (target.includes("ledger") || target.includes("income") || target.includes("expense")) {
        return hasFeature("ledger") || hasFeature("income") || hasFeature("expense");
      }
      if (target.includes("shared_web") || target.includes("shared-web")) {
        return hasFeature("shared web");
      }
      return true;
    },
    [hasFeature]
  );

  const value: SubscriptionContextValue = {
    loading,
    subscription,
    activePlan,
    plans,
    maxStaff: activePlan?.max_staff || 1,
    maxServices: activePlan?.max_services || 5,
    maxProducts: activePlan?.max_products || 25,
    hasFeature,
    hasPageAccess,
    reloadSubscription: fetchSubscription,
  };

  return <SubscriptionContext.Provider value={value}>{children}</SubscriptionContext.Provider>;
}
