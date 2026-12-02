
import jwt from "jsonwebtoken";
import { google } from "googleapis";
import crypto from "crypto";

import {
  oauth2Client,
  scopes,
  createGoogleOAuthClient,
} from "../config/googleOAuth.js";


import {
  instagramConfig,
  INSTAGRAM_AUTH_URL,
} from "../config/instagramOAuth.js";

import {
  encryptToken,
  decryptToken
} from "../utils/tokenEncryption.js";
import Integration from "../models/integration.model.js";


// --------------------------------------------------
// Helpers
// --------------------------------------------------

const getFrontendUrl = () => {
  const frontendUrl = process.env.FRONTEND_URL;

  if (!frontendUrl) {
    throw new Error("FRONTEND_URL is missing.");
  }

  return frontendUrl.replace(/\/$/, "");
};

const redirectToIntegrations = (res, params) => {
  const frontendUrl = getFrontendUrl();

  return res.redirect(
    `${frontendUrl}/integrations?${new URLSearchParams(params).toString()}`
  );
};

// --------------------------------------------------
// Connect Google
// GET /api/integrations/google/connect
// --------------------------------------------------

export const connectGoogle = async (req, res) => {
  try {
    const userId = req.user?._id;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized. Please login first.",
      });
    }

    const stateSecret = process.env.JWT_SECRET;

    if (!stateSecret) {
      throw new Error("JWT_SECRET is missing.");
    }

    // Generate signed OAuth state
    const state = jwt.sign(
      {
        userId: userId.toString(),
        purpose: "google_oauth",
      },
      stateSecret,
      {
        expiresIn: "10m",
      }
    );

    // Generate Google authorization URL
    const authUrl = oauth2Client.generateAuthUrl({
      access_type: "offline",
      scope: scopes,
      state,
      prompt: "consent",
      include_granted_scopes: true,
    });

    return res.status(200).json({
      success: true,
      message: "Google authorization URL generated successfully.",
      authUrl,
    });
  } catch (error) {
    console.error("Connect Google Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to generate Google authorization URL.",
    });
  }
};

// --------------------------------------------------
// Google OAuth Callback
// GET /api/integrations/google/callback
// --------------------------------------------------

