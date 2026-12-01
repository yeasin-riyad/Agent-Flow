import express from "express";

import {
  connectGoogle,
  googleCallback,
} from "../controllers/integration.controller.js";

import isAuthenticated from "../middlewares/isAuthenticated.js";

const router = express.Router();

// Must be authenticated before starting OAuth
router.get("/connect", isAuthenticated, connectGoogle);

// Google redirects here; state identifies the AgentFlow user
router.get("/callback", googleCallback);

export default router;