
import { useEffect } from "react";
import {
  CheckCircle,
  AlertCircle,
  AlertTriangle,
  Info,
  X,
} from "lucide-react";

const toastStyles = {
  success: {
    icon: CheckCircle,
    container: "border-green-200 bg-green-50 text-green-800",
    iconColor: "text-green-600",
  },
  error: {
    icon: AlertCircle,
    container: "border-red-200 bg-red-50 text-red-800",
    iconColor: "text-red-600",
  },
  warning: {
    icon: AlertTriangle,
    container: "border-amber-200 bg-amber-50 text-amber-800",
    iconColor: "text-amber-600",
  },
  info: {
    icon: Info,
    container: "border-blue-200 bg-blue-50 text-blue-800",
    iconColor: "text-blue-600",
  },
};

export default function Toast({ toast, onClose }) {
  useEffect(() => {
    if (!toast) return;

    const timer = setTimeout(() => {
      onClose();
    }, 4000);

    return () => clearTimeout(timer);
  }, [toast, onClose]);

  if (!toast) return null;

  const style = toastStyles[toast.type] || toastStyles.info;
  const Icon = style.icon;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed right-4 top-5 z-[100] w-[calc(100%-2rem)] max-w-sm animate-in slide-in-from-top-3 fade-in duration-300"
    >
      <div
        className={`flex items-start gap-3 rounded-xl border p-4 shadow-lg ${style.container}`}
      >
        <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${style.iconColor}`} />

        <p className="flex-1 text-sm font-medium">
          {toast.message}
        </p>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close notification"
          className="rounded-md p-1 opacity-70 hover:bg-black/5 hover:opacity-100"
        >
          <X size={17} />
        </button>
      </div>
    </div>
  );
}