export const googleCallback = async (req, res) => {
  try {
    const { code, state, error } = req.query;

    // Validate state
    if (!state || typeof state !== "string") {
      return redirectToIntegrations(res, {
        error: "invalid_oauth_state",
      });
    }

    const stateSecret = process.env.JWT_SECRET;

    if (!stateSecret) {
      throw new Error("JWT_SECRET is missing.");
    }

    // 1. Verify OAuth state
    const decoded = jwt.verify(state, stateSecret);

    if (
      !decoded ||
      typeof decoded !== "object" ||
      decoded.purpose !== "google_oauth" ||
      !decoded.userId
    ) {
      return redirectToIntegrations(res, {
        error: "invalid_oauth_state",
      });
    }

    const userId = decoded.userId;

    // 2. Handle user denying Google permission
    if (error) {
      return redirectToIntegrations(res, {
        error: "google_access_denied",
      });
    }

    if (!code || typeof code !== "string") {
      return redirectToIntegrations(res, {
        error: "missing_authorization_code",
      });
    }

    // 3. Create an isolated OAuth client for this request
    const client = createGoogleOAuthClient();

    // Exchange authorization code for tokens
    const { tokens } = await client.getToken(code);

    if (!tokens.access_token) {
      throw new Error("Google did not return an access token.");
    }

    // Set credentials on this request's client only
    client.setCredentials(tokens);

    // 4. Get authenticated Google account information
    const oauth2 = google.oauth2({
      auth: client,
      version: "v2",
    });

    const { data: googleUser } = await oauth2.userinfo.get();

    if (!googleUser.id || !googleUser.email) {
      throw new Error("Unable to retrieve Google account information.");
    }

    // 5. Find an existing connection for this exact Google account
    const existingIntegration = await Integration.findOne({
      userId,
      provider: "google",
      providerAccountId: googleUser.id,
    }).select("+tokens.accessToken +tokens.refreshToken");

    // 6. Preserve the old refresh token if Google does not return a new one
    const encryptedRefreshToken = tokens.refresh_token
      ? encryptToken(tokens.refresh_token)
      : existingIntegration?.tokens?.refreshToken || null;

    // 7. Encrypt the new access token
    const encryptedAccessToken = encryptToken(tokens.access_token);

    // 8. Prepare integration data
    const integrationData = {
      userId,
      provider: "google",

      // Gmail and Google Calendar services
      services: ["gmail", "google_calendar"],

      providerAccountId: googleUser.id,

      account: {
        email: googleUser.email,
        displayName: googleUser.name || "",
        username: googleUser.email,
        profilePicture: googleUser.picture || "",
      },

      tokens: {
        accessToken: encryptedAccessToken,
        refreshToken: encryptedRefreshToken,
        expiresAt: tokens.expiry_date
          ? new Date(tokens.expiry_date)
          : existingIntegration?.tokens?.expiresAt || null,
        tokenType: tokens.token_type || "Bearer",
      },

      scopes: tokens.scope
        ? tokens.scope.split(" ")
        : scopes,

      status: "connected",

      connectedAt: existingIntegration?.connectedAt || new Date(),

      metaData: {
        emailVerified: googleUser.verified_email ?? false,
        hostedDomain: googleUser.hd || null,
      },
    };

    // 9. Create or update the Integration document
    const integration = await Integration.findOneAndUpdate(
      {
        userId,
        provider: "google",
        providerAccountId: googleUser.id,
      },
      {
        $set: integrationData,
      },
      {
        new: true,
        upsert: true,
        runValidators: true,
        setDefaultsOnInsert: true,
      }
    );

    // 10. Redirect to frontend
    return redirectToIntegrations(res, {
      success: "google_connected",
    });
  } catch (error) {
    console.error("Google Callback Error:", error);

    if (error.name === "TokenExpiredError") {
      return redirectToIntegrations(res, {
        error: "expired_oauth_state",
      });
    }

    if (
      error.name === "JsonWebTokenError" ||
      error.name === "NotBeforeError"
    ) {
      return redirectToIntegrations(res, {
        error: "invalid_oauth_state",
      });
    }

    if (error.code === 11000) {
      return redirectToIntegrations(res, {
        error: "integration_already_exists",
      });
    }

    return redirectToIntegrations(res, {
      error: "google_auth_failed",
    });
  }
};

// --------------------------------------------------
// Connect Instagram
// GET /api/integrations/instagram/connect
// --------------------------------------------------

export const connectInstagram = async (req, res) => {
  try {
    const userId = req.user?._id;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized. Please login first.",
      });
    }

    const {
      appId,
      configId,
      redirectUri,
    } = instagramConfig;

    // Validate configuration
    if (!appId || !configId || !redirectUri) {
      throw new Error(
        "Instagram App ID, Configuration ID or Redirect URI is missing."
      );
    }

    const stateSecret = process.env.JWT_SECRET;

    if (!stateSecret) {
      throw new Error("JWT_SECRET is missing.");
    }

    // Generate unique state identifier
    const nonce = crypto.randomUUID();

    // Generate signed OAuth state
    const state = jwt.sign(
      {
        userId: userId.toString(),
        nonce,
        purpose: "instagram_oauth",
      },
      stateSecret,
      {
        expiresIn: "10m",
      }
    );

    // Build Unified Login authorization URL
    const params = new URLSearchParams({
      client_id: appId,
      config_id: configId,
      display: "popup",
      override_default_response_type: "true",
      redirect_uri: redirectUri,
      response_type: "code",
      state,
      prompt: "login",
    });

    const authUrl = `${INSTAGRAM_AUTH_URL}?${params.toString()}`;

    return res.status(200).json({
      success: true,
      message: "Instagram authorization URL generated successfully.",
      authUrl,
    });
  } catch (error) {
    console.error("Connect Instagram Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to generate Instagram authorization URL.",
    });
  }
};




const META_GRAPH_VERSION =
  process.env.META_GRAPH_API_VERSION || "v23.0";

const META_GRAPH_URL = `https://graph.facebook.com/${META_GRAPH_VERSION}`;

// --------------------------------------------------
// Meta Graph API helper
// --------------------------------------------------

