import { useEffect, useRef, useState } from "react";
import { Clock } from "lucide-react";

export type TimePickerProps = {
  label?: string;
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
};

const HOURS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
const MINUTES = [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55];

function parse12HourParts(val?: string): { hour: number; minute: number; period: "AM" | "PM" } {
  if (!val) return { hour: 10, minute: 0, period: "AM" };
  const match = val.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i);
  if (!match) return { hour: 10, minute: 0, period: "AM" };

  let h = Number(match[1]);
  const m = Math.min(59, Math.max(0, Number(match[2])));
  let period: "AM" | "PM" = match[3]?.toUpperCase() === "PM" ? "PM" : "AM";

  if (!match[3]) {
    if (h >= 12) {
      period = "PM";
      if (h > 12) h -= 12;
    } else if (h === 0) {
      h = 12;
    }
  } else {
    if (h === 0) h = 12;
    if (h > 12) h = ((h - 1) % 12) + 1;
  }

  return { hour: h, minute: m, period };
}

function format12Hour(hour: number, minute: number, period: "AM" | "PM"): string {
  return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")} ${period}`;
}

export function TimePicker({ label, value, onChange, required }: TimePickerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const { hour, minute, period } = parse12HourParts(value);

  useEffect(() => {
    if (!isOpen) return;
    const onOutsideClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", onOutsideClick);
    return () => document.removeEventListener("mousedown", onOutsideClick);
  }, [isOpen]);

  const updateTime = (nextHour: number, nextMinute: number, nextPeriod: "AM" | "PM") => {
    onChange(format12Hour(nextHour, nextMinute, nextPeriod));
  };

  return (
    <div ref={containerRef} className="relative flex w-full flex-col gap-1.5">
      {label && (
        <label className="text-sm font-medium text-slate-700">{label}</label>
      )}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-required={required}
        className="w-full flex items-center justify-between rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 hover:border-slate-300 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 transition cursor-pointer"
      >
        <span>{value || "10:00 AM"}</span>
        <Clock className="size-4 text-slate-500 shrink-0" />
      </button>

      {isOpen && (
        <div className="absolute right-0 top-full mt-1.5 z-50 w-64 rounded-xl border border-slate-200 bg-white p-3 shadow-xl">
          {/* Header display + AM/PM toggle */}
          <div className="flex items-center justify-between pb-2.5 mb-2.5 border-b border-slate-100">
            <div className="flex items-center gap-1.5 text-sm font-bold text-slate-900 font-mono">
              <Clock className="size-3.5 text-primary" />
              <span>{format12Hour(hour, minute, period)}</span>
            </div>
            <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5">
              {(["AM", "PM"] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => updateTime(hour, minute, p)}
                  className={`px-2 py-0.5 rounded-md text-[10px] font-bold transition cursor-pointer ${
                    period === p
                      ? "bg-primary text-white shadow-2xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>

          {/* Hour & Minute Columns */}
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5 text-center">
                Hour
              </div>
              <div className="grid grid-cols-3 gap-1">
                {HOURS.map((h) => (
                  <button
                    key={h}
                    type="button"
                    onClick={() => updateTime(h, minute, period)}
                    className={`rounded-md py-1 text-[11px] font-semibold transition cursor-pointer ${
                      hour === h
                        ? "bg-primary text-white shadow-2xs"
                        : "bg-slate-50 text-slate-700 hover:bg-rose-50 hover:text-primary"
                    }`}
                  >
                    {String(h).padStart(2, "0")}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5 text-center">
                Min
              </div>
              <div className="grid grid-cols-3 gap-1">
                {MINUTES.map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => updateTime(hour, m, period)}
                    className={`rounded-md py-1 text-[11px] font-semibold transition cursor-pointer ${
                      minute === m
                        ? "bg-primary text-white shadow-2xs"
                        : "bg-slate-50 text-slate-700 hover:bg-rose-50 hover:text-primary"
                    }`}
                  >
                    {String(m).padStart(2, "0")}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Done button */}
          <div className="mt-3 pt-2 border-t border-slate-100 flex justify-end">
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="rounded-lg bg-primary px-3 py-1 text-[11px] font-semibold text-white hover:bg-primary-dark transition cursor-pointer"
            >
              Done
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default TimePicker;
