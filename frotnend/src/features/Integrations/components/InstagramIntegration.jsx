
import { Camera, Loader2, Plus, Unplug } from "lucide-react";

const InstagramIntegration = ({
  instagram,
  connecting,
  disconnecting,
  onConnect,
  onDisconnect,
}) => {
  const accounts = instagram?.accounts || [];

  const connected = instagram?.connected && accounts.length > 0;

  return (
    <div className="rounded-2xl border border-white/[0.08] bg-[#0C1120] p-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04]">
            <Camera className="h-6 w-6 text-pink-400" />
          </div>

          <div>
            <h3 className="font-semibold text-white">Instagram</h3>

            <p className="mt-1 max-w-xl text-sm leading-6 text-gray-400">
              Connect your Instagram accounts to enable AI-powered
              Instagram automation and account management.
            </p>
          </div>
        </div>

        {connected && (
          <span className="w-fit rounded-full border border-emerald-500/20 bg-emerald-500/10 px-2.5 py-1 text-xs font-medium text-emerald-400">
            {accounts.length} Account{accounts.length > 1 ? "s" : ""} Connected
          </span>
        )}
      </div>

      {connected && (
        <div className="mt-6 space-y-3">
          <h4 className="text-sm font-medium text-gray-300">
            Connected Accounts
          </h4>

          {accounts.map((account) => (
            <div
              key={account.integrationId}
              className="flex flex-col gap-3 rounded-xl border border-white/[0.07] bg-white/[0.025] p-3 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex min-w-0 items-center gap-3">
                {account.profilePicture ? (
                  <img
                    src={account.profilePicture}
                    alt={account.username || "Instagram profile"}
                    className="h-11 w-11 rounded-full border border-white/10 object-cover"
                  />
                ) : (
                  <div className="flex h-11 w-11 items-center justify-center rounded-full bg-pink-500/10">
                    <Camera className="h-5 w-5 text-pink-400" />
                  </div>
                )}

                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-white">
                    {account.displayName || account.username || "Instagram Account"}
                  </p>

                  <p className="truncate text-xs text-gray-500">
                    {account.username
                      ? `@${account.username}`
                      : "Instagram account"}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() =>
                  onDisconnect(account.integrationId)
                }
                disabled={disconnecting}
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg border border-red-500/20 bg-red-500/10 px-3 py-2 text-xs font-medium text-red-400 transition hover:bg-red-500/20 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {disconnecting ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Unplug className="h-3.5 w-3.5" />
                )}

                Disconnect
              </button>
            </div>
          ))}
        </div>
      )}

      <div className="mt-5 flex justify-end">
        <button
          type="button"
          onClick={onConnect}
          disabled={connecting}
          className="inline-flex items-center gap-2 rounded-lg bg-violet-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {connecting ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Plus className="h-4 w-4" />
          )}

          {connecting ? "Connecting..." : "Connect Instagram"}
        </button>
      </div>
    </div>
  );
};

export default InstagramIntegration;