const metaGraphGet = async (endpoint, params = {}) => {
  const url = new URL(`${META_GRAPH_URL}/${endpoint}`);

  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null) {
      url.searchParams.set(key, String(value));
    }
  });

  const response = await fetch(url);

  const data = await response.json();

  if (!response.ok || data.error) {
    throw new Error(
      data.error?.message || "Meta Graph API request failed."
    );
  }

  return data;
};

// --------------------------------------------------
// Instagram Callback - Unified Login
// GET /api/integrations/instagram/callback
// --------------------------------------------------

export const instagramCallback = async (req, res) => {
  try {
    const { code, state, error, error_description } = req.query;

    const frontendUrl = process.env.FRONTEND_URL;

    if (!frontendUrl) {
      throw new Error("FRONTEND_URL is missing.");
    }

    const redirectToIntegrations = (params) => {
      return res.redirect(
        `${frontendUrl.replace(/\/$/, "")}/integrations?${new URLSearchParams(params).toString()}`
      );
    };

    // 1. Validate OAuth state
    if (!state || typeof state !== "string") {
      return redirectToIntegrations({
        error: "invalid_instagram_oauth_state",
      });
    }

    const stateSecret = process.env.JWT_SECRET;

    if (!stateSecret) {
      throw new Error("JWT_SECRET is missing.");
    }

    const decoded = jwt.verify(state, stateSecret);

    if (
      !decoded ||
      typeof decoded !== "object" ||
      decoded.purpose !== "instagram_oauth" ||
      !decoded.userId ||
      !decoded.nonce
    ) {
      return redirectToIntegrations({
        error: "invalid_instagram_oauth_state",
      });
    }

    const userId = decoded.userId;

    // 2. Handle authorization denial
    if (error) {
      console.error(
        "Instagram authorization denied:",
        error_description || error
      );

      return redirectToIntegrations({
        error: "instagram_access_denied",
      });
    }

    if (!code || typeof code !== "string") {
      return redirectToIntegrations({
        error: "missing_instagram_authorization_code",
      });
    }

    // 3. Validate Instagram configuration
    const {
      appId,
      appSecret,
      redirectUri,
      configId,
    } = instagramConfig;

    if (!appId || !appSecret || !redirectUri || !configId) {
      throw new Error("Instagram OAuth configuration is incomplete.");
    }

    // 4. Exchange authorization code for access token
    const tokenParams = new URLSearchParams({
      client_id: appId,
      client_secret: appSecret,
      redirect_uri: redirectUri,
      code,
    });

    const tokenResponse = await fetch(
      `${META_GRAPH_URL}/oauth/access_token?${tokenParams.toString()}`
    );

    const tokenData = await tokenResponse.json();

    if (!tokenResponse.ok || tokenData.error) {
      throw new Error(
        tokenData.error?.message ||
        "Failed to exchange Instagram authorization code."
      );
    }

    const accessToken = tokenData.access_token;

    if (!accessToken) {
      throw new Error("Meta did not return an access token.");
    }

    // 5. Get token metadata (best effort)
    // This helps identify token type, scopes and expiry.
    let tokenInfo = {};

    try {
      const debugResponse = await metaGraphGet("debug_token", {
        input_token: accessToken,
        access_token: `${appId}|${appSecret}`,
      });

      tokenInfo = debugResponse.data || {};

      if (tokenInfo.is_valid === false) {
        throw new Error("Instagram access token is invalid.");
      }
    } catch (debugError) {
      console.warn(
        "Instagram token debug unavailable:",
        debugError.message
      );
    }

    // 6. Get Meta user information
    const metaUser = await metaGraphGet("me", {
      fields: "id,name",
      access_token: accessToken,
    });

    if (!metaUser.id) {
      throw new Error("Unable to identify the Meta user.");
    }

    // 7. Get Instagram accounts assigned through Unified Login
    const instagramAccounts = await metaGraphGet(
      "me/assigned_instagram_accounts",
      {
        fields: "id,username,name,profile_picture_url",
        limit: 100,
        access_token: accessToken,
      }
    );

    const accounts = instagramAccounts.data || [];

    if (!accounts.length) {
      console.error(
        "No Instagram accounts assigned to this Meta user."
      );

      return redirectToIntegrations({
        error: "no_instagram_accounts_found",
      });
    }

    // 8. Calculate token expiry
    // A non-expiring system-user token can have no expiry timestamp.
    let expiresAt = null;

    if (tokenInfo.expires_at > 0) {
      expiresAt = new Date(tokenInfo.expires_at * 1000);
    } else if (tokenData.expires_in > 0) {
      expiresAt = new Date(
        Date.now() + tokenData.expires_in * 1000
      );
    }

    // 9. Encrypt access token
    const encryptedAccessToken = encryptToken(accessToken);

    // Do not assume scopes if Meta does not return them.
    const grantedScopes = Array.isArray(tokenInfo.scopes)
      ? tokenInfo.scopes
      : [];

    // 10. Save each assigned Instagram account
    for (const account of accounts) {
      if (!account.id) continue;

      const existingIntegration = await Integration.findOne({
        userId,
        provider: "instagram",
        providerAccountId: account.id,
      });

      const integrationData = {
        userId,

        provider: "instagram",

        services: ["instagram"],

        providerAccountId: account.id,

        account: {
          username: account.username || "",
          displayName: account.name || account.username || "",
          profilePicture: account.profile_picture_url || "",
        },

        tokens: {
          accessToken: encryptedAccessToken,
          refreshToken: null,
          expiresAt,
          tokenType: tokenData.token_type || "Bearer",
        },

        scopes: grantedScopes,

        status: "connected",

        connectedAt:
          existingIntegration?.connectedAt || new Date(),

        metaData: {
          configurationId: configId,
          metaUserId: metaUser.id,
          tokenType: tokenInfo.type || "UNKNOWN",
          appId,
          graphApiVersion: META_GRAPH_VERSION,
        },
      };

      await Integration.findOneAndUpdate(
        {
          userId,
          provider: "instagram",
          providerAccountId: account.id,
        },
        {
          $set: integrationData,
        },
        {
          new: true,
          upsert: true,
          runValidators: true,
          setDefaultsOnInsert: true,
        }
      );
    }

    // 11. Redirect after successful connection
    return redirectToIntegrations({
      success: "instagram_connected",
      accounts: String(accounts.length),
    });

  } catch (error) {
    console.error("Instagram Callback Error:", error.message);

    const frontendUrl = process.env.FRONTEND_URL;

    if (!frontendUrl) {
      return res.status(500).send(
        "Instagram connection failed."
      );
    }

    const redirectToIntegrations = (params) => {
      return res.redirect(
        `${frontendUrl.replace(/\/$/, "")}/integrations?${new URLSearchParams(params).toString()}`
      );
    };

    if (error.name === "TokenExpiredError") {
      return redirectToIntegrations({
        error: "expired_instagram_oauth_state",
      });
    }

    if (
      error.name === "JsonWebTokenError" ||
      error.name === "NotBeforeError"
    ) {
      return redirectToIntegrations({
        error: "invalid_instagram_oauth_state",
      });
    }

    return redirectToIntegrations({
      error: "instagram_auth_failed",
    });
  }
};



