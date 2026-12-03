
import { CheckCircle2, Loader2, Unplug } from "lucide-react";

const IntegrationCard = ({
  icon: Icon,
  name,
  description,
  connected = false,
  accountName,
  onConnect,
  onDisconnect,
  connecting = false,
  disconnecting = false,
  children,
}) => {
  return (
    <div className="rounded-2xl border border-white/[0.08] bg-[#0C1120] p-5 transition hover:border-violet-500/30">
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-start gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04]">
            {Icon && <Icon className="h-6 w-6 text-violet-400" />}
          </div>

          <div>
            <h3 className="font-semibold text-white">{name}</h3>

            <p className="mt-1 text-sm leading-6 text-gray-400">
              {description}
            </p>
          </div>
        </div>

        {connected && (
          <div className="flex shrink-0 items-center gap-1.5 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-2.5 py-1">
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />

            <span className="text-xs font-medium text-emerald-400">
              Connected
            </span>
          </div>
        )}
      </div>

      {accountName && (
        <div className="mt-5 rounded-lg border border-white/[0.06] bg-white/[0.03] px-3 py-2.5">
          <p className="text-xs text-gray-500">Connected account</p>

          <p className="mt-1 truncate text-sm font-medium text-gray-200">
            {accountName}
          </p>
        </div>
      )}

      {children}

      <div className="mt-5 flex items-center justify-end">
        {connected ? (
          <button
            type="button"
            onClick={onDisconnect}
            disabled={disconnecting}
            className="inline-flex items-center gap-2 rounded-lg border border-red-500/20 bg-red-500/10 px-4 py-2 text-sm font-medium text-red-400 transition hover:bg-red-500/20 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {disconnecting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Unplug className="h-4 w-4" />
            )}

            Disconnect
          </button>
        ) : (
          <button
            type="button"
            onClick={onConnect}
            disabled={connecting}
            className="inline-flex items-center gap-2 rounded-lg bg-violet-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {connecting && (
              <Loader2 className="h-4 w-4 animate-spin" />
            )}

            {connecting ? "Connecting..." : "Connect"}
          </button>
        )}
      </div>
    </div>
  );
};

export default IntegrationCard;
