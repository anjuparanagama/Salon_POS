import { createContext } from "react";
import type { CurrentSubscription, PricingPlan } from "../services/packages.service";

export interface SubscriptionContextValue {
  loading: boolean;
  subscription: CurrentSubscription | null;
  activePlan: PricingPlan | null;
  plans: PricingPlan[];
  maxStaff: number;
  maxServices: number;
  maxProducts: number;
  hasFeature: (featureNameOrKeyword: string) => boolean;
  hasPageAccess: (pageRouteOrId: string) => boolean;
  reloadSubscription: () => Promise<void>;
}

export const SubscriptionContext = createContext<SubscriptionContextValue | undefined>(undefined);
