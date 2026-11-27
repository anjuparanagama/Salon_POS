import { useContext } from "react";
import { SubscriptionContext, type SubscriptionContextValue } from "./subscription-context";

export function useSubscription(): SubscriptionContextValue {
  const context = useContext(SubscriptionContext);
  if (!context) {
    // Graceful fallback if invoked outside provider
    return {
      loading: false,
      subscription: null,
      activePlan: null,
      plans: [],
      maxStaff: 1,
      maxServices: 5,
      maxProducts: 25,
      hasFeature: () => true,
      hasPageAccess: () => true,
      reloadSubscription: async () => {},
    };
  }
  return context;
}
