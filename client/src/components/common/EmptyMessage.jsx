import { CalendarDays } from "lucide-react";

export default function EmptyMessage({ message }) {
  return (
    <div className="rounded-xl border border-dashed border-slate-300 bg-white p-6 text-center">
      <CalendarDays
        className="mx-auto mb-3 text-slate-400"
        size={28}
      />
      <p className="text-sm text-slate-500">{message}</p>
    </div>
  );
}
