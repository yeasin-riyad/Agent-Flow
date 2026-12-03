
import { CalendarDays, Mail } from "lucide-react";
import IntegrationCard from "./IntegrationCard";

const GoogleIntegration = ({
  gmail,
  googleCalendar,
  connecting,
  onConnect,
  onDisconnect,
}) => {
  const googleConnected =
    gmail?.connected || googleCalendar?.connected;

  const email = gmail?.email || googleCalendar?.email || null;

  return (
    <div className="grid gap-5 md:grid-cols-2">
      <IntegrationCard
        icon={Mail}
        name="Gmail"
        description="Read emails and send messages through your connected Google account."
        connected={gmail?.connected}
        accountName={gmail?.email}
        connecting={connecting}
        onConnect={onConnect}
        onDisconnect={onDisconnect}
      />

      <IntegrationCard
        icon={CalendarDays}
        name="Google Calendar"
        description="Access calendar events and manage your Google Calendar activities."
        connected={googleCalendar?.connected}
        accountName={googleCalendar?.email}
        connecting={connecting}
        onConnect={onConnect}
        onDisconnect={onDisconnect}
      />

      {googleConnected && (
        <div className="md:col-span-2 rounded-xl border border-violet-500/20 bg-violet-500/[0.06] p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-medium text-white">
                Google Account
              </p>

              <p className="mt-1 text-sm text-gray-400">
                {email || "Connected Google account"}
              </p>
            </div>

            <button
              type="button"
              onClick={onDisconnect}
              className="w-fit rounded-lg border border-red-500/20 bg-red-500/10 px-4 py-2 text-sm font-medium text-red-400 transition hover:bg-red-500/20"
            >
              Disconnect Google
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default GoogleIntegration;
