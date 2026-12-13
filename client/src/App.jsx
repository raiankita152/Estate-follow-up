
import { useEffect, useState } from "react";
import {
  House,
  Users,
  CalendarDays,
  Settings,
  Plus,
  Building2,
  Phone,
  MapPin,
  Clock,
  Search,
  X,
} from "lucide-react";

import AddCustomer from "./components/AddCustomer";

const API_URL = "http://localhost:5000/api";

const navigation = [
  { id: "home", label: "Home", icon: House },
  { id: "customers", label: "Customers", icon: Users },
  { id: "reminders", label: "Reminders", icon: CalendarDays },
  { id: "settings", label: "Settings", icon: Settings },
];

function getTodayDate() {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function formatDate(dateString) {
  if (!dateString) return "Not scheduled";

  const date = new Date(`${dateString}T00:00:00`);

  if (Number.isNaN(date.getTime())) return dateString;

  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function App() {
  const [activePage, setActivePage] = useState("home");
  const [showForm, setShowForm] = useState(false);
  const [customers, setCustomers] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  // Customer search and filter states
  const [searchTerm, setSearchTerm] = useState("");
  const [propertyFilter, setPropertyFilter] = useState("All");
  const [locationFilter, setLocationFilter] = useState("All");

  const pageTitles = {
    home: "Dashboard",
    customers: "Customers",
    reminders: "Reminders",
    settings: "Settings",
  };

  // Fetch customers from MongoDB through the backend.
  async function loadCustomers() {
    try {
      setLoadError("");

      const response = await fetch(`${API_URL}/customers`);

      if (!response.ok) {
        throw new Error("Could not load customers.");
      }

      const data = await response.json();
      setCustomers(data.customers || []);
    } catch (error) {
      console.error("Error loading customers:", error);
      setLoadError(
        "Unable to load customers. Please check your backend connection."
      );
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    loadCustomers();
  }, []);

  // Save a new customer through the backend API.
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
        throw new Error(data.message || "Could not save customer.");
      }

      setCustomers((current) => [data.customer, ...current]);
      setShowForm(false);

      return true;
    } catch (error) {
      console.error("Error saving customer:", error);
      alert(error.message || "Could not save customer.");
      return false;
    }
  }

  const today = getTodayDate();

  const todayCustomers = customers.filter(
    (customer) => customer.followUpDate === today
  );

  const overdueCustomers = customers.filter(
    (customer) =>
      customer.followUpDate && customer.followUpDate < today
  );

  const upcomingCustomers = customers
    .filter(
      (customer) =>
        customer.followUpDate && customer.followUpDate > today
    )
    .sort((a, b) =>
      a.followUpDate.localeCompare(b.followUpDate)
    );

  // Get unique customer locations dynamically.
  const locations = [
    ...new Set(
      customers
        .map((customer) => customer.location?.trim())
        .filter(Boolean)
    ),
  ].sort();

  // Search and filter customers.
  const filteredCustomers = customers.filter((customer) => {
    const search = searchTerm.trim().toLowerCase();

    const matchesSearch =
      customer.name?.toLowerCase().includes(search) ||
      String(customer.phone || "").toLowerCase().includes(search);

    const matchesProperty =
      propertyFilter === "All" ||
      customer.propertyType === propertyFilter;

    const matchesLocation =
      locationFilter === "All" ||
      customer.location?.trim() === locationFilter;

    return matchesSearch && matchesProperty && matchesLocation;
  });

  // Reset all search filters.
  function clearFilters() {
    setSearchTerm("");
    setPropertyFilter("All");
    setLocationFilter("All");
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
              <p className="text-xs text-slate-500">
                Real Estate CRM
              </p>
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

        {loadError && (
          <div className="mb-5 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {loadError}
            <button
              onClick={loadCustomers}
              className="ml-2 font-semibold underline"
            >
              Retry
            </button>
          </div>
        )}

        {activePage === "home" && (
          <Dashboard
            customers={customers}
            todayCustomers={todayCustomers}
            overdueCustomers={overdueCustomers}
            upcomingCustomers={upcomingCustomers}
            isLoading={isLoading}
            onViewReminders={() => setActivePage("reminders")}
            onViewCustomers={() => setActivePage("customers")}
          />
        )}

        {/* Customers page */}
        {activePage === "customers" && (
          <section className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-lg font-semibold text-slate-900">
                Customer Management
              </h3>

              <button
                onClick={() => setShowForm((current) => !current)}
                className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800"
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
                <Users className="mx-auto mb-3 text-slate-400" size={30} />
                <p className="font-medium text-slate-700">
                  No customers added yet
                </p>
                <p className="mt-1 text-sm text-slate-500">
                  Add a customer to start tracking follow-ups.
                </p>
              </div>
            ) : (
              <>
                {/* Search and filters */}
                <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                  <div className="relative">
                    <Search
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                      size={19}
                    />

                    <input
                      type="text"
                      placeholder="Search by name or phone number..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 py-3 pl-10 pr-10 text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                    />

                    {searchTerm && (
                      <button
                        onClick={() => setSearchTerm("")}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                        aria-label="Clear search"
                      >
                        <X size={18} />
                      </button>
                    )}
                  </div>

                  <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {/* Property filter */}
                    <select
                      value={propertyFilter}
                      onChange={(e) => setPropertyFilter(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-3 text-sm outline-none focus:border-blue-600"
                    >
                      <option value="All">All Property Types</option>
                      <option value="Residential">Residential</option>
                      <option value="Commercial">Commercial</option>
                      <option value="Plot">Plot</option>
                    </select>

                    {/* Location filter */}
                    <select
                      value={locationFilter}
                      onChange={(e) => setLocationFilter(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-3 text-sm outline-none focus:border-blue-600"
                    >
                      <option value="All">All Locations</option>

                      {locations.map((location) => (
                        <option key={location} value={location}>
                          {location}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm text-slate-500">
                      Showing{" "}
                      <span className="font-semibold text-slate-800">
                        {filteredCustomers.length}
                      </span>{" "}
                      of{" "}
                      <span className="font-semibold text-slate-800">
                        {customers.length}
                      </span>{" "}
                      customers
                    </p>

                    {(searchTerm ||
                      propertyFilter !== "All" ||
                      locationFilter !== "All") && (
                      <button
                        onClick={clearFilters}
                        className="text-sm font-semibold text-blue-700 hover:underline"
                      >
                        Clear all filters
                      </button>
                    )}
                  </div>
                </div>

                {/* Filtered customer list */}
                {filteredCustomers.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center">
                    <Search
                      className="mx-auto mb-3 text-slate-400"
                      size={30}
                    />
                    <p className="font-medium text-slate-700">
                      No matching customers found
                    </p>
                    <p className="mt-1 text-sm text-slate-500">
                      Try changing your search or filters.
                    </p>

                    <button
                      onClick={clearFilters}
                      className="mt-3 text-sm font-semibold text-blue-700 hover:underline"
                    >
                      Clear filters
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {filteredCustomers.map((customer) => (
                      <CustomerCard
                        key={customer.id || customer._id}
                        customer={customer}
                      />
                    ))}
                  </div>
                )}
              </>
            )}
          </section>
        )}

        {activePage === "reminders" && (
          <Reminders
            todayCustomers={todayCustomers}
            overdueCustomers={overdueCustomers}
            upcomingCustomers={upcomingCustomers}
            isLoading={isLoading}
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

// Dashboard
function Dashboard({
  customers,
  todayCustomers,
  overdueCustomers,
  upcomingCustomers,
  isLoading,
  onViewReminders,
  onViewCustomers,
}) {
  return (
    <div className="space-y-6">
      <div className="rounded-2xl bg-blue-700 p-5 text-white shadow-sm">
        <p className="text-sm text-blue-100">
          Your follow-up schedule
        </p>

        <h3 className="mt-2 text-3xl font-bold">
          Today's calls
        </h3>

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
          value={isLoading ? "..." : customers.length}
          icon={Users}
          onClick={onViewCustomers}
        />

        <SummaryCard
          title="Today's calls"
          value={isLoading ? "..." : todayCustomers.length}
          icon={CalendarDays}
        />

        <SummaryCard
          title="Overdue calls"
          value={isLoading ? "..." : overdueCustomers.length}
          icon={Clock}
        />
      </div>

      <section>
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-lg font-semibold text-slate-900">
            Today's schedule
          </h3>
          <button
            onClick={onViewReminders}
            className="text-sm font-medium text-blue-700"
          >
            View all
          </button>
        </div>

        {isLoading ? (
          <p className="rounded-xl bg-white p-6 text-sm text-slate-500">
            Loading schedule...
          </p>
        ) : todayCustomers.length === 0 ? (
          <EmptyMessage message="No follow-ups scheduled for today." />
        ) : (
          <div className="space-y-3">
            {todayCustomers.map((customer) => (
              <CustomerCard
                key={customer.id || customer._id}
                customer={customer}
              />
            ))}
          </div>
        )}
      </section>

      <section>
        <h3 className="mb-3 text-lg font-semibold text-slate-900">
          Upcoming follow-ups
        </h3>

        {isLoading ? (
          <p className="rounded-xl bg-white p-6 text-sm text-slate-500">
            Loading upcoming follow-ups...
          </p>
        ) : upcomingCustomers.length === 0 ? (
          <EmptyMessage message="No upcoming follow-ups." />
        ) : (
          <div className="space-y-3">
            {upcomingCustomers.slice(0, 3).map((customer) => (
              <CustomerCard
                key={customer.id || customer._id}
                customer={customer}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

// Customer card
function CustomerCard({ customer }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <p className="font-semibold text-slate-900">
          {customer.name}
        </p>

        <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700">
          {customer.propertyType || "Property not specified"}
        </span>
      </div>

      <div className="mt-3 space-y-2 text-sm text-slate-600">
        <p className="flex items-center gap-2">
          <Phone size={15} />
          {customer.phone}
        </p>

        {customer.location && (
          <p className="flex items-center gap-2">
            <MapPin size={15} />
            {customer.location}
          </p>
        )}

        <p className="flex items-center gap-2">
          <CalendarDays size={15} />
          Follow-up: {formatDate(customer.followUpDate)}
        </p>

        {customer.notes && (
          <p className="border-t border-slate-100 pt-2">
            Notes: {customer.notes}
          </p>
        )}
      </div>
    </div>
  );
}

// Reminders page
function Reminders({
  todayCustomers,
  overdueCustomers,
  upcomingCustomers,
  isLoading,
}) {
  if (isLoading) {
    return (
      <p className="rounded-xl bg-white p-6 text-sm text-slate-500">
        Loading reminders...
      </p>
    );
  }

  return (
    <div className="space-y-6">
      <section>
        <h3 className="mb-3 text-lg font-semibold text-red-700">
          Overdue calls ({overdueCustomers.length})
        </h3>

        {overdueCustomers.length === 0 ? (
          <EmptyMessage message="No overdue follow-ups." />
        ) : (
          <div className="space-y-3">
            {overdueCustomers.map((customer) => (
              <CustomerCard
                key={customer.id || customer._id}
                customer={customer}
              />
            ))}
          </div>
        )}
      </section>

      <section>
        <h3 className="mb-3 text-lg font-semibold text-blue-700">
          Today's calls ({todayCustomers.length})
        </h3>

        {todayCustomers.length === 0 ? (
          <EmptyMessage message="No calls scheduled for today." />
        ) : (
          <div className="space-y-3">
            {todayCustomers.map((customer) => (
              <CustomerCard
                key={customer.id || customer._id}
                customer={customer}
              />
            ))}
          </div>
        )}
      </section>

      <section>
        <h3 className="mb-3 text-lg font-semibold text-slate-900">
          Upcoming calls ({upcomingCustomers.length})
        </h3>

        {upcomingCustomers.length === 0 ? (
          <EmptyMessage message="No upcoming calls scheduled." />
        ) : (
          <div className="space-y-3">
            {upcomingCustomers.map((customer) => (
              <CustomerCard
                key={customer.id || customer._id}
                customer={customer}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function SummaryCard({ title, value, icon: Icon, onClick }) {
  const content = (
    <>
      <Icon className="mb-3 text-blue-700" size={22} />
      <p className="text-2xl font-bold text-slate-900">{value}</p>
      <p className="mt-1 text-xs text-slate-500">{title}</p>
    </>
  );

  return onClick ? (
    <button
      onClick={onClick}
      className="rounded-xl border border-slate-200 bg-white p-4 text-left shadow-sm hover:bg-slate-50"
    >
      {content}
    </button>
  ) : (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      {content}
    </div>
  );
}

function EmptyMessage({ message }) {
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

function Placeholder({ title, description }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-6">
      <h3 className="text-lg font-semibold text-slate-900">
        {title}
      </h3>
      <p className="mt-2 text-sm text-slate-500">
        {description}
      </p>
    </div>
  );
}

export default App;
