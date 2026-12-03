
import { useEffect } from "react";
import { useSearchParams } from "react-router-dom";

import {
  CheckCircle2,
  Loader2,
  RefreshCw,
  Workflow,
  Plug,
} from "lucide-react";

import { toast } from "sonner";

import {
  useIntegrations,
  GoogleIntegration,
  InstagramIntegration,
  DisconnectDialog,
} from "@/features/Integrations";

const Integrations = () => {
  const [searchParams, setSearchParams] = useSearchParams();

  const {
    integrations,
    loading,
    refreshing,
    connecting,
    disconnecting,
    disconnectDialog,
    fetchIntegrations,
    connectGoogle,
    connectInstagram,
    openDisconnectDialog,
    closeDisconnectDialog,
    confirmDisconnect,
  } = useIntegrations();

  // Handle OAuth callback query parameters
  useEffect(() => {
    const success =
      searchParams.get("success") ||
      searchParams.get("status");

    const error = searchParams.get("error");

    if (success === "google_connected") {
      toast.success("Google account connected successfully.");
      fetchIntegrations(false);
    }

    if (success === "instagram_connected") {
      toast.success("Instagram account connected successfully.");
      fetchIntegrations(false);
    }

    if (error) {
      const errorMessages = {
        invalid_oauth_state: "Invalid authorization request.",
        expired_oauth_state: "Authorization session expired. Try again.",
        google_access_denied: "Google authorization was denied.",
        instagram_access_denied: "Instagram authorization was denied.",
        missing_authorization_code: "Authorization code was not received.",
        google_auth_failed: "Google connection failed.",
        instagram_auth_failed: "Instagram connection failed.",
        no_instagram_accounts_found: "No Instagram accounts were found.",
        integration_already_exists: "This account is already connected.",
      };

      toast.error(
        errorMessages[error] || "Integration connection failed."
      );
    }

    if (success || error) {
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams, fetchIntegrations]);

  const handleGoogleDisconnect = () => {
    openDisconnectDialog("google");
  };

  const handleInstagramDisconnect = (integrationId) => {
    openDisconnectDialog("instagram", integrationId);
  };

  const getDisconnectName = () => {
    if (disconnectDialog.type === "google") {
      return "Google";
    }

    if (disconnectDialog.type === "instagram") {
      return "Instagram";
    }

    return "integration";
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#080B16]">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-8 w-8 animate-spin text-violet-500" />

          <p className="text-sm text-gray-400">
            Loading integrations...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#080B16] px-4 py-8 text-white sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl space-y-8">

        {/* Page Header */}
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="mb-3 flex items-center gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 to-blue-600">
                <Workflow className="h-5 w-5 text-white" />
              </div>

              <span className="text-sm font-semibold tracking-wide text-violet-400">
                AGENTFLOW
              </span>
            </div>

            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
              Integrations
            </h1>

            <p className="mt-2 max-w-xl text-sm leading-6 text-gray-400">
              Connect your favorite applications with AgentFlow.
              Give your AI agents access to external tools and services.
            </p>
          </div>

          <button
            type="button"
            onClick={() => fetchIntegrations(false)}
            disabled={refreshing}
            className="inline-flex w-fit items-center gap-2 rounded-lg border border-white/10 bg-white/[0.04] px-4 py-2.5 text-sm font-medium text-gray-300 transition hover:bg-white/[0.08] disabled:opacity-50"
          >
            <RefreshCw
              className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`}
            />

            Refresh
          </button>
        </div>

        {/* Integration Overview */}
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-white/[0.08] bg-[#0C1120] p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-violet-500/10">
                <Plug className="h-5 w-5 text-violet-400" />
              </div>

              <div>
                <p className="text-sm text-gray-400">
                  Connected Services
                </p>

                <p className="mt-1 text-xl font-bold text-white">
                  {[
                    integrations.gmail?.connected,
                    integrations.google_calendar?.connected,
                    integrations.instagram?.connected,
                  ].filter(Boolean).length}
                  <span className="ml-1 text-sm font-normal text-gray-500">
                    / 3
                  </span>
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-white/[0.08] bg-[#0C1120] p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-500/10">
                <CheckCircle2 className="h-5 w-5 text-emerald-400" />
              </div>

              <div>
                <p className="text-sm text-gray-400">
                  Connection Status
                </p>

                <p className="mt-1 text-sm font-semibold text-white">
                  {[
                    integrations.gmail?.connected,
                    integrations.google_calendar?.connected,
                    integrations.instagram?.connected,
                  ].some(Boolean)
                    ? "Active"
                    : "Not Connected"}
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-white/[0.08] bg-[#0C1120] p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-pink-500/10">
                <Plug className="h-5 w-5 text-pink-400" />
              </div>

              <div>
                <p className="text-sm text-gray-400">
                  Instagram Accounts
                </p>

                <p className="mt-1 text-xl font-bold text-white">
                  {integrations.instagram?.accounts?.length || 0}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Google Integrations */}
        <section className="space-y-4">
          <div>
            <h2 className="text-lg font-semibold text-white">
              Google Services
            </h2>

            <p className="mt-1 text-sm text-gray-400">
              Connect Gmail and Google Calendar to your AI agents.
            </p>
          </div>

          <GoogleIntegration
            gmail={integrations.gmail}
            googleCalendar={integrations.google_calendar}
            connecting={connecting === "google"}
            onConnect={connectGoogle}
            onDisconnect={handleGoogleDisconnect}
          />
        </section>

        {/* Instagram Integration */}
        <section className="space-y-4">
          <div>
            <h2 className="text-lg font-semibold text-white">
              Social Media
            </h2>

            <p className="mt-1 text-sm text-gray-400">
              Connect your Instagram accounts for social media automation.
            </p>
          </div>

          <InstagramIntegration
            instagram={integrations.instagram}
            connecting={connecting === "instagram"}
            disconnecting={disconnecting}
            onConnect={connectInstagram}
            onDisconnect={handleInstagramDisconnect}
          />
        </section>

        {/* Disconnect Confirmation Dialog */}
        <DisconnectDialog
          open={disconnectDialog.open}
          onOpenChange={closeDisconnectDialog}
          integrationName={getDisconnectName()}
          loading={disconnecting}
          onConfirm={confirmDisconnect}
        />

      </div>
    </div>
  );
};

export default Integrations;