export const getIntegrations = async (req, res) => {
  try {
    const userId = req.user?._id;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized. Please login first.",
      });
    }

    const integrations = await Integration.find({
      userId,
      status: "connected",
    })
      .select("-tokens -__v")
      .sort({ createdAt: -1 })
      .lean();

    // Find Google integration
    const googleConnection = integrations.find(
      (integration) => integration.provider === "google"
    );

    // Find all Instagram integrations
    const instagramConnections = integrations.filter(
      (integration) => integration.provider === "instagram"
    );

    return res.status(200).json({
      success: true,
      integrations: {
        gmail: {
          connected:
            googleConnection?.services?.includes("gmail") || false,
          email: googleConnection?.account?.email || null,
        },

        google_calendar: {
          connected:
            googleConnection?.services?.includes("google_calendar") || false,
          email: googleConnection?.account?.email || null,
        },

        instagram: {
          connected: instagramConnections.length > 0,
          accounts: instagramConnections.map((integration) => ({
            integrationId: integration._id,
            username: integration.account?.username || null,
            displayName: integration.account?.displayName || null,
            profilePicture: integration.account?.profilePicture || null,
          })),
        },
      },
    });
  } catch (error) {
    console.error("Get Integrations Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch integrations.",
    });
  }
};


// Disconnect Google integration
export const disconnectGoogle = async (req, res) => {
  try {
    const userId = req.user?._id;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized. Please login first.",
      });
    }

    // Find the authenticated user's Google integration
    const googleConnection = await Integration.findOne({
      userId,
      provider: "google",
      status: "connected",
    }).select("+tokens.accessToken +tokens.refreshToken");

    if (!googleConnection) {
      return res.status(404).json({
        success: false,
        message: "Google account is not connected.",
      });
    }

    // Prefer refresh token because it can revoke the associated access token too
    const encryptedToken =
      googleConnection.tokens?.refreshToken ||
      googleConnection.tokens?.accessToken;

    if (encryptedToken) {
      try {
        const token = decryptToken(encryptedToken);

        const response = await fetch(
          "https://oauth2.googleapis.com/revoke",
          {
            method: "POST",
            headers: {
              "Content-Type": "application/x-www-form-urlencoded",
            },
            body: new URLSearchParams({ token }),
          }
        );

        if (!response.ok) {
          const errorText = await response.text();
          console.error("Google Token Revocation Failed:", errorText);
        }
      } catch (revokeError) {
        console.error("Google Token Revocation Error:", revokeError);
      }
    }

    // Disconnect and remove stored credentials
    googleConnection.status = "revoked";
    googleConnection.tokens.accessToken = undefined;
    googleConnection.tokens.refreshToken = undefined;
    googleConnection.tokens.expiresAt = null;

    await googleConnection.save();

    return res.status(200).json({
      success: true,
      message: "Google account disconnected successfully.",
    });
  } catch (error) {
    console.error("Disconnect Google Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to disconnect Google account.",
    });
  }
};



