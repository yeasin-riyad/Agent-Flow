import express from "express";

import {
  connectGoogle,
  connectInstagram,
  disconnectGoogle,
  disconnectInstagram,
  getIntegrations,
  googleCallback,
  instagramCallback,
} from "../controllers/integration.controller.js";
import { isAuthenticated } from "../middlewares/auth.middleware.js";

const router = express.Router();

router.get(
  "/all",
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
router.delete(
  "/instagram/disconnect/:integrationId",
  isAuthenticated,
  disconnectInstagram
);
export default router;