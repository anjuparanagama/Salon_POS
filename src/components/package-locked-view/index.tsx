import { useNavigate } from "react-router";
import { Lock, Sparkles, ArrowRight } from "lucide-react";
import { Button } from "../button";
import { useSubscription } from "../../context/use-subscription";

export interface PackageLockedViewProps {
  pageName: string;
}

export function PackageLockedView({ pageName }: PackageLockedViewProps) {
  const navigate = useNavigate();
  const { activePlan } = useSubscription();

  const formattedName = pageName
    .replace(/^\//, "")
    .replace(/-/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());

  return (
    <div className="flex flex-col items-center justify-center p-8 sm:p-14 text-center rounded-3xl border border-pink-200/70 bg-gradient-to-b from-[#FFF5F8] to-white shadow-xs max-w-xl mx-auto my-12 space-y-5 animate-in fade-in zoom-in-95 duration-200">
      <div className="flex size-16 items-center justify-center rounded-2xl bg-gradient-to-tr from-[#D81B60] to-pink-400 text-white shadow-lg shadow-pink-500/25">
        <Lock className="size-8" />
      </div>

      <div className="space-y-2 max-w-md">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-pink-100/70 border border-pink-200 text-[#D81B60] text-xs font-bold">
          <Sparkles className="size-3" />
          <span>Feature Locked</span>
        </div>
        <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">
          {formattedName} Not Included
        </h2>
        <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
          The <strong className="text-slate-800">{formattedName}</strong> feature is not enabled on your salon's current subscription tier (
          <span className="font-semibold text-primary">{activePlan?.name || "Active Plan"}</span>
          ).
        </p>
      </div>

      <div className="pt-2 flex flex-col sm:flex-row items-center gap-3">
        <Button
          type="button"
          onClick={() => navigate("/packages")}
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#D81B60] to-[#E91E63] px-6 py-2.5 text-xs font-bold text-white shadow-md shadow-pink-500/25 hover:opacity-95 transition cursor-pointer"
        >
          <span>Upgrade Package</span>
          <ArrowRight className="size-3.5" />
        </Button>
        <Button
          type="button"
          onClick={() => navigate("/dashboard")}
          className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
        >
          Back to Dashboard
        </Button>
      </div>
    </div>
  );
}

export default PackageLockedView;
