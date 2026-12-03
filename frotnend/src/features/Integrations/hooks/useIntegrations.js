
import api from "@/axios";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";

const initialIntegrations = {
  gmail: {
    connected: false,
    email: null,
  },
  google_calendar: {
    connected: false,
    email: null,
  },
  instagram: {
    connected: false,
    accounts: [],
  },
};

const useIntegrations = () => {
  const [integrations, setIntegrations] = useState(initialIntegrations);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [connecting, setConnecting] = useState(null);
  const [disconnecting, setDisconnecting] = useState(false);

  const [disconnectDialog, setDisconnectDialog] = useState({
    open: false,
    type: null,
    integrationId: null,
  });

  // Fetch all integrations
  const fetchIntegrations = useCallback(async (showLoader = true) => {
    try {
      if (showLoader) {
        setLoading(true);
      } else {
        setRefreshing(true);
      }

      const { data } = await api.get("/api/integrations/all");

      if (data.success) {
        setIntegrations({
          ...initialIntegrations,
          ...data.integrations,
        });
      }
    } catch (error) {
      console.error("Fetch Integrations Error:", error);

      toast.error(
        error.response?.data?.message ||
          "Failed to load integrations."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchIntegrations();
  }, [fetchIntegrations]);

  // Connect Google
  const connectGoogle = async () => {
    try {
      setConnecting("google");

      const { data } = await api.get(
        "/api/integrations/google/connect"
      );

      if (!data.success || !data.authUrl) {
        throw new Error("Unable to start Google authorization.");
      }

      window.location.assign(data.authUrl);
    } catch (error) {
      console.error("Google Connect Error:", error);

      toast.error(
        error.response?.data?.message ||
          error.message ||
          "Failed to connect Google."
      );

      setConnecting(null);
    }
  };

  // Connect Instagram
  const connectInstagram = async () => {
    try {
      setConnecting("instagram");

      const { data } = await api.get(
        "/api/integrations/instagram/connect"
      );

      if (!data.success || !data.authUrl) {
        throw new Error("Unable to start Instagram authorization.");
      }

      window.location.assign(data.authUrl);
    } catch (error) {
      console.error("Instagram Connect Error:", error);

      toast.error(
        error.response?.data?.message ||
          error.message ||
          "Failed to connect Instagram."
      );

      setConnecting(null);
    }
  };

  // Open disconnect confirmation
  const openDisconnectDialog = (type, integrationId = null) => {
    setDisconnectDialog({
      open: true,
      type,
      integrationId,
    });
  };

  // Close disconnect confirmation
  const closeDisconnectDialog = (open) => {
    if (disconnecting) return;

    setDisconnectDialog((prev) => ({
      ...prev,
      open,
    }));
  };

  // Confirm disconnect
  const confirmDisconnect = async () => {
    const { type, integrationId } = disconnectDialog;

    if (!type) return;

    try {
      setDisconnecting(true);

      if (type === "google") {
        await api.delete("/api/integrations/google/disconnect");

        toast.success("Google account disconnected successfully.");
      } else if (type === "instagram") {
        if (!integrationId) {
          throw new Error("Instagram integration ID is missing.");
        }

        await api.delete(
          `/api/integrations/instagram/disconnect/${integrationId}`
        );

        toast.success("Instagram account disconnected successfully.");
      }

      setDisconnectDialog({
        open: false,
        type: null,
        integrationId: null,
      });

      await fetchIntegrations(false);
    } catch (error) {
      console.error("Disconnect Integration Error:", error);

      toast.error(
        error.response?.data?.message ||
          error.message ||
          "Failed to disconnect integration."
      );
    } finally {
      setDisconnecting(false);
    }
  };

  return {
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
  };
};

export default useIntegrations;
