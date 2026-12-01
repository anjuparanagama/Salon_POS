import { AlertTriangle } from "lucide-react";

const QUICK_ALLERGY_PRESETS = [
  "Allergy reaction noted",
  "Sensitive scalp / skin",
  "Use ammonia-free formula",
  "Patch test required next visit",
] as const;

export interface CheckoutNotesCardProps {
  notes: string;
  onChange: (value: string) => void;
}

/**
 * Reusable post-service / allergy notes input card for Appointment & POS Checkout.
 */
export function CheckoutNotesCard({ notes, onChange }: CheckoutNotesCardProps) {
  const handleAppendPreset = (preset: string) => {
    const trimmed = notes.trim();
    if (trimmed.toLowerCase().includes(preset.toLowerCase())) return;
    onChange(trimmed ? `${trimmed}; ${preset}` : preset);
  };

  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <label
          htmlFor="checkout-treatment-notes"
          className="flex items-center gap-1.5 text-xs font-bold text-slate-800"
        >
          <AlertTriangle className="size-3.5 text-amber-500 shrink-0" />
          <span>Treatment / Allergy Notes</span>
        </label>
        <span className="text-[10px] font-medium text-slate-400">Optional</span>
      </div>

      <textarea
        id="checkout-treatment-notes"
        rows={2}
        maxLength={1000}
        value={notes}
        onChange={(e) => onChange(e.target.value)}
        placeholder="e.g. Mild redness with hair dye, allergic to fragrance, use sensitive formula next visit..."
        className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2 text-xs text-slate-800 placeholder:text-slate-400 outline-none transition focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/15 resize-none"
      />

      <div className="flex flex-wrap items-center gap-1.5">
        {QUICK_ALLERGY_PRESETS.map((preset) => (
          <button
            key={preset}
            type="button"
            onClick={() => handleAppendPreset(preset)}
            className="rounded-full border border-amber-200/80 bg-amber-50/70 px-2.5 py-0.5 text-[10px] font-medium text-amber-800 hover:bg-amber-100 transition cursor-pointer"
          >
            + {preset}
          </button>
        ))}
      </div>
    </div>
  );
}

export default CheckoutNotesCard;
