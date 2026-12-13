import { Building2, Plus } from "lucide-react";

export default function TopHeader({ onAddCustomer }) {
  return (
    <header className="sticky top-0 z-20 border-b border-slate-200 bg-white">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-700">
            <Building2 className="text-white" size={22} />
          </div>

          <div>
            <h1 className="text-lg font-bold text-slate-900">
              EstateFollow
            </h1>
            <p className="text-xs text-slate-500">
              Real Estate CRM
            </p>
          </div>
        </div>

        <button
          onClick={onAddCustomer}
          className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-50 text-blue-700 hover:bg-blue-100"
          aria-label="Add customer"
        >
          <Plus size={22} />
        </button>
      </div>
    </header>
  );
}