// Disconnect Instagram account
export const disconnectInstagram = async (req, res) => {
  try {
    const userId = req.user?._id;
    const { integrationId } = req.params;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized. Please login first.",
      });
    }

    if (!integrationId) {
      return res.status(400).json({
        success: false,
        message: "Instagram integration ID is required.",
      });
    }

    // Find Instagram integration belonging to the authenticated user
    const instagramConnection = await Integration.findOne({
      _id: integrationId,
      userId,
      provider: "instagram",
      status: "connected",
    }).select("+tokens.accessToken +tokens.refreshToken");

    if (!instagramConnection) {
      return res.status(404).json({
        success: false,
        message: "Instagram account not found or already disconnected.",
      });
    }

    // Revoke Instagram access token
    const encryptedToken = instagramConnection.tokens?.accessToken;

    if (encryptedToken) {
      try {
        const accessToken = decryptToken(encryptedToken);

        const appId = process.env.INSTAGRAM_APP_ID;
        const appSecret = process.env.INSTAGRAM_APP_SECRET;

        if (appId && appSecret) {
          const appAccessToken = `${appId}|${appSecret}`;

          const revokeUrl = new URL(
            `https://graph.facebook.com/${process.env.META_GRAPH_API_VERSION || "v27.0"}/${appId}/permissions`
          );

          revokeUrl.searchParams.set("access_token", accessToken);
          revokeUrl.searchParams.set("app_access_token", appAccessToken);

          const revokeResponse = await fetch(revokeUrl, {
            method: "DELETE",
          });

          const revokeData = await revokeResponse.json();

          if (!revokeResponse.ok || revokeData.success === false) {
            console.error(
              "Instagram Token Revocation Failed:",
              revokeData
            );
          }
        }
      } catch (revokeError) {
        console.error("Instagram Token Revocation Error:", revokeError);
      }
    }

    // Update integration status and remove stored tokens
    instagramConnection.status = "revoked";

    instagramConnection.tokens.accessToken = undefined;
    instagramConnection.tokens.refreshToken = undefined;
    instagramConnection.tokens.expiresAt = null;

    await instagramConnection.save();

    return res.status(200).json({
      success: true,
      message: "Instagram account disconnected successfully.",
    });
  } catch (error) {
    console.error("Disconnect Instagram Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to disconnect Instagram account.",
    });
  }
};