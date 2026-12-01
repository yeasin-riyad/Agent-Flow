
import mongoose from "mongoose";

const integrationSchema = new mongoose.Schema(
  {
    // AgentFlow user
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    // Integration provider
    provider: {
      type: String,
      enum: ["google", "instagram"],
      required: true,
    },

    // Services enabled for this provider
    services: [
      {
        type: String,
        enum: ["gmail", "google_calendar", "instagram"],
        required: true,
      },
    ],

    // Google account ID / Instagram account ID
    providerAccountId: {
      type: String,
      required: true,
      trim: true,
    },

    // Connected account information
    account: {
      email: {
        type: String,
        lowercase: true,
        trim: true,
      },

      username: {
        type: String,
        trim: true,
      },

      displayName: {
        type: String,
        trim: true,
      },

      profilePicture: {
        type: String,
        trim: true,
      },
    },

    // OAuth credentials
    tokens: {
      accessToken: {
        type: String,
        select: false,
      },

      refreshToken: {
        type: String,
        select: false,
      },

      expiresAt: {
        type: Date,
        default: null,
      },

      tokenType: {
        type: String,
        default: "Bearer",
      },
    },

    // OAuth granted permissions
    scopes: {
      type: [String],
      default: [],
    },

    // Integration connection status
    status: {
      type: String,
      enum: ["connected", "expired", "revoked", "error"],
      default: "connected",
      index: true,
    },

    connectedAt: {
      type: Date,
      default: Date.now,
    },

    lastUsedAt: {
      type: Date,
      default: null,
    },

    // Provider-specific additional information
    metaData: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  {
    timestamps: true,
  }
);

// One account of a provider can be connected only once per user.
// A user can still connect multiple different provider accounts.
integrationSchema.index(
  {
    userId: 1,
    provider: 1,
    providerAccountId: 1,
  },
  {
    unique: true,
  }
);

const Integration = mongoose.model("Integration", integrationSchema);

export default Integration;
