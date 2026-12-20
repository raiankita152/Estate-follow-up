import { useEffect, useState } from "react";
import {
  House,
  Users,
  CalendarDays,
  SettingsIcon,
} from "lucide-react";

import Dashboard from "./components/dashboard/Dashboard";
import CustomerManagement from "./components/customers/CustomerManagement";
import CustomerDetails from "./components/customers/CustomerDetails";
import Reminders from "./components/reminders/Reminders";
import Placeholder from "./components/common/Placeholder";
import TopHeader from "./components/layout/TopHeader";
import Navigation from "./components/layout/Navigation";
import { getTodayDate } from "./utils/date";
import Settings from "./components/Settings";

const API_URL = "http://localhost:5000/api";

const navigation = [
  { id: "home", label: "Home", icon: House },
  { id: "customers", label: "Customers", icon: Users },
  { id: "reminders", label: "Reminders", icon: CalendarDays },
  { id: "settings", label: "Settings", icon: SettingsIcon },
];

const pageTitles = {
  home: "Dashboard",
  customers: "Customers",
  reminders: "Reminders",
  settings: "Settings",
  "customer-details": "Customer Details",
};

function App() {
  const [activePage, setActivePage] = useState("home");
  const [customers, setCustomers] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [selectedCustomer, setSelectedCustomer] = useState(null);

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
      return true;
    } catch (error) {
      console.error("Error saving customer:", error);
      alert(error.message || "Could not save customer.");
      return false;
    }
  }


async function handleRescheduleFollowUp(customer, followUpDate, followUpTime) {
  try {
    const customerId = customer.id || customer._id;

    const response = await fetch(
      `${API_URL}/customers/${customerId}/follow-up`,
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ followUpDate, followUpTime }),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Could not reschedule follow-up.");
    }

    setCustomers((current) =>
      current.map((item) =>
        (item.id || item._id) === customerId ? data.customer : item
      )
    );

    return true;
  } catch (error) {
    console.error("Rescheduling error:", error);
    alert(error.message || "Could not reschedule follow-up.");
    return false;
  }
}

async function handleCompleteFollowUp(customer) {
  try {
    const customerId = customer.id || customer._id;

    const response = await fetch(
      `${API_URL}/customers/${customerId}/complete`,
      { method: "PATCH" }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Could not complete follow-up.");
    }

    setCustomers((current) =>
      current.map((item) =>
        (item.id || item._id) === customerId ? data.customer : item
      )
    );

    return true;
  } catch (error) {
    console.error("Completion error:", error);
    alert(error.message || "Could not mark follow-up completed.");
    return false;
  }
}

  function handleViewCustomer(customer) {
    setSelectedCustomer(customer);
    setActivePage("customer-details");
  }

  function handleBackToCustomers() {
    setSelectedCustomer(null);
    setActivePage("customers");
  }

  function handleAddCustomer() {
    setActivePage("customers");
    // The CustomerManagement component opens its form when its Add button is clicked.
    // This top-bar action navigates to the Customers page.
  }

  const today = getTodayDate();

  const pendingCustomers = customers.filter(
  (customer) => customer.followUpStatus !== "completed"
);

const completedCustomers = customers.filter(
  (customer) => customer.followUpStatus === "completed"
);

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

  return (
    <div className="min-h-screen bg-slate-50 pb-20 md:pb-0">
      <TopHeader onAddCustomer={handleAddCustomer} />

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

        {activePage === "customers" && (
          <CustomerManagement
            customers={customers}
            isLoading={isLoading}
            onSaveCustomer={handleSaveCustomer}
            onViewCustomer={handleViewCustomer}
          />
        )}

        {activePage === "customer-details" && selectedCustomer && (
          <CustomerDetails
            customer={selectedCustomer}
            onBack={handleBackToCustomers}
          />
        )}

       
{activePage === "reminders" && (
  <Reminders
    todayCustomers={todayCustomers}
    overdueCustomers={overdueCustomers}
    upcomingCustomers={upcomingCustomers}
    completedCustomers={completedCustomers}
    isLoading={isLoading}
    onReschedule={handleRescheduleFollowUp}
    onComplete={handleCompleteFollowUp}
  />
)}


{activePage === "settings" && <Settings />}
      </main>

      <Navigation
        navigation={navigation}
        activePage={activePage}
        onNavigate={setActivePage}
      />
    </div>
  );
}

export default App;
