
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
  instagramScopes,
  INSTAGRAM_AUTH_URL,
} from "../config/instagramOAuth.js";

import Integration from "../models/Integration.js";
import {
  encryptToken,
} from "../utils/tokenEncryption.js";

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

    // Validate Instagram OAuth configuration
    const {
      appId,
      redirectUri,
    } = instagramConfig;

    if (!appId || !redirectUri) {
      throw new Error(
        "Instagram App ID or Redirect URI is missing."
      );
    }

    const stateSecret = process.env.JWT_SECRET;

    if (!stateSecret) {
      throw new Error("JWT_SECRET is missing.");
    }

    // Generate a secure random nonce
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

    // Build Instagram authorization URL
    const params = new URLSearchParams({
      client_id: appId,
      redirect_uri: redirectUri,
      response_type: "code",
      scope: instagramScopes.join(","),
      state,
      enable_fb_login: "0",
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

