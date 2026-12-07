import { useEffect, useState } from "react";
import {
  House,
  Users,
  CalendarDays,
  Settings,
  Plus,
  Building2,
} from "lucide-react";

import AddCustomer from "./components/AddCustomer";

const API_URL = "http://localhost:5000/api";

const navigation = [
  { id: "home", label: "Home", icon: House },
  { id: "customers", label: "Customers", icon: Users },
  { id: "reminders", label: "Reminders", icon: CalendarDays },
  { id: "settings", label: "Settings", icon: Settings },
];

function App() {
  const [activePage, setActivePage] = useState("home");
  const [showForm, setShowForm] = useState(false);
  const [customers, setCustomers] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  const pageTitles = {
    home: "Dashboard",
    customers: "Customers",
    reminders: "Reminders",
    settings: "Settings",
  };

  // Load customers from the backend when the app opens
  useEffect(() => {
    async function loadCustomers() {
      try {
        const response = await fetch(`${API_URL}/customers`);

        if (!response.ok) {
          throw new Error("Could not load customers");
        }

        const data = await response.json();
        setCustomers(data.customers);
      } catch (error) {
        console.error("Error loading customers:", error);
      } finally {
        setIsLoading(false);
      }
    }

    loadCustomers();
  }, []);

  // Send a new customer to the backend
  async function handleSaveCustomer(customer) {
    try {
      const response = await fetch(`${API_URL}/customers`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(customer),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Could not save customer");
      }

      setCustomers((current) => [...current, data.customer]);
      setShowForm(false);
    } catch (error) {
      console.error("Error saving customer:", error);
      alert(
        "Could not save customer. Make sure the backend server is running."
      );
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 pb-20 md:pb-0">
      {/* Top navigation */}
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
              <p className="text-xs text-slate-500">Real Estate CRM</p>
            </div>
          </div>

          <button
            onClick={() => {
              setActivePage("customers");
              setShowForm(true);
            }}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-50 text-blue-700 hover:bg-blue-100"
            aria-label="Add customer"
          >
            <Plus size={22} />
          </button>
        </div>
      </header>

      {/* Main content */}
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 md:ml-64">
        <div className="mb-6">
          <p className="text-sm text-slate-500">
            Real Estate Customer Management
          </p>

          <h2 className="mt-1 text-2xl font-bold text-slate-900">
            {pageTitles[activePage]}
          </h2>
        </div>

        {activePage === "home" && (
          <Dashboard
            onViewReminders={() => setActivePage("reminders")}
            customerCount={customers.length}
          />
        )}

        {activePage === "customers" && (
          <section className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-lg font-semibold text-slate-900">
                Customer Management
              </h3>

              <button
                onClick={() => setShowForm((current) => !current)}
                className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white"
              >
                {showForm ? "Close form" : "Add customer"}
              </button>
            </div>

            {showForm && (
              <div className="rounded-xl border border-slate-200 bg-white p-5">
                <AddCustomer
                  onSave={handleSaveCustomer}
                  onCancel={() => setShowForm(false)}
                />
              </div>
            )}

            {isLoading ? (
              <p className="rounded-xl bg-white p-6 text-sm text-slate-500">
                Loading customers...
              </p>
            ) : customers.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center">
                <p className="font-medium text-slate-700">
                  No customers added yet
                </p>
                <p className="mt-1 text-sm text-slate-500">
                  Add a customer to start tracking follow-ups.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {customers.map((customer) => (
                  <div
                    key={customer.id}
                    className="rounded-xl border border-slate-200 bg-white p-4"
                  >
                    <p className="font-semibold text-slate-900">
                      {customer.name}
                    </p>

                    <p className="text-sm text-slate-500">
                      {customer.phone}
                    </p>

                    {customer.propertyType && (
                      <p className="mt-1 text-sm text-slate-600">
                        Property: {customer.propertyType}
                      </p>
                    )}

                    {customer.location && (
                      <p className="mt-1 text-sm text-slate-600">
                        Location: {customer.location}
                      </p>
                    )}

                    {customer.followUpDate && (
                      <p className="mt-1 text-sm text-slate-600">
                        Follow-up: {customer.followUpDate}
                      </p>
                    )}

                    {customer.notes && (
                      <p className="mt-2 text-sm text-slate-600">
                        Notes: {customer.notes}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {activePage === "reminders" && (
          <Placeholder
            title="Follow-up Reminders"
            description="Your scheduled calls will appear here."
          />
        )}

        {activePage === "settings" && (
          <Placeholder
            title="Settings"
            description="Manage your account and Google Calendar connection."
          />
        )}
      </main>

      {/* Mobile bottom navigation */}
      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white md:hidden">
        <div className="mx-auto flex max-w-lg items-center justify-around px-2 pb-[env(safe-area-inset-bottom)]">
          {navigation.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setActivePage(id)}
              className={`flex flex-1 flex-col items-center gap-1 py-3 text-xs ${
                activePage === id
                  ? "font-semibold text-blue-700"
                  : "text-slate-500"
              }`}
            >
              <Icon size={22} />
              <span>{label}</span>
            </button>
          ))}
        </div>
      </nav>

      {/* Desktop sidebar */}
      <aside className="fixed left-0 top-16 hidden h-[calc(100vh-64px)] w-64 border-r border-slate-200 bg-white p-4 md:block">
        <div className="space-y-2">
          {navigation.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setActivePage(id)}
              className={`flex w-full items-center gap-3 rounded-lg px-4 py-3 text-sm ${
                activePage === id
                  ? "bg-blue-100 text-blue-700"
                  : "text-slate-500 hover:bg-slate-100"
              }`}
            >
              <Icon size={20} />
              {label}
            </button>
          ))}
        </div>
      </aside>
    </div>
  );
}

function Dashboard({ onViewReminders, customerCount }) {
  return (
    <div className="space-y-6">
      <div className="rounded-2xl bg-blue-700 p-5 text-white shadow-sm">
        <p className="text-sm text-blue-100">Your follow-up schedule</p>

        <h3 className="mt-2 text-3xl font-bold">Today's calls</h3>

        <p className="mt-2 text-sm text-blue-100">
          Stay connected with your customers.
        </p>

        <button
          onClick={onViewReminders}
          className="mt-5 rounded-lg bg-white px-4 py-3 text-sm font-semibold text-blue-700 hover:bg-blue-50"
        >
          View reminders
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <SummaryCard
          title="Total customers"
          value={String(customerCount)}
          icon={Users}
        />

        <SummaryCard
          title="Today's calls"
          value="0"
          icon={CalendarDays}
        />

        <SummaryCard
          title="Overdue calls"
          value="0"
          icon={CalendarDays}
        />
      </div>

      <section>
        <h3 className="mb-3 text-lg font-semibold text-slate-900">
          Today's schedule
        </h3>

        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center">
          <CalendarDays
            className="mx-auto mb-3 text-slate-400"
            size={32}
          />

          <p className="font-medium text-slate-700">
            No follow-ups scheduled
          </p>

          <p className="mt-1 text-sm text-slate-500">
            Add a customer and schedule your first call.
          </p>
        </div>
      </section>
    </div>
  );
}

function SummaryCard({ title, value, icon: Icon }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <Icon className="mb-3 text-blue-700" size={22} />

      <p className="text-2xl font-bold text-slate-900">{value}</p>

      <p className="mt-1 text-xs text-slate-500">{title}</p>
    </div>
  );
}

function Placeholder({ title, description }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-6">
      <h3 className="text-lg font-semibold text-slate-900">{title}</h3>

      <p className="mt-2 text-sm text-slate-500">{description}</p>
    </div>
  );
}

export default App;