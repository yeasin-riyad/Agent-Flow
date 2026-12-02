import express from "express";

import {
  connectGoogle,
  connectInstagram,
  googleCallback,
  instagramCallback,
} from "../controllers/integration.controller.js";

import isAuthenticated from "../middlewares/isAuthenticated.js";

const router = express.Router();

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
export default router;