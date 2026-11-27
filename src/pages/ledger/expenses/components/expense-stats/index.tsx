import { TrendingDown, CalendarDays, Layers3 } from "lucide-react";
import { StatCard } from "../../../../../components/stat-card";
import { StatCardsGridSkeleton } from "../../../../../components/skeleton";
import type { ExpenseStats as ExpenseStatsType } from "../../../../../interface/ledger.types";
import { formatPrice } from "../../../../../helpers/price.helper";

export type ExpenseStatsProps = {
  stats: ExpenseStatsType;
  isLoading?: boolean;
};

export function ExpenseStats({ stats, isLoading = false }: ExpenseStatsProps) {
  if (isLoading) {
    return <StatCardsGridSkeleton count={3} className="grid-cols-2 sm:grid-cols-3 lg:grid-cols-3" />;
  }

  return (
    <div className="w-full grid grid-cols-2 gap-2.5 sm:gap-4 sm:grid-cols-3">
      <StatCard
        label="Total Expenses"
        value={formatPrice(stats.totalExpenses, { space: true })}
        icon={TrendingDown}
        color="rose"
      />
      <StatCard
        label="This Month"
        value={formatPrice(stats.thisMonth, { space: true })}
        icon={CalendarDays}
        color="amber"
      />
      <StatCard
        label="Expense Categories"
        value={`${stats.expenseCategoriesCount} Categories`}
        icon={Layers3}
        color="blue"
        className="col-span-2 sm:col-span-1"
      />
    </div>
  );
}

export default ExpenseStats;
