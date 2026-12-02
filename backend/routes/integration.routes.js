import express from "express";

import {
  connectGoogle,
  connectInstagram,
  disconnectGoogle,
  getIntegrations,
  googleCallback,
  instagramCallback,
} from "../controllers/integration.controller.js";

import isAuthenticated from "../middlewares/isAuthenticated.js";

const router = express.Router();

router.get(
  "/",
  isAuthenticated,
  getIntegrations
);

// Must be authenticated before starting OAuth
router.get("/google/connect", isAuthenticated, connectGoogle);

// Google redirects here; state identifies the AgentFlow user
router.get("/google/callback", googleCallback);


router.get(
  "/instagram/connect",
  isAuthenticated,
  connectInstagram
);

router.get(
  "/instagram/callback",
  instagramCallback
);

router.delete("/google/disconnect", isAuthenticated, disconnectGoogle);
export default router;