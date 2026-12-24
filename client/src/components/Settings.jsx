
import API_URL from "../config/api";

import { useEffect, useState } from "react";
import {
  CalendarDays,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Unlink,
  Link2,
} from "lucide-react";



function Settings() {
  const [connection, setConnection] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isDisconnecting, setIsDisconnecting] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function loadConnectionStatus() {
    try {
      setIsLoading(true);
      setError("");

      const response = await fetch(`${API_URL}/auth/google/status`, { credentials: "include" });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to check connection.");
      }

      setConnection(data);
    } catch (err) {
      console.error("Google Calendar status error:", err);
      setError(err.message || "Unable to connect to the backend.");
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    loadConnectionStatus();

    const params = new URLSearchParams(window.location.search);
    const status = params.get("googleCalendar");

    if (status === "connected") {
      setMessage("Google Calendar connected successfully!");
      window.history.replaceState({}, document.title, window.location.pathname);
    } else if (status === "error") {
      setError("Google Calendar connection failed. Please try again.");
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  }, []);

  function handleConnect() {
    window.location.href = `${API_URL}/auth/google`;
  }

  async function handleDisconnect() {
    const confirmed = window.confirm(
      "Are you sure you want to disconnect Google Calendar?"
    );

    if (!confirmed) return;

    try {
      setIsDisconnecting(true);
      setError("");
      setMessage("");

      const response = await fetch(
        `${API_URL}/auth/google/disconnect`,
        { method: "POST", credentials: "include" }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Could not disconnect Google Calendar.");
      }

      setMessage("Google Calendar disconnected successfully.");
      await loadConnectionStatus();
    } catch (err) {
      console.error("Google Calendar disconnect error:", err);
      setError(err.message || "Could not disconnect Google Calendar.");
    } finally {
      setIsDisconnecting(false);
    }
  }

  const isConnected = connection?.connected === true;

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-blue-50 p-3">
            <CalendarDays className="h-7 w-7 text-blue-600" />
          </div>

          <div>
            <h3 className="text-lg font-semibold text-slate-900">
              Google Calendar
            </h3>
            <p className="text-sm text-slate-500">
              Manage your Google Calendar integration.
            </p>
          </div>
        </div>

        {error && (
          <div className="mt-5 flex gap-2 rounded-lg bg-red-50 p-3 text-sm text-red-700">
            <AlertCircle className="h-5 w-5 shrink-0" />
            {error}
          </div>
        )}

        {message && (
          <div className="mt-5 flex gap-2 rounded-lg bg-green-50 p-3 text-sm text-green-700">
            <CheckCircle2 className="h-5 w-5 shrink-0" />
            {message}
          </div>
        )}

        <div className="mt-6 rounded-xl border border-slate-200 p-5">
          {isLoading ? (
            <div className="flex items-center gap-2 text-slate-500">
              <RefreshCw className="h-5 w-5 animate-spin" />
              Checking connection...
            </div>
          ) : isConnected ? (
            <>
              <div className="flex items-center gap-2 text-green-700">
                <CheckCircle2 className="h-5 w-5" />
                <span className="font-semibold">Connected</span>
              </div>

              <p className="mt-3 text-sm text-slate-500">
                Connected Google account
              </p>

              <p className="mt-1 font-medium text-slate-900">
                {connection.account?.email || "Google account"}
              </p>

              <button
                onClick={handleDisconnect}
                disabled={isDisconnecting}
                className="mt-5 flex items-center gap-2 rounded-lg border border-red-200 px-4 py-2 text-sm font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50"
              >
                <Unlink className="h-4 w-4" />
                {isDisconnecting ? "Disconnecting..." : "Disconnect"}
              </button>
            </>
          ) : (
            <>
              <div className="flex items-center gap-2 text-amber-600">
                <AlertCircle className="h-5 w-5" />
                <span className="font-semibold">Not connected</span>
              </div>

              <p className="mt-3 text-sm text-slate-500">
                Connect your Google account to automatically add customer
                follow-ups to Google Calendar.
              </p>

              <button
                onClick={handleConnect}
                className="mt-5 flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700"
              >
                <Link2 className="h-4 w-4" />
                Connect Google Calendar
              </button>
            </>
          )}
        </div>

        <div className="mt-5 rounded-lg bg-slate-50 p-4">
          <h4 className="font-semibold text-slate-800">
            How does it work?
          </h4>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-600">
            <li>Connect your Google account.</li>
            <li>New customer follow-ups create Calendar events.</li>
            <li>Rescheduled follow-ups update Calendar events.</li>
            <li>Completed follow-ups remove their Calendar events.</li>
          </ul>
        </div>

        <button
          onClick={loadConnectionStatus}
          disabled={isLoading}
          className="mt-5 flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-blue-600 disabled:opacity-50"
        >
          <RefreshCw className="h-4 w-4" />
          Refresh connection status
        </button>
      </div>
    </div>
  );
}

export default Settings;
